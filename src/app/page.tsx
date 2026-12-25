import Link from "next/link";
import {
  ArrowDown,
  CheckCircle2,
  Cpu,
  Download,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SITE } from "@/config/site";
import { getPublishedApps, getStoreData } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { AppShowcase } from "@/components/AppShowcase";
import { FeedbackForm } from "@/components/FeedbackForm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [apps, store] = await Promise.all([getPublishedApps(), getStoreData()]);
  const totalDownloads = apps.reduce((sum, a) => sum + a.downloads, 0);

  return (
    <div className="flex min-h-screen flex-col">
      {store.settings.announcementActive && store.settings.announcement && (
        <div className="bg-indigo-600 px-4 py-2 text-center text-xs font-medium text-white">
          {store.settings.announcement}
        </div>
      )}

      <Navbar apps={apps} />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-hero-grid relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-3xl rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-500/20" />
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs dark:border-indigo-500/30 dark:bg-slate-900/90 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Hệ sinh thái phần mềm miễn phí cho Giáo viên &amp; Văn phòng
              </span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                Công cụ tinh gọn, cài là chạy —{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-cyan-500 bg-clip-text text-transparent">
                  tiết kiệm hàng giờ mỗi tuần
                </span>
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                {SITE.description}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#san-pham"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700"
                >
                  Khám phá phần mềm
                  <ArrowDown className="h-4 w-4" />
                </a>
                <a
                  href="/office/index.html"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50"
                >
                  Mở Bộ Office Cá Nhân ngay
                </a>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-4 backdrop-blur-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900/70">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {apps.length}
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Phần mềm hoàn thiện
                  </div>
                </div>
                <div className="border-x border-slate-200 dark:border-slate-800">
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {totalDownloads.toLocaleString("vi-VN")}
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Lượt tải &amp; sử dụng
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    100%
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Miễn phí &amp; Không quảng cáo
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Products */}
        <AppShowcase apps={apps} />

        {/* Trust & SmartScreen guide */}
        <section
          id="an-toan"
          className="border-y border-slate-200/80 bg-white py-14 dark:border-slate-800/80 dark:bg-slate-900/50"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Minh bạch an toàn &amp; Hướng dẫn cài đặt
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Mọi bản phát hành trên QuannSoft đều được kiểm tra kỹ và đi kèm mã băm SHA-256 để bạn đối chiếu.
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <ShieldCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Kiểm chứng SHA-256 &amp; VirusTotal
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Mỗi phần mềm đều hỗ trợ gắn mã SHA-256 và đường dẫn kết quả quét VirusTotal công khai ngay tại trang chi tiết.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <ShieldAlert className="h-6 w-6 text-amber-500" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Nếu Windows hiện cảnh báo xanh?
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Phần mềm độc lập chưa mua chứng chỉ ký số thương mại thường hiện Windows SmartScreen. Hãy bấm{" "}
                  <strong>More info (Thông tin thêm) → Run anyway (Vẫn chạy)</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <Cpu className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  Chạy offline &amp; bảo mật dữ liệu
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Tài liệu giáo án, bảng điểm và file văn phòng được xử lý hoàn toàn trên máy cá nhân, không tải lên máy chủ lạ.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feedback */}
        <FeedbackForm apps={apps} />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" />
            <span>
              © {new Date().getFullYear()} <strong>{SITE.name}</strong> — Phát triển bởi{" "}
              {SITE.author}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>Zalo hỗ trợ: {SITE.zaloContact}</span>
            <Link href="/admin" className="inline-flex items-center gap-1 hover:text-indigo-500">
              <Lock className="h-3 w-3" />
              Quản trị
            </Link>
            <a href="/api/updates/classt" className="inline-flex items-center gap-1 hover:text-indigo-500">
              <Download className="h-3 w-3" />
              Update API
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
