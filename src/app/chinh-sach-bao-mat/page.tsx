import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/config/site";
import { getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: `Chính sách bảo mật và quyền riêng tư của hệ sinh thái phần mềm ${SITE.name}.`,
  alternates: { canonical: "/chinh-sach-bao-mat" },
};

export default async function PrivacyPage() {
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
          <span className="font-semibold text-slate-900">Chính sách bảo mật</span>
        </nav>

        <article className="mt-5 space-y-5 rounded-3xl border border-slate-200 bg-white p-7 text-sm leading-relaxed text-slate-600 shadow-xs sm:p-10">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Chính sách bảo mật &amp; Quyền riêng tư
          </h1>
          <p className="text-xs text-slate-500">Cập nhật lần cuối: 27/12/2026</p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">
              1. Dữ liệu trong các phần mềm cài đặt
            </h2>
            <p>
              Các phần mềm Desktop của {SITE.name} (như WXOffice, ClassT, Bốc Thăm, Converter Studio
              Pro) hoạt động trực tiếp trên máy tính của bạn hoặc trong mạng nội bộ LAN. Tài liệu
              giáo án, bảng điểm, danh sách học sinh và tệp văn phòng{" "}
              <strong>không được gửi lên máy chủ bên thứ ba</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">
              2. Dữ liệu trên website {SITE.name}
            </h2>
            <p>
              Website không yêu cầu tạo tài khoản để tải phần mềm. Khi bạn chủ động gửi biểu mẫu{" "}
              <em>Góp ý / Báo lỗi</em>, chúng tôi chỉ lưu tên hiển thị, thông tin liên hệ bạn tự
              nhập (không bắt buộc) và nội dung phản hồi để phục vụ việc sửa lỗi và hỗ trợ.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">
              3. Minh bạch tệp tải xuống
            </h2>
            <p>
              Mọi bộ cài đặt chính thức đều được phân phối qua HTTPS từ GitHub Releases chính chủ và
              có công bố mã SHA-256 ngay trong mục <em>Kiểm chứng tệp an toàn</em> của từng trang
              sản phẩm để người dùng tự đối chiếu khi cần.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-950">4. Liên hệ về quyền riêng tư</h2>
            <p>
              Nếu bạn muốn yêu cầu xóa nội dung phản hồi đã gửi hoặc báo cáo vấn đề bảo mật, vui
              lòng liên hệ trực tiếp Zalo hỗ trợ:{" "}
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
