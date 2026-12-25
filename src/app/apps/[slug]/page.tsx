import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Download,
  ExternalLink,
  HardDrive,
  History,
  ShieldCheck,
} from "lucide-react";
import { SITE } from "@/config/site";
import { getAppBySlug, getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { CopyHashButton } from "@/components/CopyHashButton";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) return { title: "Không tìm thấy phần mềm" };
  return {
    title: `${app.name} v${app.version}`,
    description: app.tagline,
    openGraph: {
      title: `${app.name} v${app.version} — ${SITE.name}`,
      description: app.tagline,
    },
  };
}

export default async function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [app, apps] = await Promise.all([getAppBySlug(slug), getPublishedApps()]);
  if (!app || !app.published) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar apps={apps} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại danh sách phần mềm
        </Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-3">
          {/* Main info */}
          <div className="space-y-8 lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {app.name}
                </h1>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  v{app.version}
                </span>
                {app.badge && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    {app.badge}
                  </span>
                )}
              </div>
              <p className="mt-2 text-base font-medium text-slate-600 dark:text-slate-300">
                {app.tagline}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {app.description}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tính năng nổi bật
              </h2>
              <ul className="mt-4 space-y-3">
                {app.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-indigo-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Lịch sử phiên bản (Changelog)
                </h2>
              </div>
              <div className="mt-4 space-y-4">
                {app.changelog.map((entry) => (
                  <div
                    key={entry.version}
                    className="border-l-2 border-indigo-200 pl-4 dark:border-indigo-500/40"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                      <span>v{entry.version}</span>
                      <span className="font-normal text-slate-400">({entry.date})</span>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {entry.notes.map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Download & Trust Sidebar */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              {app.liveUrl ? (
                <a
                  href={`/api/download/${app.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <ExternalLink className="h-4 w-4" />
                  Mở dùng ngay trên trình duyệt
                </a>
              ) : (
                <a
                  href={`/api/download/${app.slug}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
                >
                  <Download className="h-4 w-4" />
                  Tải xuống v{app.version}
                </a>
              )}

              <dl className="mt-5 space-y-3 text-xs">
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <dt className="text-slate-500">Nền tảng</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">
                    {app.platform}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <dt className="text-slate-500">Dung lượng</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">
                    {app.fileSize}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
                  <dt className="text-slate-500">Lượt tải</dt>
                  <dd className="font-semibold text-indigo-600 dark:text-indigo-400">
                    {app.downloads.toLocaleString("vi-VN")}
                  </dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-slate-500">
                    <HardDrive className="h-3.5 w-3.5" />
                    Yêu cầu hệ thống
                  </dt>
                  <dd className="mt-1 font-medium text-slate-700 dark:text-slate-300">
                    {app.requirements}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                Xác thực an toàn
              </div>

              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">SHA-256 Checksum</span>
                    {app.sha256 && <CopyHashButton value={app.sha256} />}
                  </div>
                  <code className="mt-1 block break-all rounded-lg bg-white p-2 font-mono text-[11px] text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                    {app.sha256 || "Chưa gắn mã SHA-256 (cập nhật trong /admin)"}
                  </code>
                </div>

                {app.virustotalUrl ? (
                  <a
                    href={app.virustotalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                  >
                    Xem kết quả quét VirusTotal
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Có thể gắn link kết quả VirusTotal cho bản cài đặt trong trang <code>/admin</code>.
                  </p>
                )}

                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    <Code2 className="h-3.5 w-3.5 text-indigo-500" />
                    Auto-Update JSON Endpoint
                  </div>
                  <a
                    href={`/api/updates/${app.slug}`}
                    className="mt-1 block truncate font-mono text-[11px] text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    /api/updates/{app.slug}
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
