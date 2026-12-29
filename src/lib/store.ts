import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createInitialStore } from "@/config/site";
import type {
  AppItem,
  ChangelogEntry,
  FeedbackItem,
  FeedbackKind,
  FeedbackStatus,
  RoadmapItem,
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
function hydrateAppDefaults(item: AppItem, defaultsBySlug: Map<string, AppItem>): AppItem {
  const def = defaultsBySlug.get(item.slug);
  if (!def) return item;
  const merged = { ...item };
  if (!merged.downloadUrl && def.downloadUrl) {
    merged.downloadUrl = def.downloadUrl;
    merged.fileSize = def.fileSize;
    if (merged.slug === "boctham" && merged.version === "1.2.0") {
      merged.version = def.version;
    }
    if (merged.slug === "wxoffice" && merged.version === "1.0.0") {
      merged.version = def.version;
    }
  }
  if (merged.slug === "sao-do-pro" && merged.version === "4.0.0") {
    merged.version = def.version;
    merged.fileSize = def.fileSize;
    merged.badge = def.badge;
    merged.downloadUrl = def.downloadUrl;
    merged.sha256 = def.sha256;
    merged.changelog = def.changelog;
    merged.faq = def.faq;
    merged.updatedAt = def.updatedAt;
  }
  if (
    merged.slug === "wxoffice" &&
    merged.sha256 === "9A230A4B02F0A25F1FE6125F596D86893110E2558CB31B6CF24616A6F7FD7886"
  ) {
    merged.sha256 = "";
  }
  if (!merged.sha256 && def.sha256) {
    merged.sha256 = def.sha256;
  }
  if (!merged.githubRepo && def.githubRepo) {
    merged.githubRepo = def.githubRepo;
  }
  if (def.screenshots && def.screenshots.length > (merged.screenshots?.length ?? 0)) {
    merged.screenshots = def.screenshots;
  }
  if (def.features.length > merged.features.length && merged.features.length <= 4) {
    merged.features = def.features;
  }
  if ((!merged.faq || merged.faq.length === 0) && def.faq?.length) {
    merged.faq = def.faq;
  }
  if ((!merged.relatedSlugs || merged.relatedSlugs.length === 0) && def.relatedSlugs?.length) {
    merged.relatedSlugs = def.relatedSlugs;
  }
  return merged;
}

async function readLocalStore(): Promise<StoreData> {
  const initialApps = createInitialStore().apps;
  const defaultsBySlug = new Map(initialApps.map((a) => [a.slug, a]));
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as StoreData;
    const existingSlugs = new Set(parsed.apps.map((a) => a.slug));
    const missingDefaults = initialApps.filter((a) => !existingSlugs.has(a.slug));
    const mergedApps = [
      ...parsed.apps.map((a) => hydrateAppDefaults(a, defaultsBySlug)),
      ...missingDefaults,
    ];
    return {
      ...parsed,
      apps: mergedApps,
    };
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
    demoVideoUrl: String(r.demo_video_url ?? ""),
    faq: Array.isArray(r.faq) ? (r.faq as AppItem["faq"]) : [],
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
    isPublic: Boolean(r.is_public),
    votes: Number(r.votes ?? 0),
    createdAt: String(r.created_at),
  };
}

// --- GitHub Releases auto-sync (cache 1 gio de tranh rate-limit) ---
export function parseReleaseNotes(body?: string): { sha256?: string; notes: string[] } {
  if (!body) return { notes: [] };
  const shaMatch = body.match(/\b([A-Fa-f0-9]{64})\b/);
  const notes = body
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•]\s+/.test(l))
    .map((l) => l.replace(/^[-*•]\s+/, "").trim())
    .filter((l) => l.length > 0 && !/^[A-Fa-f0-9]{64}$/.test(l))
    .slice(0, 6);
  return {
    sha256: shaMatch ? shaMatch[1].toUpperCase() : undefined,
    notes,
  };
}

const releaseCache = new Map<
  string,
  {
    expiresAt: number;
    version?: string;
    downloadUrl?: string;
    fileSize?: string;
    downloads?: number;
    sha256?: string;
    latestChangelog?: ChangelogEntry;
  }
>();

const tagDownloadsCache = new Map<
  string,
  { expiresAt: number; counts: Record<string, number> }
>();

