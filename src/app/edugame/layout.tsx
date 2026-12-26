import type { Metadata } from "next";
import { Suspense } from "react";
import { EduNavbar } from "@/components/edugame/EduNavbar";

export const metadata: Metadata = {
  title: "QuannSoft EduGame — Trò chơi học tập tương tác",
  description:
    "Trò chơi học tập tương tác Multiplayer Realtime tại lớp (Đào Kho Báu) và Giao bài về nhà (Thủ Thành Tri Thức) thuộc hệ sinh thái QuannSoft.",
};

export default function EduGameLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="studio-backdrop min-h-screen flex flex-col">
      <Suspense fallback={<div className="h-14 border-b border-slate-200/80 dark:border-white/10" />}>
        <EduNavbar />
      </Suspense>
      <main className="flex-1 w-full">{children}</main>
      <footer className="border-t border-slate-200/80 dark:border-white/10 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 QuannSoft EduGame — Hệ sinh thái QuannSoft · QuoccQuann</span>
          <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
            v1.0 · Web App Trò chơi Học tập
          </span>
        </div>
      </footer>
    </div>
  );
}
