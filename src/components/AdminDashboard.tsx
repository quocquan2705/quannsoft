"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Eye,
  EyeOff,
  Inbox,
  Lock,
  LogOut,
  Megaphone,
  Package,
  RefreshCw,
  Save,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import type {
  AppItem,
  FeedbackItem,
  FeedbackStatus,
  SiteSettings,
} from "@/lib/types";
import { SITE } from "@/config/site";

interface OverviewResponse {
  apps: AppItem[];
  feedback: FeedbackItem[];
  settings: SiteSettings;
  meta: {
    storageMode: "supabase" | "local";
    usingDefaultPassword: boolean;
  };
}

export function AdminDashboard({
  initialAuthed,
  usingDefaultPassword,
}: {
  initialAuthed: boolean;
  usingDefaultPassword: boolean;
}) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"overview" | "apps" | "feedback">("overview");
  const [toast, setToast] = useState("");

  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<AppItem>>({});
  const [featuresText, setFeaturesText] = useState("");
  const [faqText, setFaqText] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [announcementActive, setAnnouncementActive] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const json = (await res.json()) as OverviewResponse;
      setData(json);
      setAnnouncement(json.settings.announcement);
      setAnnouncementActive(json.settings.announcementActive);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) {
      void fetchOverview();
    }
  }, [authed, fetchOverview]);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setAuthError(json.error || "Đăng nhập thất bại.");
      } else {
        setPassword("");
        setAuthed(true);
      }
    } catch {
      setAuthError("Không thể kết nối máy chủ.");
    } finally {
      setLoggingIn(false);
    }
  };

  const onLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setData(null);
  };

  const startEdit = (app: AppItem) => {
    setEditingSlug(app.slug);
    setDraft({
      version: app.version,
      fileSize: app.fileSize,
      badge: app.badge,
      tagline: app.tagline,
      downloadUrl: app.downloadUrl,
      liveUrl: app.liveUrl,
      githubRepo: app.githubRepo,
      sha256: app.sha256,
      virustotalUrl: app.virustotalUrl,
      demoVideoUrl: app.demoVideoUrl ?? "",
      published: app.published,
    });
    setFeaturesText((app.features ?? []).join("\n"));
    setFaqText((app.faq ?? []).map((f) => `${f.q} | ${f.a}`).join("\n"));
  };

  const saveApp = async (slug: string) => {
    try {
      const parsedFeatures = featuresText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const parsedFaq = faqText
        .split(/\r?\n/)
        .map((l) => {
          const [q, ...rest] = l.split("|");
          return { q: (q ?? "").trim(), a: rest.join("|").trim() };
        })
        .filter((item) => item.q.length > 0 && item.a.length > 0);

      const res = await fetch(`/api/admin/apps/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          features: parsedFeatures,
          faq: parsedFaq,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        showToast(json.error || `Lỗi lưu (${res.status}).`);
        return;
      }
      setEditingSlug(null);
      showToast("Đã lưu thông tin phần mềm.");
      await fetchOverview();
    } catch {
      showToast("Lỗi kết nối máy chủ khi lưu.");
    }
  };

  const saveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcement, announcementActive }),
    });
    if (res.ok) {
      showToast("Đã lưu thông báo.");
      await fetchOverview();
    }
  };

  const setFbStatus = async (id: string, status: FeedbackStatus) => {
    const res = await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast("Đã cập nhật trạng thái.");
      await fetchOverview();
    }
  };

  const toggleFbPublic = async (id: string, isPublic: boolean) => {
    const res = await fetch(`/api/admin/feedback/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic }),
    });
    if (res.ok) {
      showToast(isPublic ? "Đã hiển thị lên Lộ trình công khai." : "Đã ẩn khỏi Lộ trình công khai.");
      await fetchOverview();
    }
  };

  const removeFb = async (id: string) => {
    const res = await fetch(`/api/admin/feedback/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Đã xóa phản hồi.");
      await fetchOverview();
    }
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-[#09090B]">
        <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#111114]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 font-display text-xs font-extrabold text-white dark:bg-white dark:text-zinc-950">
              QS
            </span>
            <div>
              <h1 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                {SITE.name} Admin
              </h1>
              <p className="text-xs text-zinc-500">Đăng nhập quản trị</p>
            </div>
          </div>

          <form onSubmit={onLogin} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1 block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Mật khẩu
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị..."
                className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 outline-none placeholder:text-zinc-500 focus:border-teal-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder:text-zinc-400"
              />
            </div>

            {authError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <Lock className="h-3.5 w-3.5" />
              {loggingIn ? "Đang kiểm tra..." : "Đăng nhập"}
            </button>
          </form>

          {usingDefaultPassword && (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
              Local dev: mật khẩu mặc định là <code>quannsoft-admin</code>.
            </p>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const apps = data?.apps ?? [];
  const feedback = data?.feedback ?? [];
  const totalDownloads = apps.reduce((s, a) => s + a.downloads, 0);
  const maxDownloads = Math.max(1, ...apps.map((a) => a.downloads));
  const newFeedbackCount = feedback.filter((f) => f.status === "new").length;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B]">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-[#09090B]/90">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 font-display text-xs font-extrabold text-white dark:bg-white dark:text-zinc-950"
            >
              QS
            </Link>
            <div className="leading-tight">
              <h1 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                Quản trị {SITE.name}
              </h1>
              <span className="font-mono text-[10px] font-semibold uppercase text-teal-700 dark:text-teal-400">
                {data?.meta.storageMode ?? "..."}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOverview()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              Xem web
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {toast && (
          <div
            role="status"
            className={`fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold shadow-2xl ${
              /lỗi|thất bại|unauthorized/i.test(toast)
                ? "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200"
                : "border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-200"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Tổng lượt tải</span>
              <Download className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold text-zinc-950 dark:text-white">
              {totalDownloads.toLocaleString("vi-VN")}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Đang hiển thị</span>
              <Package className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold text-zinc-950 dark:text-white">
              {apps.filter((a) => a.published).length}/{apps.length}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Phản hồi mới</span>
              <Inbox className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-1.5 font-mono text-xl font-bold text-zinc-950 dark:text-white">
              {newFeedbackCount}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Lưu trữ</span>
              <Database className="h-4 w-4 text-zinc-500" />
            </div>
            <div className="mt-2 text-xs font-bold text-zinc-950 dark:text-white">
              {data?.meta.storageMode === "supabase" ? "Supabase Cloud" : "Local JSON"}
            </div>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="mt-6 inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
          {[
            { id: "overview", label: "Tổng quan", icon: BarChart3 },
            { id: "apps", label: `Phần mềm (${apps.length})`, icon: Package },
            { id: "feedback", label: `Góp ý (${feedback.length})`, icon: Inbox },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition duration-150 ${
                  active
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview */}
        {tab === "overview" && (
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]">
              <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                Lượt tải từng phần mềm
              </h2>
              <div className="mt-4 space-y-3.5">
                {apps.map((app) => {
                  const pct = Math.round((app.downloads / maxDownloads) * 100);
                  return (
                    <div key={app.slug}>
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {app.name}{" "}
                          <span className="font-mono text-zinc-400">v{app.version}</span>
                        </span>
                        <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                          {app.downloads.toLocaleString("vi-VN")}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className="h-full rounded-full bg-teal-600 transition-all"
                          style={{ width: `${Math.max(pct, app.downloads > 0 ? 6 : 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={saveBanner}
              className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-teal-600" />
                <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                  Thanh thông báo đầu trang
                </h2>
              </div>

              <label className="mt-3.5 flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={announcementActive}
                  onChange={(e) => setAnnouncementActive(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-teal-600"
                />
                Bật thông báo
              </label>

              <textarea
                rows={3}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="Nhập nội dung thông báo..."
                className="mt-3 w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs outline-none focus:border-teal-600 dark:border-zinc-700 dark:bg-zinc-950"
              />

              <button
                type="submit"
                className="mt-3.5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu thông báo
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Apps */}
        {tab === "apps" && (
          <div className="mt-5 space-y-3">
            {apps.map((app) => {
              const editing = editingSlug === app.slug;
              return (
                <div
                  key={app.slug}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                          {app.name}
                        </h3>
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                          v{app.version}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            app.published
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                              : "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          {app.published ? "Đang bật" : "Đang ẩn"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">{app.tagline}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => (editing ? setEditingSlug(null) : startEdit(app))}
                      className="h-8 rounded-lg border border-zinc-200 px-3 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      {editing ? "Đóng" : "Chỉnh sửa"}
                    </button>
                  </div>

                  {editing && (
                    <div className="mt-4 grid gap-3 border-t border-zinc-100 pt-4 text-xs sm:grid-cols-2 dark:border-zinc-800">
                      <div>
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Phiên bản
                        </label>
                        <input
                          value={draft.version ?? ""}
                          onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                            Dung lượng
                          </label>
                          <input
                            value={draft.fileSize ?? ""}
                            onChange={(e) => setDraft({ ...draft, fileSize: e.target.value })}
                            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                            Nhãn
                          </label>
                          <input
                            value={draft.badge ?? ""}
                            onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                            className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Link tải trực tiếp (GitHub Releases / R2)
                        </label>
                        <input
                          value={draft.downloadUrl ?? ""}
                          onChange={(e) => setDraft({ ...draft, downloadUrl: e.target.value })}
                          placeholder="https://github.com/quocquan2705/quannsoft/releases/download/..."
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          GitHub Repo (tự đồng bộ bản mới)
                        </label>
                        <input
                          value={draft.githubRepo ?? ""}
                          onChange={(e) => setDraft({ ...draft, githubRepo: e.target.value })}
                          placeholder="quocquan2705/repo"
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Link VirusTotal
                        </label>
                        <input
                          value={draft.virustotalUrl ?? ""}
                          onChange={(e) => setDraft({ ...draft, virustotalUrl: e.target.value })}
                          placeholder="https://www.virustotal.com/gui/file/..."
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Mã SHA-256
                        </label>
                        <input
                          value={draft.sha256 ?? ""}
                          onChange={(e) => setDraft({ ...draft, sha256: e.target.value })}
                          placeholder="Dán mã SHA-256..."
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 font-mono dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Link Video Demo YouTube (tùy chọn)
                        </label>
                        <input
                          value={draft.demoVideoUrl ?? ""}
                          onChange={(e) => setDraft({ ...draft, demoVideoUrl: e.target.value })}
                          placeholder="https://www.youtube.com/watch?v=..."
                          className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Tính năng nổi bật (mỗi dòng 1 mục)
                        </label>
                        <textarea
                          rows={4}
                          value={featuresText}
                          onChange={(e) => setFeaturesText(e.target.value)}
                          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-zinc-600 dark:text-zinc-400">
                          Câu hỏi thường gặp FAQ (mỗi dòng: Câu hỏi | Trả lời)
                        </label>
                        <textarea
                          rows={3}
                          value={faqText}
                          onChange={(e) => setFaqText(e.target.value)}
                          placeholder="Có cần Internet không? | Chạy 100% offline trên máy."
                          className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-2 sm:col-span-2">
                        <label className="flex items-center gap-2 font-semibold text-zinc-700 dark:text-zinc-300">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.published)}
                            onChange={(e) =>
                              setDraft({ ...draft, published: e.target.checked })
                            }
                            className="h-4 w-4 rounded border-zinc-300 text-teal-600"
                          />
                          Hiển thị công khai
                        </label>

                        <button
                          type="button"
                          onClick={() => void saveApp(app.slug)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-800"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Lưu
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Feedback */}
        {tab === "feedback" && (
          <div className="mt-5 space-y-3">
            {feedback.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-[#111114]">
                Chưa có góp ý nào.
              </div>
            ) : (
              feedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#111114]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-zinc-950 dark:text-white">
                          {item.senderName}
                        </span>
                        {item.contact && (
                          <span className="text-zinc-500">({item.contact})</span>
                        )}
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          {item.appSlug}
                        </span>
                        <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                          {item.kind}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-zinc-700 dark:text-zinc-300">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {new Date(item.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleFbPublic(item.id, !item.isPublic)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                          item.isPublic
                            ? "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                            : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                        }`}
                        title="Bật/tắt hiển thị trên Lộ trình công khai ngoài trang chủ"
                      >
                        {item.isPublic ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        <span>{item.isPublic ? "Công khai" : "Ẩn"}</span>
                        {item.isPublic && (
                          <span className="inline-flex items-center gap-0.5 font-mono text-[11px]">
                            <ThumbsUp className="h-3 w-3" />
                            {item.votes ?? 0}
                          </span>
                        )}
                      </button>
                      <select
                        aria-label="Trạng thái phản hồi"
                        value={item.status}
                        onChange={(e) =>
                          void setFbStatus(item.id, e.target.value as FeedbackStatus)
                        }
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs leading-normal font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                      >
                        <option value="new">Mới</option>
                        <option value="in_progress">Đang xử lý</option>
                        <option value="done">Đã xong</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void removeFb(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40"
                        aria-label="Xóa phản hồi"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
