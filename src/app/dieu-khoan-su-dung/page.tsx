import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/config/site";
import { getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: `Điều khoản sử dụng các phần mềm và công cụ trực tuyến thuộc hệ sinh thái ${SITE.name}.`,
  alternates: { canonical: "/dieu-khoan-su-dung" },
};

export default async function TermsPage() {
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
          <span className="font-semibold text-slate-900">Điều khoản sử dụng</span>
        </nav>

        <article className="mt-5 space-y-5 rounded-3xl border border-slate-200 bg-white p-7 text-sm leading-relaxed text-slate-600 shadow-xs sm:p-10">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Điều khoản sử dụng
          </h1>
          <p className="text-xs text-slate-500">Cập nhật lần cuối: 27/12/2026</p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">1. Phạm vi sử dụng</h2>
            <p>
              Các phần mềm và tiện ích công bố miễn phí trên {SITE.name} được phép tải về và sử
              dụng cho mục đích cá nhân, giảng dạy, học tập và công việc văn phòng.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">
              2. Chia sẻ &amp; phân phối lại
            </h2>
            <p>
              Bạn được khuyến khích chia sẻ đường dẫn chính thức từ{" "}
              <strong>quannsoft.vercel.app</strong> cho đồng nghiệp và học sinh. Không chỉnh sửa,
              đóng gói lại bộ cài đặt để phát tán kèm mã độc hoặc bán lại trái phép dưới tên thương
              hiệu khác.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">3. Trách nhiệm sao lưu</h2>
            <p>
              Các phần mềm được cung cấp theo nguyên trạng nhằm hỗ trợ tốt nhất cho công việc thực
              tế. Người dùng nên chủ động sao lưu định kỳ các tệp tài liệu, bảng điểm và giáo án
              quan trọng trên máy cá nhân.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">4. Hỗ trợ &amp; cập nhật</h2>
            <p>
              Mọi thay đổi phiên bản sẽ được ghi nhận công khai trong mục Lịch sử phiên bản của từng
              phần mềm. Liên hệ hỗ trợ qua Zalo:{" "}
              <strong>
                {SITE.zaloContacts.map((c) => `${c.phone} (${c.name})`).join(" hoặc ")}
              </strong>
              .
            </p>
          </section>
        </article>
      </main>

      <SiteFooter light />
    </div>
  );
}