async function getGithubAssetDownloads(downloadUrl: string): Promise<number> {
  const match = downloadUrl.match(
    /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/releases\/download\/([^/]+)\/([^/?#]+)/i,
  );
  if (!match) return 0;
  const [, repo, tag, assetName] = match;
  const cacheKey = `${repo}@${tag}`;
  const cached = tagDownloadsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.counts[assetName] ?? 0;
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
      `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`,
      { headers, next: { revalidate: 3600 } },
    );
    if (!res.ok) return 0;
    const json = (await res.json()) as {
      assets?: Array<{ name: string; download_count?: number }>;
    };
    const counts: Record<string, number> = {};
    for (const a of json.assets ?? []) {
      counts[a.name] = Number(a.download_count ?? 0);
    }
    tagDownloadsCache.set(cacheKey, {
      expiresAt: Date.now() + 60 * 60 * 1000,
      counts,
    });
    return counts[assetName] ?? 0;
  } catch {
    return 0;
  }
}

function mergeChangelog(
  existing: ChangelogEntry[],
  latest?: ChangelogEntry,
): ChangelogEntry[] {
  if (!latest || latest.notes.length === 0) return existing;
  if (existing.some((c) => c.version === latest.version)) return existing;
  return [latest, ...existing].slice(0, 5);
}

