import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Code2,
  Download,
  ExternalLink,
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

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Danh sách phần mềm
        </Link>

        {/* Top Header + Primary Action Bar */}
        <div className="mt-5 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end dark:border-zinc-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                {app.name}
              </h1>
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                v{app.version}
              </span>
              {app.badge && (
                <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300">
                  {app.badge}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              {app.tagline}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {app.liveUrl ? (
              <a
                href={`/api/download/${app.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-5 text-xs font-semibold text-white transition hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
              >
                <ExternalLink className="h-4 w-4" />
                Mở dùng ngay
              </a>
            ) : (
              <a
                href={`/api/download/${app.slug}`}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <Download className="h-4 w-4" />
                Tải xuống v{app.version}
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Left: Description, Features, Changelog */}
          <div className="space-y-5 lg:col-span-2">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]">
              <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                Giới thiệu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {app.description}
              </p>

              <h3 className="mt-5 font-display text-sm font-bold text-zinc-950 dark:text-white">
                Tính năng chính
              </h3>
              <ul className="mt-2.5 space-y-2">
                {app.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-zinc-500" />
                <h2 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                  Lịch sử phiên bản
                </h2>
              </div>
              <div className="mt-3.5 space-y-3.5">
                {app.changelog.map((entry) => (
                  <div
                    key={entry.version}
                    className="border-l-2 border-zinc-200 pl-3.5 dark:border-zinc-800"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-zinc-950 dark:text-white">
                      <span className="font-mono">v{entry.version}</span>
                      <span className="font-normal text-zinc-400">{entry.date}</span>
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                      {entry.notes.map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Specs & Verification */}
          <aside className="space-y-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]">
              <h2 className="font-display text-xs font-bold text-zinc-950 dark:text-white">
                Thông tin tệp
              </h2>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-zinc-100 pb-2 dark:border-zinc-800/80">
                  <dt className="text-zinc-500">Nền tảng</dt>
                  <dd className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {app.platform}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-zinc-100 pb-2 dark:border-zinc-800/80">
                  <dt className="text-zinc-500">Dung lượng</dt>
                  <dd className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                    {app.fileSize}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-zinc-100 pb-2 dark:border-zinc-800/80">
                  <dt className="text-zinc-500">Lượt tải</dt>
                  <dd className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                    {app.downloads.toLocaleString("vi-VN")}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Yêu cầu</dt>
                  <dd className="mt-1 font-medium text-zinc-700 dark:text-zinc-300">
                    {app.requirements}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#111114]">
              <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-950 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Kiểm chứng an toàn
              </div>

              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500">SHA-256</span>
                    {app.sha256 && <CopyHashButton value={app.sha256} />}
                  </div>
                  <code className="mt-1 block break-all rounded-lg bg-zinc-100 p-2 font-mono text-[11px] text-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                    {app.sha256 || "Chưa cập nhật"}
                  </code>
                </div>

                {app.virustotalUrl && (
                  <a
                    href={app.virustotalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Kết quả VirusTotal
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}

                <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">
                    <Code2 className="h-3.5 w-3.5" />
                    Update JSON
                  </div>
                  <a
                    href={`/api/updates/${app.slug}`}
                    className="mt-1 block truncate font-mono text-[11px] text-teal-700 hover:underline dark:text-teal-400"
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
