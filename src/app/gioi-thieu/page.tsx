import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/config/site";
import { getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { AppLogo } from "@/components/AppLogo";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Giới thiệu",
  description: `Giới thiệu về hệ sinh thái phần mềm ${SITE.name} do ${SITE.author} phát triển cho giáo viên và văn phòng Việt Nam.`,
  alternates: { canonical: "/gioi-thieu" },
};

export default async function AboutPage() {
  const apps = await getPublishedApps();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-slate-900">
      <Navbar apps={apps} variant="navy" />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
          <Link href="/" className="hover:text-blue-600">
            Trang chủ
          </Link>
          <span className="mx-2">/</span>
          <span className="font-semibold text-slate-900">Giới thiệu</span>
        </nav>

        <article className="mt-5 rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Về {SITE.name}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
            <strong>{SITE.name}</strong> là hệ sinh thái công cụ phần mềm tiếng Việt do{" "}
            <strong>{SITE.author}</strong> xây dựng với mục tiêu đơn giản: giúp giáo viên, trường
            học và người làm văn phòng giải quyết công việc hằng ngày nhanh hơn, nhẹ nhàng hơn mà
            không cần cài đặt phần mềm nặng nề hay trả phí phức tạp.
          </p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-sm font-semibold text-slate-950">Nguyên tắc phát triển</h2>
              <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
                <li>• Ưu tiên giao diện tiếng Việt rõ ràng, dễ làm quen ngay lần đầu.</li>
                <li>• Chạy offline ổn định, dữ liệu lưu trực tiếp trên máy người dùng.</li>
                <li>• Không quảng cáo, không chèn phần mềm rác trong bộ cài đặt.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h2 className="text-sm font-semibold text-slate-950">Liên hệ &amp; Hỗ trợ</h2>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                Mọi góp ý tính năng, báo lỗi hoặc đề xuất phần mềm mới cho trường học/văn phòng xin
                gửi qua mục <strong>Góp ý</strong> trên trang chủ hoặc liên hệ trực tiếp:
              </p>
              <p className="mt-3 text-xs font-semibold text-slate-900">
                Zalo hỗ trợ: {SITE.zaloContacts.map((c) => `${c.phone} (${c.name})`).join(" • ")}
              </p>
            </div>
          </div>

          <h2 className="mt-8 text-base font-semibold text-slate-950">
            Hệ sinh thái {apps.length} sản phẩm
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {apps.map((app) => (
              <Link
                key={app.slug}
                href={`/apps/${app.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-slate-200 p-3.5 transition hover:border-blue-300 hover:bg-slate-50"
              >
                <AppLogo slug={app.slug} name={app.name} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">{app.name}</div>
                  <div className="truncate text-xs text-slate-500">{app.tagline}</div>
                </div>
              </Link>
            ))}
          </div>
        </article>
      </main>

      <SiteFooter light />
    </div>
  );
}