export async function enrichWithGithubRelease(app: AppItem): Promise<AppItem> {
  let enriched = app;

  if (app.githubRepo && /^[\w.-]+\/[\w.-]+$/.test(app.githubRepo)) {
    const cached = releaseCache.get(app.githubRepo);
    if (cached && cached.expiresAt > Date.now()) {
      enriched = {
        ...app,
        version: cached.version || app.version,
        downloadUrl: cached.downloadUrl || app.downloadUrl,
        fileSize: cached.fileSize || app.fileSize,
        sha256: cached.sha256 || app.sha256,
        downloads: Math.max(app.downloads, cached.downloads ?? 0),
        changelog: mergeChangelog(app.changelog, cached.latestChangelog),
      };
    } else {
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
          { headers, next: { revalidate: 3600 } },
        );
        if (res.ok) {
          const json = (await res.json()) as {
            tag_name?: string;
            body?: string;
            published_at?: string;
            assets?: Array<{
              name: string;
              browser_download_url: string;
              size: number;
              download_count?: number;
            }>;
          };
          const version = json.tag_name?.replace(/^v/i, "");
          const asset =
            json.assets?.find((a) => /\.(exe|msi|zip|dmg)$/i.test(a.name)) ||
            json.assets?.[0];
          const fileSize = asset
            ? `${(asset.size / (1024 * 1024)).toFixed(1)} MB`
            : undefined;
          const downloads = Number(asset?.download_count ?? 0);
          const parsed = parseReleaseNotes(json.body);
          const latestChangelog: ChangelogEntry | undefined =
            version && parsed.notes.length > 0
              ? {
                  version,
                  date: (json.published_at ?? new Date().toISOString()).slice(0, 10),
                  notes: parsed.notes,
                }
              : undefined;

          releaseCache.set(app.githubRepo, {
            expiresAt: Date.now() + 60 * 60 * 1000,
            version,
            downloadUrl: asset?.browser_download_url,
            fileSize,
            downloads,
            sha256: parsed.sha256,
            latestChangelog,
          });

          enriched = {
            ...app,
            version: version || app.version,
            downloadUrl: asset?.browser_download_url || app.downloadUrl,
            fileSize: fileSize || app.fileSize,
            sha256: parsed.sha256 || app.sha256,
            downloads: Math.max(app.downloads, downloads),
            changelog: mergeChangelog(app.changelog, latestChangelog),
          };
        }
      } catch {
        // keep existing app metadata on network error
      }
    }
  }

  if (enriched.downloadUrl) {
    const ghDownloads = await getGithubAssetDownloads(enriched.downloadUrl);
    if (ghDownloads > enriched.downloads) {
      enriched = { ...enriched, downloads: ghDownloads };
    }
  }

  return enriched;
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

  const initialApps = createInitialStore().apps;
  const defaultsBySlug = new Map(initialApps.map((a) => [a.slug, a]));

  let apps = (appsRes.data ?? []).map((r) =>
    hydrateAppDefaults(rowToApp(r as Record<string, unknown>), defaultsBySlug),
  );
  if (apps.length === 0) {
    await sb.from("apps").upsert(initialApps.map(appToRow));
    apps = initialApps;
  } else {
    const existingSlugs = new Set(apps.map((a) => a.slug));
    const missingDefaults = initialApps.filter((a) => !existingSlugs.has(a.slug));
    if (missingDefaults.length > 0) {
      await sb.from("apps").upsert(missingDefaults.map(appToRow));
      apps = [...missingDefaults, ...apps];
    }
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
      | "demoVideoUrl"
      | "features"
      | "faq"
      | "published"
      | "tagline"
    >
  >,
): Promise<AppItem | null> {
  const now = new Date().toISOString();
  if (patch.githubRepo) {
    releaseCache.delete(patch.githubRepo);
  }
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
  const row = {
    ...appToRow(merged),
    ...(merged.demoVideoUrl !== undefined ? { demo_video_url: merged.demoVideoUrl } : {}),
    ...(merged.faq !== undefined ? { faq: merged.faq } : {}),
  };
  let { error } = await sb
    .from("apps")
    .upsert(row, { onConflict: "slug" });
  if (error && /column|schema cache|PGRST204/i.test(error.message)) {
    ({ error } = await sb
      .from("apps")
      .upsert(appToRow(merged), { onConflict: "slug" }));
  }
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

const DEFAULT_ROADMAP: RoadmapItem[] = [
  {
    id: "builtin-edugame-sprites",
    appSlug: "edugame",
    kind: "feature",
    message: "Nâng cấp 16 chế độ chơi & đồ họa nhân vật minh họa mới cho QuannSoft EduGame",
    status: "done",
    votes: 18,
    isBuiltIn: true,
  },
  {
    id: "builtin-classt-sync",
    appSlug: "classt",
    kind: "feature",
    message: "Xuất bộ đề trắc nghiệm AI từ ClassT sang chơi trực tiếp trên QuannSoft EduGame",
    status: "in_progress",
    votes: 14,
    isBuiltIn: true,
  },
  {
    id: "builtin-edugame-cloud-bank",
    appSlug: "edugame",
    kind: "feature",
    message: "Kho bộ đề cộng đồng chia sẻ miễn phí theo môn học (Tin học, Tiếng Anh, Toán, Sử...)",
    status: "new",
    votes: 11,
    isBuiltIn: true,
  },
];

export async function getPublicRoadmap(): Promise<RoadmapItem[]> {
  const { feedback } = await getStoreData();
  const approved: RoadmapItem[] = feedback
    .filter((f) => Boolean(f.isPublic))
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    .slice(0, 6)
    .map((f) => ({
      id: f.id,
      appSlug: f.appSlug,
      kind: f.kind,
      message: f.message,
      status: f.status,
      votes: f.votes ?? 0,
    }));

  return approved.length > 0 ? approved : DEFAULT_ROADMAP;
}

export async function updateFeedback(
  id: string,
  patch: { status?: FeedbackStatus; isPublic?: boolean },
): Promise<FeedbackItem | null> {
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const target = data.feedback.find((f) => f.id === id);
    if (!target) return null;
    if (patch.status !== undefined) target.status = patch.status;
    if (patch.isPublic !== undefined) target.isPublic = patch.isPublic;
    await writeLocalStore(data);
    return target;
  }

  const sb = getSupabase();
  const rowPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) rowPatch.status = patch.status;
  if (patch.isPublic !== undefined) rowPatch.is_public = patch.isPublic;

  const { data, error } = await sb
    .from("feedback")
    .update(rowPatch)
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  return data ? rowToFeedback(data as Record<string, unknown>) : null;
}

export async function upvoteFeedback(id: string): Promise<number | null> {
  if (getStorageMode() === "local") {
    const data = await readLocalStore();
    const target = data.feedback.find((f) => f.id === id && f.isPublic);
    if (!target) return null;
    target.votes = (target.votes ?? 0) + 1;
    await writeLocalStore(data);
    return target.votes;
  }

  const sb = getSupabase();
  const { data: rpcVal, error: rpcErr } = await sb.rpc("increment_feedback_vote", {
    target_id: id,
  });
  if (!rpcErr && typeof rpcVal === "number" && rpcVal > 0) {
    return rpcVal;
  }

  // Fallback if SQL RPC has not been created yet
  const { data: existing } = await sb
    .from("feedback")
    .select("votes, is_public")
    .eq("id", id)
    .maybeSingle();
  if (!existing || !existing.is_public) return null;
  const nextVotes = Number(existing.votes ?? 0) + 1;
  const { error } = await sb
    .from("feedback")
    .update({ votes: nextVotes })
    .eq("id", id);
  if (error) return null;
  return nextVotes;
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
