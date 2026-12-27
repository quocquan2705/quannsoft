import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { SITE } from "@/config/site";

export default function NotFound() {
  return (
    <div className="studio-backdrop flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-8 shadow-xl dark:border-white/10 dark:bg-[#0E1525]/95">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-500 font-display text-sm font-extrabold text-white shadow-md shadow-blue-600/30">
          QS
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-sky-400">
          Lỗi 404
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Không tìm thấy trang này
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Đường dẫn có thể đã thay đổi hoặc phần mềm bạn tìm chưa được công bố trên {SITE.name}.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
          <Link
            href="/huong-dan"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Hướng dẫn
          </Link>
        </div>
      </div>
    </div>
  );
}
