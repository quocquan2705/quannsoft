"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  Castle,
  FileSpreadsheet,
  Gamepad2,
  GraduationCap,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";
import { SAMPLE_QUIZZES } from "@/lib/edugame/sample-quizzes";
import { sound } from "@/lib/edugame/sound";

export default function HomePage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");

  const handleQuickJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCode.trim().toUpperCase();
    sound.click();
    if (cleaned) {
      router.push(`/edugame/join?code=${encodeURIComponent(cleaned)}`);
    } else {
      router.push("/edugame/join");
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-6 sm:p-10 shadow-xl shadow-slate-900/5 dark:shadow-black/50">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-blue-700 dark:text-sky-300 ring-1 ring-blue-600/15 dark:ring-sky-400/25">
              <Sparkles className="h-3.5 w-3.5" />
              Hệ sinh thái QuannSoft · Chạy ngay trên trình duyệt
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight">
              Biến tiết học trắc nghiệm thành{" "}
              <span className="bg-gradient-to-r from-sky-400 to-blue-600 bg-clip-text text-transparent">
                đấu trường tương tác
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Nạp 1 bộ câu hỏi từ Excel hoặc soạn nhanh, tổ chức thi đấu trực tiếp cả lớp 40–50 học
              sinh bằng mã QR hoặc giao bài về nhà tự động thống kê điểm.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/edugame/teacher"
                onClick={() => sound.click()}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/30 ring-1 ring-white/25 hover:brightness-110 transition"
              >
                <GraduationCap className="h-4 w-4" />
                Khu vực Giáo viên
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/edugame/teacher/editor"
                onClick={() => sound.click()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-white/5 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-sky-400/60 transition"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                Soạn / Import Excel
              </Link>
            </div>
          </div>

          {/* Quick Join Card for Students */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/15 bg-slate-50/90 dark:bg-slate-900/80 p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center ring-1 ring-emerald-500/25">
                  <Gamepad2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base text-slate-950 dark:text-white">
                    Học sinh vào phòng chơi
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nhập mã 6 ký tự trên máy chiếu (không cần tài khoản)
                  </p>
                </div>
              </div>

              <form onSubmit={handleQuickJoin} className="space-y-3">
                <input
                  type="text"
                  maxLength={6}
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="VD: QS8K2M"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#05070E] px-4 py-3.5 text-center font-mono text-xl font-bold tracking-[0.25em] text-slate-950 dark:text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer"
                >
                  Vào sảnh chờ ngay
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 2 Game Modes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            2 chế độ trò chơi — Dùng chung 1 bộ câu hỏi
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-6 space-y-3 hover:-translate-y-0.5 hover:border-sky-400/50 transition">
            <div className="flex items-center justify-between">
              <div className="h-11 w-11 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center ring-1 ring-amber-500/25">
                <Trophy className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-700 dark:text-sky-300">
                <Radio className="h-3 w-3" /> Multiplayer Realtime & Cá nhân
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              1. Đào Kho Báu (Mở Rương Lật Kèo)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Trả lời đúng 1 câu → chọn 1 trong 3 rương: cộng điểm vàng, nhân đôi điểm, hoặc lấy/tráo
              điểm của bạn khác trong phòng. Bảng xếp hạng và thông báo &ldquo;lật kèo&rdquo; nhảy trực tiếp
              trên máy chiếu!
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-6 space-y-3 hover:-translate-y-0.5 hover:border-emerald-400/50 transition">
            <div className="flex items-center justify-between">
              <div className="h-11 w-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center ring-1 ring-emerald-500/25">
                <Castle className="h-5 w-5" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> Tối ưu Giao bài về nhà
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              2. Thủ Thành Tri Thức (Tower Defense)
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Trả lời đúng để nhận vàng xây và nâng cấp 3 loại tháp chặn 5 đợt quái vật. Trả lời sai
              có giải thích chi tiết ngay lập tức để học sinh hiểu bài và tự động nộp điểm về giáo
              viên.
            </p>
          </div>
        </div>
      </section>

      {/* 2 Sample Quiz Sets */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-950 dark:text-white">
              Bộ câu hỏi mẫu — Dùng thử ngay 1 bấm
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Có sẵn 2 bộ đề chuẩn (10 câu có giải thích) để trải nghiệm ngay mà không cần soạn trước.
            </p>
          </div>
          <Link
            href="/edugame/teacher"
            className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline"
          >
            Xem toàn bộ kho đề →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {SAMPLE_QUIZZES.map((quiz) => (
            <div
              key={quiz.id}
              className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-[#0B1120]/90 p-5 sm:p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-blue-50 dark:bg-sky-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-sky-300 ring-1 ring-blue-600/15">
                    {quiz.subject}
                  </span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {quiz.questions.length} câu hỏi
                  </span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white">
                  {quiz.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {quiz.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
                <Link
                  href={`/edugame/teacher?demoQuiz=${quiz.id}`}
                  onClick={() => sound.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-600/25 hover:brightness-110 transition"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  Mở phòng / Chơi thử
                </Link>
                <Link
                  href={`/edugame/teacher/editor?id=${quiz.id}`}
                  onClick={() => sound.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-sky-400/60 transition"
                >
                  Xem & Chỉnh sửa
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
