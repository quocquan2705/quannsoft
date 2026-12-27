import Link from "next/link";
import { ArrowDown, BookOpen } from "lucide-react";
import type { AppItem } from "@/lib/types";
import { AppLogo } from "@/components/AppLogo";

export function HomeHero({ apps }: { apps: AppItem[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:pt-14">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        {/* Left: Editorial Brand Message */}
        <div className="lg:col-span-6">
          <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-blue-700 dark:text-sky-300">
            Hệ sinh thái phần mềm Việt
          </span>

          <h1 className="mt-5 font-display text-3xl leading-[1.16] font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            Công nghệ hữu ích.
            <span className="block bg-gradient-to-r from-sky-500 to-blue-600 bg-clip-text text-transparent dark:from-sky-400 dark:to-blue-400">
              Trải nghiệm đơn giản.
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-[15.5px] dark:text-slate-400">
            Các công cụ tiếng Việt tinh gọn dành cho giáo viên, trường học và văn phòng — cài đặt
            nhanh, chạy offline ổn định và hoàn toàn miễn phí.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#san-pham"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-6 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 ring-1 ring-white/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              Khám phá {apps.length} phần mềm
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/huong-dan"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-5 text-xs font-medium text-slate-800 transition hover:border-slate-300 hover:bg-white dark:border-white/14 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <BookOpen className="h-3.5 w-3.5 opacity-80" />
              Xem hướng dẫn cài đặt
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Tiếng Việt 100%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Không quảng cáo
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Tải trực tiếp GitHub Releases
            </span>
          </div>
        </div>

        {/* Right: 6-App Ecosystem Box with Real Logos */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200/90 bg-white/85 p-5 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#0D1526]/80 dark:shadow-black/45">
            <div className="mb-3.5 flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Hệ sinh thái QuannSoft
              </span>
              <span className="text-[11px] font-medium text-blue-600 dark:text-sky-400">
                {apps.length} phần mềm hoạt động
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {apps.map((app, idx) => (
                <Link
                  key={app.slug}
                  href={`/apps/${app.slug}`}
                  className={`group flex items-center gap-3 rounded-2xl border p-3 transition duration-150 hover:-translate-y-0.5 ${
                    idx === 0
                      ? "border-sky-400/35 bg-sky-500/10 hover:border-sky-400/60"
                      : "border-slate-200/80 bg-slate-50/70 hover:border-sky-400/40 dark:border-white/8 dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <AppLogo slug={app.slug} name={app.name} size="sm" priority={idx < 4} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-sky-300">
                      {app.name}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {app.tagline}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
