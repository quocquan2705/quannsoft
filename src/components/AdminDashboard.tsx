"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Inbox,
  Lock,
  LogOut,
  Megaphone,
  Package,
  RefreshCw,
  Save,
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
      published: app.published,
    });
  };

  const saveApp = async (slug: string) => {
    const res = await fetch(`/api/admin/apps/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      showToast(json.error || "Lỗi cập nhật phần mềm.");
      return;
    }
    setEditingSlug(null);
    showToast("Đã lưu thông tin phần mềm.");
    await fetchOverview();
  };

  const saveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ announcement, announcementActive }),
    });
    if (res.ok) {
      showToast("Đã cập nhật thông báo toàn trang.");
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
      showToast("Đã cập nhật trạng thái phản hồi.");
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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-lg dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-sm font-bold text-white">
              QS
            </span>
            <div>
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                {SITE.name} Admin
              </h1>
              <p className="text-xs text-slate-500">Đăng nhập trang quản trị</p>
            </div>
          </div>

          <form onSubmit={onLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mật khẩu quản trị
              </label>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-950"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loggingIn ? "Đang xác thực..." : "Đăng nhập"}
            </button>
          </form>

          {usingDefaultPassword && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-[11px] text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
              Chế độ máy cục bộ: mật khẩu mặc định là <code>quannsoft-admin</code>. Hãy đặt{" "}
              <code>ADMIN_PASSWORD</code> trong biến môi trường trước khi đưa lên mạng.
            </p>
          )}

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang chủ {SITE.name}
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-xs font-bold text-white"
            >
              QS
            </Link>
            <div>
              <h1 className="text-sm font-bold text-slate-900 dark:text-white">
                {SITE.name} Admin Console
              </h1>
              <p className="text-[11px] text-slate-500">
                Lưu trữ:{" "}
                <strong className="uppercase text-indigo-600 dark:text-indigo-400">
                  {data?.meta.storageMode ?? "..."}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOverview()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </button>
            <Link
              href="/"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              Xem web
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {toast && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Tổng lượt tải</span>
              <Download className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {totalDownloads.toLocaleString("vi-VN")}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Phần mềm đang bật</span>
              <Package className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {apps.filter((a) => a.published).length} / {apps.length}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Phản hồi mới</span>
              <Inbox className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {newFeedbackCount}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Cơ sở dữ liệu</span>
              <Database className="h-4 w-4 text-cyan-500" />
            </div>
            <div className="mt-2 text-sm font-bold text-slate-900 dark:text-white">
              {data?.meta.storageMode === "supabase"
                ? "Supabase Cloud"
                : "Local JSON (data/store.json)"}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          {[
            { id: "overview", label: "Tổng quan & Thông báo", icon: BarChart3 },
            { id: "apps", label: `Quản lý Phần mềm (${apps.length})`, icon: Package },
            { id: "feedback", label: `Góp ý & Báo lỗi (${feedback.length})`, icon: Inbox },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Overview + Banner */}
        {tab === "overview" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Lượt tải theo từng phần mềm
              </h2>
              <div className="mt-5 space-y-4">
                {apps.map((app) => {
                  const pct = Math.round((app.downloads / maxDownloads) * 100);
                  return (
                    <div key={app.slug}>
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-700 dark:text-slate-300">
                          {app.name} <span className="text-slate-400">(v{app.version})</span>
                        </span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {app.downloads.toLocaleString("vi-VN")}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-cyan-500 transition-all"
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
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Thanh thông báo đầu trang
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Hiển thị thông báo phiên bản mới hoặc lịch bảo trì ngay trên đầu trang chủ.
              </p>

              <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={announcementActive}
                  onChange={(e) => setAnnouncementActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                Bật hiển thị thanh thông báo
              </label>

              <textarea
                rows={3}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="Nhập nội dung thông báo..."
                className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />

              <button
                type="submit"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Save className="h-3.5 w-3.5" />
                Lưu thông báo
              </button>
            </form>
          </div>
        )}

        {/* Tab 2: Apps Manager */}
        {tab === "apps" && (
          <div className="mt-6 space-y-4">
            {apps.map((app) => {
              const editing = editingSlug === app.slug;
              return (
                <div
                  key={app.slug}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {app.name}
                        </h3>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          v{app.version}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            app.published
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {app.published ? "Đang hiển thị" : "Đang ẩn"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{app.tagline}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => (editing ? setEditingSlug(null) : startEdit(app))}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
                    >
                      {editing ? "Đóng" : "Chỉnh sửa"}
                    </button>
                  </div>

                  {editing && (
                    <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2 dark:border-slate-800">
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          Phiên bản
                        </label>
                        <input
                          value={draft.version ?? ""}
                          onChange={(e) => setDraft({ ...draft, version: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          Dung lượng &amp; Nhãn (Badge)
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={draft.fileSize ?? ""}
                            onChange={(e) => setDraft({ ...draft, fileSize: e.target.value })}
                            placeholder="~18 MB"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                          />
                          <input
                            value={draft.badge ?? ""}
                            onChange={(e) => setDraft({ ...draft, badge: e.target.value })}
                            placeholder="Mới nhất"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          Link tải trực tiếp (GitHub Releases / Cloudflare R2)
                        </label>
                        <input
                          value={draft.downloadUrl ?? ""}
                          onChange={(e) => setDraft({ ...draft, downloadUrl: e.target.value })}
                          placeholder="https://github.com/user/repo/releases/download/v1.0/Setup.exe"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          GitHub Repo (tự đồng bộ bản mới nhất, vd: user/classt)
                        </label>
                        <input
                          value={draft.githubRepo ?? ""}
                          onChange={(e) => setDraft({ ...draft, githubRepo: e.target.value })}
                          placeholder="username/repo"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          Link kết quả VirusTotal
                        </label>
                        <input
                          value={draft.virustotalUrl ?? ""}
                          onChange={(e) => setDraft({ ...draft, virustotalUrl: e.target.value })}
                          placeholder="https://www.virustotal.com/gui/file/..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block font-semibold text-slate-600 dark:text-slate-400">
                          Mã SHA-256 Checksum
                        </label>
                        <input
                          value={draft.sha256 ?? ""}
                          onChange={(e) => setDraft({ ...draft, sha256: e.target.value })}
                          placeholder="Dán mã SHA-256 từ file SHA256SUMS.txt..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-950"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-2 sm:col-span-2">
                        <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.published)}
                            onChange={(e) =>
                              setDraft({ ...draft, published: e.target.checked })
                            }
                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                          />
                          Hiển thị công khai trên trang chủ
                        </label>

                        <button
                          type="button"
                          onClick={() => void saveApp(app.slug)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                        >
                          <Save className="h-3.5 w-3.5" />
                          Lưu thay đổi
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 3: Feedback Inbox */}
        {tab === "feedback" && (
          <div className="mt-6 space-y-3">
            {feedback.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Chưa có góp ý hoặc báo lỗi nào từ người dùng.
              </div>
            ) : (
              feedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {item.senderName}
                        </span>
                        {item.contact && (
                          <span className="text-slate-500">({item.contact})</span>
                        )}
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {item.appSlug}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.kind}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                        {item.message}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {new Date(item.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          void setFbStatus(item.id, e.target.value as FeedbackStatus)
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="new">Mới</option>
                        <option value="in_progress">Đang xử lý</option>
                        <option value="done">Đã xong</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void removeFb(item.id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/40"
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
