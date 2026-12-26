import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createInitialStore } from "@/config/site";
import type {
  AppItem,
  FeedbackItem,
  FeedbackKind,
  FeedbackStatus,
  SiteSettings,
  StoreData,
} from "@/lib/types";

const LOCAL_STORE_PATH = path.join(process.cwd(), "data", "store.json");

let supabaseClient: SupabaseClient | null = null;

export function getStorageMode(): "supabase" | "local" {
  return process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? "supabase"
    : "local";
}

function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } },
    );
  }
  return supabaseClient;
}

// --- Local JSON store (dung ngay tren may, khong can cau hinh DB truoc) ---
async function readLocalStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    const initial = createInitialStore();
    await writeLocalStore(initial);
    return initial;
  }
}

async function writeLocalStore(data: StoreData): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  const tmp = `${LOCAL_STORE_PATH}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tmp, LOCAL_STORE_PATH);
}

// --- Supabase row mappers ---
function rowToApp(r: Record<string, unknown>): AppItem {
  return {
    slug: String(r.slug),
    name: String(r.name),
    tagline: String(r.tagline),
    description: String(r.description),
    category: r.category as AppItem["category"],
    platform: String(r.platform),
    version: String(r.version),
    fileSize: String(r.file_size ?? ""),
    badge: String(r.badge ?? ""),
    downloadUrl: String(r.download_url ?? ""),
    liveUrl: String(r.live_url ?? ""),
    githubRepo: String(r.github_repo ?? ""),
    sha256: String(r.sha256 ?? ""),
    virustotalUrl: String(r.virustotal_url ?? ""),
    requirements: String(r.requirements ?? ""),
    features: Array.isArray(r.features) ? (r.features as string[]) : [],
    changelog: Array.isArray(r.changelog) ? (r.changelog as AppItem["changelog"]) : [],
    downloads: Number(r.downloads ?? 0),
    published: Boolean(r.published),
    updatedAt: String(r.updated_at ?? new Date().toISOString()),
  };
}

function appToRow(a: AppItem) {
  return {
    slug: a.slug,
    name: a.name,
    tagline: a.tagline,
    description: a.description,
    category: a.category,
    platform: a.platform,
    version: a.version,
    file_size: a.fileSize,
    badge: a.badge,
    download_url: a.downloadUrl,
    live_url: a.liveUrl,
    github_repo: a.githubRepo,
    sha256: a.sha256,
    virustotal_url: a.virustotalUrl,
    requirements: a.requirements,
    features: a.features,
    changelog: a.changelog,
    downloads: a.downloads,
    published: a.published,
    updated_at: a.updatedAt,
  };
}

function rowToFeedback(r: Record<string, unknown>): FeedbackItem {
  return {
    id: String(r.id),
    appSlug: String(r.app_slug ?? "general"),
    senderName: String(r.sender_name),
    contact: String(r.contact ?? ""),
    kind: r.kind as FeedbackKind,
    message: String(r.message),
    status: r.status as FeedbackStatus,
    createdAt: String(r.created_at),
  };
}

// --- GitHub Releases sync (cache 5 phut de tranh rate-limit) ---
const releaseCache = new Map<
  string,
  { expiresAt: number; version?: string; downloadUrl?: string; fileSize?: string }
>();

export async function enrichWithGithubRelease(app: AppItem): Promise<AppItem> {
  if (!app.githubRepo || !/^[\w.-]+\/[\w.-]+$/.test(app.githubRepo)) return app;

  const cached = releaseCache.get(app.githubRepo);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...app,
      version: cached.version || app.version,
      downloadUrl: cached.downloadUrl || app.downloadUrl,
      fileSize: cached.fileSize || app.fileSize,
    };
  }

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "QuannSoft-Portal",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    const res = await fetch(
      `https://api.github.com/repos/${app.githubRepo}/releases/latest`,
      { headers, next: { revalidate: 300 } },
    );
    if (!res.ok) return app;

    const json = (await res.json()) as {
      tag_name?: string;
      assets?: Array<{ name: string; browser_download_url: string; size: number }>;
    };
    const version = json.tag_name?.replace(/^v/i, "");
    const asset =
      json.assets?.find((a) => /\.(exe|msi|zip|dmg)$/i.test(a.name)) ||
      json.assets?.[0];
    const fileSize = asset
      ? `${(asset.size / (1024 * 1024)).toFixed(1)} MB`
      : undefined;

    releaseCache.set(app.githubRepo, {
      expiresAt: Date.now() + 5 * 60 * 1000,
      version,
      downloadUrl: asset?.browser_download_url,
      fileSize,
    });

    return {
      ...app,
      version: version || app.version,
      downloadUrl: asset?.browser_download_url || app.downloadUrl,
      fileSize: fileSize || app.fileSize,
    };
  } catch {
    return app;
  }
}

