import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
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
  const baseUrl = SITE.url.replace(/\/+$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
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
        url: `${baseUrl}/apps/${app.slug}`,
        ...(app.downloadUrl ? { downloadUrl: app.downloadUrl } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${baseUrl}/` },
          { "@type": "ListItem", position: 2, name: "Sản phẩm", item: `${baseUrl}/#san-pham` },
          {
            "@type": "ListItem",
            position: 3,
            name: app.name,
            item: `${baseUrl}/apps/${app.slug}`,
          },
        ],
      },
    ],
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
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-slate-900">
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

      <Navbar apps={apps} variant="navy" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {/* SEO Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="transition hover:text-blue-600">
            Trang chủ
          </Link>
          <span className="mx-2 text-slate-300">/</span>
          <Link href="/#san-pham" className="transition hover:text-blue-600">
            Sản phẩm
          </Link>
          <span className="mx-2 text-slate-300">/</span>
          <span className="font-semibold text-slate-900">{app.name}</span>
        </nav>

        {/* Clean Light Header Card with Real Logo */}
        <div className="mt-4 flex flex-col justify-between gap-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <AppLogo slug={app.slug} name={app.name} size="lg" priority />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {app.name}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  v{app.version}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Miễn phí
                </span>
                {app.badge && (
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {app.badge}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-600">{app.tagline}</p>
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
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 px-6 text-xs font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:brightness-105"
              >
                <ExternalLink className="h-4 w-4" />
                Mở dùng ngay
              </a>
            ) : (
              <a
                href={`/api/download/${app.slug}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-blue-500 to-blue-700 px-6 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-105"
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

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="font-display text-sm font-semibold text-slate-950">Giới thiệu</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{app.description}</p>

              <h3 className="mt-6 font-display text-sm font-semibold text-slate-950">
                Tính năng nổi bật
              </h3>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {app.features.map((feat, idx) => {
                  const spanLast =
                    app.features.length % 2 === 1 && idx === app.features.length - 1;
                  return (
                    <li
                      key={feat}
                      className={`flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 ${
                        spanLast ? "sm:col-span-2" : ""
                      }`}
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                      <span>{feat}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {app.faq && app.faq.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-blue-600" />
                  <h2 className="font-display text-sm font-semibold text-slate-950">
                    Câu hỏi thường gặp
                  </h2>
                </div>
                <div className="mt-4 space-y-2.5">
                  {app.faq.map((item) => (
                    <details
                      key={item.q}
                      className="group rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-slate-900">
                        <span>{item.q}</span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                      </summary>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-blue-600" />
                <h2 className="font-display text-sm font-semibold text-slate-950">
                  Lịch sử phiên bản
                </h2>
              </div>
              <div className="mt-4 space-y-3.5">
                {app.changelog.map((entry) => (
                  <div key={entry.version} className="border-l-2 border-blue-200 pl-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-950">
                      <span className="font-mono">v{entry.version}</span>
                      <span className="font-normal text-slate-400">{entry.date}</span>
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {entry.notes.map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Specs + Collapsible SHA-256 */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="font-display text-xs font-semibold text-slate-950">
                {isWebApp ? "Thông tin ứng dụng" : "Thông tin tệp"}
              </h2>
              <dl className="mt-3.5 space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">Nền tảng</dt>
                  <dd className="font-semibold text-slate-900">{app.platform}</dd>
                </div>
                <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{isWebApp ? "Hình thức" : "Dung lượng"}</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {isWebApp ? "Trình duyệt (Web App)" : app.fileSize}
                  </dd>
                </div>
                {app.downloads > 0 && (
                  <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
                    <dt className="text-slate-500">{isWebApp ? "Lượt mở" : "Lượt tải"}</dt>
                    <dd className="font-mono font-semibold text-blue-600">
                      {app.downloads.toLocaleString("vi-VN")}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-slate-500">Yêu cầu</dt>
                  <dd className="mt-1 font-medium text-slate-700">{app.requirements}</dd>
                </div>
              </dl>
            </div>

            {/* Collapsible File Verification (Closed by default) */}
            {isWebApp ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900">
                <strong>Chạy trực tiếp trên trình duyệt qua HTTPS:</strong> không cần cài đặt, dữ
                liệu lưu ngay trên máy của bạn.
              </div>
            ) : (
              <details className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        Kiểm chứng tệp an toàn (SHA-256)
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Bấm để xem mã SHA-256 &amp; lệnh kiểm tra
                      </div>
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                </summary>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5 text-xs">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">SHA-256</span>
                      {app.sha256 && <CopyHashButton value={app.sha256} />}
                    </div>
                    <code className="mt-1 block break-all rounded-xl bg-slate-100 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700">
                      {app.sha256 || "Đang cập nhật"}
                    </code>
                  </div>

                  {app.sha256 && (
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <Terminal className="h-3 w-3" />
                          PowerShell
                        </span>
                        <CopyHashButton value={psVerifyCmd} />
                      </div>
                      <code className="mt-1 block break-words rounded-xl bg-slate-100 p-2.5 font-mono text-[10px] leading-relaxed text-slate-700">
                        {psVerifyCmd}
                      </code>
                    </div>
                  )}

                  {app.virustotalUrl && (
                    <a
                      href={app.virustotalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                    >
                      Xem kết quả VirusTotal
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <div className="border-t border-slate-100 pt-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <Code2 className="h-3.5 w-3.5" />
                      Update API
                    </div>
                    <a
                      href={`/api/updates/${app.slug}`}
                      className="mt-1 block truncate font-mono text-[11px] text-blue-600 hover:underline"
                    >
                      /api/updates/{app.slug}
                    </a>
                  </div>
                </div>
              </details>
            )}

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900">
              <strong>An toàn &amp; minh bạch:</strong> miễn phí, không quảng cáo, không phần mềm
              rác, dữ liệu xử lý trực tiếp trên máy của bạn.
            </div>
          </aside>
        </div>

        {relatedApps.length > 0 && (
          <section
            aria-label="Phần mềm dùng kèm hiệu quả"
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-blue-600" />
              <h2 className="font-display text-sm font-semibold text-slate-950">
                Dùng kèm hiệu quả trong hệ sinh thái {SITE.name}
              </h2>
            </div>
            <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
              {relatedApps.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/apps/${rel.slug}`}
                  className="group flex min-w-0 items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-400/70 hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <AppLogo slug={rel.slug} name={rel.name} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-xs font-semibold text-slate-950">
                          {rel.name}
                        </span>
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                          v{rel.version}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-600">{rel.tagline}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-blue-600" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter light />
    </div>
  );
}
