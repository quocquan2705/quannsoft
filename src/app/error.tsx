"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="studio-backdrop flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-8 shadow-xl dark:border-white/10 dark:bg-[#0E1525]/95">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-500 font-display text-sm font-extrabold text-white shadow-md">
          QS
        </div>
        <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
          Sự cố tạm thời
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Đã có lỗi xảy ra
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Trang gặp gián đoạn khi tải dữ liệu. Bạn hãy bấm Thử lại hoặc quay về trang chủ QuannSoft.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}
