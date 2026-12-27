import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  HelpCircle,
  History,
  Layers,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { DEFAULT_APPS, SITE } from "@/config/site";
import { getAppBySlug, getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { CopyHashButton } from "@/components/CopyHashButton";
import { AppLogo } from "@/components/AppLogo";
import { AppScreenshotGallery } from "@/components/AppScreenshotGallery";
import { ShareAppButton } from "@/components/ShareAppButton";
import { SiteFooter } from "@/components/SiteFooter";

export const revalidate = 60;

export async function generateStaticParams() {
  return DEFAULT_APPS.map((a) => ({ slug: a.slug }));
}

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
    alternates: {
      canonical: `/apps/${app.slug}`,
    },
    openGraph: {
      title: `${app.name} v${app.version} — ${SITE.name}`,
      description: app.tagline,
    },
  };
}

function getInstallerFilename(url: string, slug: string): string {
  try {
    const clean = url.split("?")[0];
    const last = clean.split("/").pop();
    if (last && last.includes(".")) return last;
  } catch {
    // fallback below
  }
  return `${slug}-setup.exe`;
}

export default async function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [app, apps] = await Promise.all([getAppBySlug(slug), getPublishedApps()]);
  if (!app || !app.published) notFound();

  const isWebApp = Boolean(app.liveUrl && !app.downloadUrl);
  const installerFile = getInstallerFilename(app.downloadUrl, app.slug);
  const psVerifyCmd = `Get-FileHash .\\${installerFile} -Algorithm SHA256`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    description: app.description,
    softwareVersion: app.version,
    operatingSystem: app.platform,
    applicationCategory:
      app.category === "teacher" ? "EducationalApplication" : "BusinessApplication",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "VND",
    },
    author: {
      "@type": "Person",
      name: SITE.author,
    },
    url: `${SITE.url.replace(/\/+$/, "")}/apps/${app.slug}`,
    ...(app.downloadUrl ? { downloadUrl: app.downloadUrl } : {}),
  };

  const relatedApps = (app.relatedSlugs ?? [])
    .map((s) => apps.find((a) => a.slug === s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const faqJsonLd =
    app.faq && app.faq.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: app.faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          })),
        }
      : null;

  return (
    <div className="studio-backdrop flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      <Navbar apps={apps} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Danh sách phần mềm
        </Link>

        {/* App Header Card with Real Logo */}
        <div className="mt-5 flex flex-col justify-between gap-5 rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-sm sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#0E1525]/90">
          <div className="flex items-center gap-4">
            <AppLogo slug={app.slug} name={app.name} size="lg" priority />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                  {app.name}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  v{app.version}
                </span>
                {app.badge && (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">
                    {app.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {app.tagline}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <ShareAppButton
              title={`${app.name} v${app.version} — ${SITE.name}`}
              text={app.tagline}
              path={`/apps/${app.slug}`}
            />
            {app.liveUrl ? (
              <a
                href={`/api/download/${app.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 text-xs font-bold text-slate-950 shadow-md shadow-emerald-600/25 ring-1 ring-white/20 transition hover:brightness-110"
              >
                <ExternalLink className="h-4 w-4" />
                Mở dùng ngay
              </a>
            ) : (
              <a
                href={`/api/download/${app.slug}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-6 text-xs font-bold text-white shadow-md shadow-blue-600/25 ring-1 ring-white/20 transition hover:brightness-110"
              >
                <Download className="h-4 w-4" />
                Tải xuống v{app.version}
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          {/* Main Column */}
          <div className="min-w-0 space-y-5 lg:col-span-2">
            <AppScreenshotGallery
              screenshots={app.screenshots}
              demoVideoUrl={app.demoVideoUrl}
              appName={app.name}
            />

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90">
              <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Giới thiệu
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {app.description}
              </p>

              <h3 className="mt-6 font-display text-sm font-bold text-slate-950 dark:text-white">
                Tính năng nổi bật
              </h3>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {app.features.map((feat, idx) => {
                  const spanLast =
                    app.features.length % 2 === 1 && idx === app.features.length - 1;
                  return (
                    <li
                      key={feat}
                      className={`flex items-start gap-2.5 rounded-xl border border-slate-200/75 bg-slate-50/75 p-3 text-xs leading-relaxed text-slate-700 dark:border-white/8 dark:bg-white/[0.03] dark:text-slate-300 ${
                        spanLast ? "sm:col-span-2" : ""
                      }`}
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" />
                      <span>{feat}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {app.faq && app.faq.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                  <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                    Câu hỏi thường gặp
                  </h2>
                </div>
                <div className="mt-4 space-y-2.5">
                  {app.faq.map((item) => (
                    <details
                      key={item.q}
                      className="group rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3 dark:border-white/8 dark:bg-white/[0.03]"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-slate-900 dark:text-white">
                        <span>{item.q}</span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                      </summary>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.a}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                  Lịch sử phiên bản
                </h2>
              </div>
              <div className="mt-4 space-y-3.5">
                {app.changelog.map((entry) => (
                  <div
                    key={entry.version}
                    className="border-l-2 border-blue-200 pl-3.5 dark:border-sky-500/30"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-950 dark:text-white">
                      <span className="font-mono">v{entry.version}</span>
                      <span className="font-normal text-slate-400">{entry.date}</span>
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {entry.notes.map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Specs & Verification */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90">
              <h2 className="font-display text-xs font-bold text-slate-950 dark:text-white">
                {isWebApp ? "Thông tin ứng dụng" : "Thông tin tệp"}
              </h2>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-white/8">
                  <dt className="text-slate-500">Nền tảng</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">
                    {app.platform}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-white/8">
                  <dt className="text-slate-500">{isWebApp ? "Hình thức" : "Dung lượng"}</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                    {isWebApp ? "Trình duyệt (Web App)" : app.fileSize}
                  </dd>
                </div>
                {app.downloads > 0 && (
                  <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 dark:border-white/8">
                    <dt className="text-slate-500">{isWebApp ? "Lượt mở" : "Lượt tải"}</dt>
                    <dd className="font-mono font-semibold text-blue-600 dark:text-sky-400">
                      {app.downloads.toLocaleString("vi-VN")}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500">Yêu cầu</dt>
                  <dd className="mt-1 font-medium text-slate-700 dark:text-slate-300">
                    {app.requirements}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-950 dark:text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                An toàn & Tin cậy
              </div>

              <div className="mt-3 space-y-2.5 text-xs">
                {isWebApp ? (
                  <p className="rounded-xl bg-emerald-50 p-3 leading-relaxed text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                    Chạy trực tiếp trên trình duyệt qua HTTPS — không cần cài đặt, không thu thập dữ liệu.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Miễn phí, không quảng cáo, không phần mềm rác</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Xử lý dữ liệu trực tiếp trên máy cá nhân</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>Bản cài đặt chính chủ có mã kiểm chứng SHA-256</span>
                      </li>
                    </ul>

                    {app.virustotalUrl && (
                      <a
                        href={app.virustotalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Xem kết quả VirusTotal
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}

                    <details className="group border-t border-slate-100 pt-2.5 dark:border-white/8">
                      <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-semibold text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
                        <span>Chi tiết kỹ thuật & SHA-256</span>
                        <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
                      </summary>

                      <div className="mt-3 space-y-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-slate-500">SHA-256</span>
                            {app.sha256 && <CopyHashButton value={app.sha256} />}
                          </div>
                          <code className="mt-1 block break-all rounded-xl bg-slate-100 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700 dark:bg-white/5 dark:text-slate-300">
                            {app.sha256 || "Đang cập nhật"}
                          </code>
                        </div>

                        {app.sha256 && (
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <Terminal className="h-3 w-3" />
                                PowerShell
                              </span>
                              <CopyHashButton value={psVerifyCmd} />
                            </div>
                            <code className="mt-1 block break-words rounded-xl bg-slate-100 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700 dark:bg-white/5 dark:text-slate-300">
                              {psVerifyCmd}
                            </code>
                          </div>
                        )}

                        <div className="border-t border-slate-100 pt-2.5 dark:border-white/8">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                            <Code2 className="h-3.5 w-3.5" />
                            Update API
                          </div>
                          <a
                            href={`/api/updates/${app.slug}`}
                            className="mt-1 block truncate font-mono text-[11px] text-blue-600 hover:underline dark:text-sky-400"
                          >
                            /api/updates/{app.slug}
                          </a>
                        </div>
                      </div>
                    </details>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>

        {relatedApps.length > 0 && (
          <section
            aria-label="Phần mềm dùng kèm hiệu quả"
            className="mt-8 rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90"
          >
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                Dùng kèm hiệu quả trong hệ sinh thái {SITE.name}
              </h2>
            </div>
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {relatedApps.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/apps/${rel.slug}`}
                  className="group flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/75 p-3.5 transition hover:border-blue-400/60 hover:bg-white dark:border-white/8 dark:bg-white/[0.03] dark:hover:border-sky-400/40 dark:hover:bg-white/[0.06]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AppLogo slug={rel.slug} name={rel.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-xs font-bold text-slate-950 dark:text-white">
                          {rel.name}
                        </span>
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                          v{rel.version}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                        {rel.tagline}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-blue-600 dark:group-hover:text-sky-400" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
