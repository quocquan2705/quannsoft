"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Lock, Moon, Search, Sun, X } from "lucide-react";
import type { AppItem } from "@/lib/types";
import { SITE } from "@/config/site";
import { AppLogo } from "@/components/AppLogo";

export function Navbar({ apps }: { apps: AppItem[] }) {
  const router = useRouter();
  const [dark, setDark] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("quannsoft-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  };

  const filtered = apps.filter((a) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.tagline.toLowerCase().includes(q) ||
      a.platform.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-[#05070E]/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 font-display text-xs font-extrabold tracking-tight text-white shadow-sm shadow-blue-600/30 ring-1 ring-white/25">
              QS
            </span>
            <div className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                {SITE.name}
              </span>
              <span className="mt-0.5 hidden text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">
                {SITE.author}
              </span>
            </div>
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="flex shrink-0 items-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/90 text-xs font-medium text-slate-600 shadow-xs transition duration-150 hover:border-blue-300 hover:text-slate-950 sm:h-10 sm:w-auto sm:px-4 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Tìm nhanh phần mềm (Ctrl+K)"
            >
              <Search className="h-4 w-4 text-slate-500 sm:h-3.5 sm:w-3.5 dark:text-slate-400" />
              <span className="hidden sm:inline">Tìm nhanh phần mềm...</span>
              <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline-block dark:border-white/10 dark:bg-white/10 dark:text-slate-300">
                Ctrl K
              </kbd>
            </button>

            <Link
              href="/huong-dan"
              aria-label="Hướng dẫn và file mẫu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/90 text-xs font-semibold text-slate-700 shadow-xs transition duration-150 hover:border-blue-300 hover:text-blue-700 sm:h-10 sm:w-auto sm:px-3.5 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Hướng dẫn</span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-600 shadow-xs transition duration-150 hover:border-slate-300 hover:text-slate-950 sm:h-10 sm:w-10 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Đổi giao diện sáng tối"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/admin"
              aria-label="Trang quản trị"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200/90 bg-white/90 text-xs font-semibold text-slate-700 shadow-xs transition duration-150 hover:border-blue-300 hover:text-blue-700 sm:h-10 sm:w-auto sm:px-4 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/40 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quản trị</span>
            </Link>
          </nav>
        </div>
      </header>

      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tìm nhanh phần mềm"
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#0F1626]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                aria-label="Từ khóa tìm phần mềm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Gõ tên phần mềm (ClassT, Bốc Thăm, Converter, Office)..."
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                aria-label="Đóng tìm kiếm"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">
                  Không tìm thấy phần mềm phù hợp.
                </p>
              ) : (
                filtered.map((app) => (
                  <button
                    key={app.slug}
                    type="button"
                    onClick={() => {
                      setPaletteOpen(false);
                      router.push(`/apps/${app.slug}`);
                    }}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition duration-150 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <AppLogo slug={app.slug} name={app.name} size="sm" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {app.name}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            v{app.version}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                          {app.tagline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
