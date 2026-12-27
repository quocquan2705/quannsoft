import Link from "next/link";
import { SITE } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200/70 bg-white/60 py-5 text-xs text-slate-500 backdrop-blur-md dark:border-white/10 dark:bg-[#05070E]/80 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
        <span>
          © {new Date().getFullYear()}{" "}
          <strong className="text-slate-800 dark:text-slate-200">{SITE.name}</strong> —{" "}
          {SITE.author}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link href="/huong-dan" className="hover:text-blue-600 dark:hover:text-sky-400">
            Hướng dẫn & File mẫu
          </Link>
          <span>Zalo: {SITE.zaloContact}</span>
          <Link href="/admin" className="hover:text-blue-600 dark:hover:text-sky-400">
            Quản trị
          </Link>
        </div>
      </div>
    </footer>
  );
}