// --- Public Data API ---
export async function getStoreData(): Promise<StoreData> {
  if (getStorageMode() === "local") {
    return readLocalStore();
  }

  const sb = getSupabase();
  const [appsRes, fbRes, settingsRes] = await Promise.all([
    sb.from("apps").select("*").order("updated_at", { ascending: false }),
    sb.from("feedback").select("*").order("created_at", { ascending: false }),
    sb.from("site_settings").select("*").eq("id", 1).maybeSingle(),
  ]);

  const defaultsBySlug = new Map(createInitialStore().apps.map((a) => [a.slug, a]));

  let apps = (appsRes.data ?? []).map((r) => {
    const item = rowToApp(r as Record<string, unknown>);
    const def = defaultsBySlug.get(item.slug);
    if (!item.downloadUrl && def?.downloadUrl) {
      item.downloadUrl = def.downloadUrl;
      item.fileSize = def.fileSize;
      if (item.slug === "boctham" && item.version === "1.2.0") {
        item.version = def.version;
      }
    }
    if (!item.sha256 && def?.sha256) {
      item.sha256 = def.sha256;
    }
    return item;
  });
  if (apps.length === 0) {
    const initial = createInitialStore();
    await sb.from("apps").upsert(initial.apps.map(appToRow));
    apps = initial.apps;
  }

  const feedback = (fbRes.data ?? []).map((r) =>
    rowToFeedback(r as Record<string, unknown>),
  );
  const settings: SiteSettings = settingsRes.data
    ? {
        announcement: String(settingsRes.data.announcement ?? ""),
        announcementActive: Boolean(settingsRes.data.announcement_active),
        updatedAt: String(settingsRes.data.updated_at ?? new Date().toISOString()),
      }
    : createInitialStore().settings;

  return { apps, feedback, settings };
}

export async function getPublishedApps(): Promise<AppItem[]> {
  const { apps } = await getStoreData();
  const visible = apps.filter((a) => a.published);
  return Promise.all(visible.map(enrichWithGithubRelease));
}

export async function getAppBySlug(slug: string): Promise<AppItem | null> {
  const { apps } = await getStoreData();
  const found = apps.find((a) => a.slug === slug);
  return found ? enrichWithGithubRelease(found) : null;
}

export async function incrementAppDownload(slug: string): Promise<AppItem | null> {
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const target = data.apps.find((a) => a.slug === slug);
    if (!target) return null;
    target.downloads += 1;
    await writeLocalStore(data);
    return enrichWithGithubRelease(target);
  }

  const sb = getSupabase();
  await sb.rpc("increment_download", { target_slug: slug });
  return getAppBySlug(slug);
}

export async function updateApp(
  slug: string,
  patch: Partial<
    Pick<
      AppItem,
      | "version"
      | "fileSize"
      | "badge"
      | "downloadUrl"
      | "liveUrl"
      | "githubRepo"
      | "sha256"
      | "virustotalUrl"
      | "published"
      | "tagline"
    >
  >,
): Promise<AppItem | null> {
  const now = new Date().toISOString();
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const idx = data.apps.findIndex((a) => a.slug === slug);
    if (idx === -1) return null;
    data.apps[idx] = { ...data.apps[idx], ...patch, updatedAt: now };
    await writeLocalStore(data);
    return data.apps[idx];
  }

  const sb = getSupabase();
  const existing = await getAppBySlug(slug);
  if (!existing) return null;
  const merged: AppItem = { ...existing, ...patch, updatedAt: now };
  const { error } = await sb
    .from("apps")
    .upsert(appToRow(merged), { onConflict: "slug" });
  if (error) throw new Error(error.message);
  return merged;
}

export async function addFeedback(input: {
  appSlug: string;
  senderName: string;
  contact: string;
  kind: FeedbackKind;
  message: string;
}): Promise<FeedbackItem> {
  const item: FeedbackItem = {
    id: crypto.randomUUID(),
    appSlug: input.appSlug || "general",
    senderName: input.senderName.trim(),
    contact: input.contact.trim(),
    kind: input.kind,
    message: input.message.trim(),
    status: "new",
    createdAt: new Date().toISOString(),
  };

  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    data.feedback.unshift(item);
    await writeLocalStore(data);
    return item;
  }

  const sb = getSupabase();
  const { data, error } = await sb
    .from("feedback")
    .insert({
      app_slug: item.appSlug,
      sender_name: item.senderName,
      contact: item.contact,
      kind: item.kind,
      message: item.message,
      status: item.status,
    })
    .select("*")
    .single();
  if (error) throw error;
  return rowToFeedback(data as Record<string, unknown>);
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<FeedbackItem | null> {
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const target = data.feedback.find((f) => f.id === id);
    if (!target) return null;
    target.status = status;
    await writeLocalStore(data);
    return target;
  }

  const sb = getSupabase();
  const { data, error } = await sb
    .from("feedback")
    .update({ status })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  return data ? rowToFeedback(data as Record<string, unknown>) : null;
}

export async function deleteFeedback(id: string): Promise<boolean> {
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const before = data.feedback.length;
    data.feedback = data.feedback.filter((f) => f.id !== id);
    if (data.feedback.length === before) return false;
    await writeLocalStore(data);
    return true;
  }

  const sb = getSupabase();
  const { error } = await sb.from("feedback").delete().eq("id", id);
  return !error;
}

export async function updateSiteSettings(
  patch: Pick<SiteSettings, "announcement" | "announcementActive">,
): Promise<SiteSettings> {
  const updated: SiteSettings = {
    announcement: patch.announcement.trim(),
    announcementActive: patch.announcementActive,
    updatedAt: new Date().toISOString(),
  };

  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    data.settings = updated;
    await writeLocalStore(data);
    return updated;
  }

  const sb = getSupabase();
  const { error } = await sb
    .from("site_settings")
    .upsert({
      id: 1,
      announcement: updated.announcement,
      announcement_active: updated.announcementActive,
      updated_at: updated.updatedAt,
    });
  if (error) throw error;
  return updated;
}
