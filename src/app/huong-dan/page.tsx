import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Download,
  FileSpreadsheet,
  Gamepad2,
  Monitor,
  ShieldCheck,
  Trophy,
  Wifi,
} from "lucide-react";
import { SITE } from "@/config/site";
import { getPublishedApps } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Hướng dẫn nhanh & Thư viện File mẫu",
  description:
    "Hướng dẫn cài đặt an toàn (SmartScreen, SHA-256), kết nối LAN/Wi-Fi cho ClassT, Bốc Thăm, EduGame và tải miễn phí các bộ đề mẫu Excel/CSV chuẩn UTF-8.",
  alternates: {
    canonical: "/huong-dan",
  },
};

const QUICK_GUIDES = [
  {
    icon: ShieldCheck,
    color: "text-emerald-600 dark:text-emerald-400",
    title: "1. Cài đặt an toàn khi Windows báo SmartScreen",
    appSlug: "",
    steps: [
      "Mở trang Chi tiết phần mềm trên QuannSoft và sao chép lệnh Get-FileHash (PowerShell) để đối chiếu mã SHA-256 gốc.",
      "Khi chạy file Setup, nếu Windows hiện khung xanh SmartScreen: bấm More info (Thông tin thêm) → chọn Run anyway (Vẫn chạy).",
      "Mọi phần mềm QuannSoft đều chạy offline trực tiếp trên máy, không thu thập dữ liệu giáo án.",
    ],
  },
  {
    icon: Monitor,
    color: "text-blue-600 dark:text-sky-400",
    title: "2. Kết nối phòng máy LAN cho ClassT",
    appSlug: "classt",
    steps: [
      "Cài bản Máy Giáo Viên trên máy chủ và bản Máy Học Sinh trên các máy trạm trong cùng mạng LAN.",
      "Ở lần mở đầu tiên, bấm Allow access (Cho phép) khi Windows Defender Firewall hỏi quyền mạng nội bộ.",
      "Đặt đúng số lớp và cổng mặc định (TCP 50505 / UDP 50506) — màn hình các máy trạm sẽ tự hiện ngay.",
    ],
  },
  {
    icon: Wifi,
    color: "text-amber-600 dark:text-amber-400",
    title: "3. Chiếu bảng đấu trực tiếp qua Wi-Fi với Bốc Thăm",
    appSlug: "boctham",
    steps: [
      "Tạo giải đấu, nhập danh sách VĐV/đội và bấm Bốc thăm để sinh sơ đồ loại trực tiếp hoặc vòng bảng.",
      "Bấm nút Xem QR trên thanh công cụ — giáo viên & khán giả quét QR bằng điện thoại cùng Wi-Fi để xem tỷ số cập nhật tức thì.",
      "Dữ liệu tự động sao lưu xoay vòng 20 bản ngay trên máy, an tâm khi mất điện giữa giải.",
    ],
  },
  {
    icon: Gamepad2,
    color: "text-violet-600 dark:text-violet-400",
    title: "4. Tổ chức phòng chơi EduGame cho cả lớp 40–50 học sinh",
    appSlug: "edugame",
    steps: [
      "Vào Khu vực Giáo viên → chọn 1 trong 2 bộ đề mẫu hoặc bấm Soạn / Import Excel để nạp bộ câu hỏi riêng.",
      "Chọn Mở phòng Live (Đào Kho Báu) để chiếu mã 6 ký tự + QR cho cả lớp thi đấu, hoặc Giao bài (Thủ Thành) cho bài tập về nhà.",
      "Kết thúc trận đấu, bấm Xuất Excel (.xlsx) để lấy bảng điểm và danh sách câu học sinh hay sai nhất.",
    ],
  },
  {
    icon: Trophy,
    color: "text-indigo-600 dark:text-indigo-400",
    title: "5. Xuất danh sách CSV không lỗi font cho SMAS / VnEdu / Azota",
    appSlug: "converter-studio-pro",
    steps: [
      "Mở Converter Studio Pro → chọn nhóm Chuyển Đổi File → bấm Excel → CSV (Chuẩn UTF-8 Tiếng Việt).",
      "Kéo thả file danh sách học sinh vào cửa sổ; file CSV đầu ra tự động gắn mã hóa UTF-8 BOM tương thích 100% với SMAS, VnEdu và Azota.",
    ],
  },
];

