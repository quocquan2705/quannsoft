"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Gamepad2, GraduationCap, Moon, Sparkles, Sun, Volume2, VolumeX } from "lucide-react";
import { isSoundMuted, setSoundMuted, sound } from "@/lib/edugame/sound";

const THEME_KEY = "quannsoft-theme";

export function EduNavbar() {
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(true);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    setMuted(isSoundMuted());
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    window.localStorage.setItem(THEME_KEY, nextDark ? "dark" : "light");
    sound.click();
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundMuted(nextMuted);
    if (!nextMuted) sound.click();
  };

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1 rounded-full px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition ${
      active
        ? "bg-blue-600/12 text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 ring-1 ring-blue-600/25 dark:ring-sky-500/30"
        : "text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10"
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#05070E]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-2.5 sm:px-6 h-14 flex items-center justify-between gap-1 sm:gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <Link
            href="/"
            title="Về trang chủ QuannSoft"
            className="h-8 w-8 shrink-0 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-sky-400 hover:text-sky-500 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>

          <Link href="/edugame" className="flex items-center gap-1.5 sm:gap-2 shrink-0 group min-w-0">
            <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center text-white font-display font-extrabold text-xs sm:text-sm shadow-md shadow-blue-600/25 ring-1 ring-white/25 group-hover:scale-105 transition shrink-0">
              QS
            </div>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-xs sm:text-base tracking-tight text-slate-950 dark:text-white whitespace-nowrap">
                EduGame <span className="text-sky-600 dark:text-sky-400 hidden sm:inline">QuannSoft</span>
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hidden sm:block">
                Trò chơi học tập tương tác
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <Link href="/edugame/teacher" className={navLinkClass(pathname.startsWith("/edugame/teacher"))}>
            <GraduationCap className="h-3.5 w-3.5 shrink-0 hidden sm:inline-block" />
            <span>Giáo viên</span>
          </Link>
          <Link href="/edugame/join" className={navLinkClass(pathname.startsWith("/edugame/join"))}>
            <Gamepad2 className="h-3.5 w-3.5 shrink-0 hidden sm:inline-block" />
            <span>Vào phòng</span>
          </Link>

          <span
            title={
              isSupabaseConfigured
                ? "Đang kết nối Supabase Realtime"
                : "Chế độ Demo Local (BroadcastChannel — không cần API key)"
            }
            className="hidden md:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25 ml-1 whitespace-nowrap"
          >
            <Sparkles className="h-3 w-3" />
            {isSupabaseConfigured ? "Supabase Live" : "Demo Local"}
          </span>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            title={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            className="h-8 w-8 shrink-0 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-sky-400/60 transition cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Đổi giao diện sáng tối"
            title="Đổi giao diện sáng tối"
            className="h-8 w-8 shrink-0 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-sky-400/60 transition cursor-pointer"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
          </button>
        </nav>
      </div>
    </header>
  );
}