const TEMPLATES = [
  {
    name: "Mẫu bộ đề EduGame — Tin học THPT (5 câu mẫu)",
    desc: "Định dạng CSV chuẩn UTF-8 BOM, mở trực tiếp bằng Excel để điền thêm câu hỏi rồi nạp vào EduGame.",
    file: "/templates/mau-de-edugame-tin-hoc.csv",
    tag: "EduGame • Tin học",
  },
  {
    name: "Mẫu bộ đề EduGame — Tiếng Anh cơ bản (5 câu mẫu)",
    desc: "Cấu trúc chuẩn 4 đáp án A/B/C/D kèm cột giải thích chi tiết sau mỗi câu trả lời.",
    file: "/templates/mau-de-edugame-tieng-anh.csv",
    tag: "EduGame • Tiếng Anh",
  },
  {
    name: "Mẫu danh sách học sinh chuẩn (ClassT / SMAS / Bốc Thăm)",
    desc: "Bảng mẫu STT, Họ tên, Lớp, Giới tính, Máy trạm — mở trên Excel không bị lỗi font tiếng Việt.",
    file: "/templates/mau-danh-sach-hoc-sinh.csv",
    tag: "ClassT • Văn phòng",
  },
];

export default async function GuidesPage() {
  const apps = await getPublishedApps();

  return (
    <div className="studio-backdrop flex min-h-screen flex-col">
      <Navbar apps={apps} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-blue-600 dark:text-slate-400 dark:hover:text-sky-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Về trang chủ {SITE.name}
        </Link>

        {/* Hero Banner */}
        <div className="mt-5 rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#0E1525]/90">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">
            <BookOpen className="h-3.5 w-3.5" />
            Trung tâm hỗ trợ {SITE.name}
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Hướng dẫn nhanh & Thư viện File mẫu
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Tất cả bước cài đặt an toàn, kết nối mạng LAN/Wi-Fi và bộ file mẫu Excel/CSV chuẩn tiếng Việt — tiện gửi nhanh cho giáo viên hoặc đồng nghiệp qua Zalo.
          </p>
        </div>

        {/* Section 1: Quick Guides */}
        <section aria-label="Hướng dẫn cài đặt và sử dụng nhanh" className="mt-7 space-y-4">
          {QUICK_GUIDES.map((guide) => {
            const Icon = guide.icon;
            return (
              <article
                key={guide.title}
                className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs sm:p-6 dark:border-white/10 dark:bg-[#0E1525]/90"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-950 sm:text-base dark:text-white">
                    <Icon className={`h-4 w-4 shrink-0 ${guide.color}`} />
                    <span>{guide.title}</span>
                  </h2>
                  {guide.appSlug && (
                    <Link
                      href={`/apps/${guide.appSlug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-sky-400"
                    >
                      Mở trang phần mềm
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
                <ol className="mt-3.5 space-y-2 pl-5 text-xs leading-relaxed text-slate-600 list-decimal sm:text-sm dark:text-slate-300">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </article>
            );
          })}
        </section>

        {/* Section 2: Templates Hub */}
        <section
          id="mau-de"
          aria-label="Thư viện file mẫu và bộ đề miễn phí"
          className="mt-8 rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 via-white/95 to-teal-50/60 p-6 shadow-xs dark:border-emerald-500/20 dark:from-emerald-950/30 dark:via-[#0E1525]/95 dark:to-teal-950/20"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-base font-extrabold text-slate-950 dark:text-white">
                Thư viện Bộ đề & File mẫu miễn phí
              </h2>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              Chuẩn UTF-8 BOM • Mở trực tiếp bằng Excel
            </span>
          </div>

          <div className="mt-4 grid gap-3.5 md:grid-cols-3">
            {TEMPLATES.map((tpl) => (
              <div
                key={tpl.file}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white/95 p-4 dark:border-white/10 dark:bg-[#0B1120]/90"
              >
                <div>
                  <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                    {tpl.tag}
                  </span>
                  <h3 className="mt-2 font-display text-xs font-bold text-slate-950 sm:text-sm dark:text-white">
                    {tpl.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {tpl.desc}
                  </p>
                </div>

                <a
                  href={tpl.file}
                  download
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 text-xs font-bold text-slate-950 shadow-xs transition hover:brightness-110"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải file mẫu (.csv)
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
