"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Percent,
  RefreshCw,
  Trophy,
  Users,
} from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { exportReportXlsx } from "@/lib/edugame/excel";
import { sound } from "@/lib/edugame/sound";
import { AnswerLog, Quiz, Room, RoomPlayer } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

function ReportInner() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? "").toUpperCase();

  const [room, setRoom] = useState<Room | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [logs, setLogs] = useState<AnswerLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [exported, setExported] = useState(false);

  const loadSnapshot = useCallback(async () => {
    const snap = await backend.getRoomSnapshot(code);
    if (snap) {
      setRoom(snap.room);
      setQuiz(snap.quiz);
      setPlayers(snap.players);
      setLogs(snap.logs);
    }
    setLoading(false);
  }, [code]);

  useEffect(() => {
    void loadSnapshot();
    const unsub = backend.subscribeRoom(code, {
      onRoom: (r) => setRoom(r),
      onPlayers: () => {
        void loadSnapshot();
      },
    });
    return unsub;
  }, [code, loadSnapshot]);

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isKicked)
        .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount),
    [players]
  );

  const summary = useMemo(() => {
    const totalPlayers = activePlayers.length;
    const avgScore =
      totalPlayers > 0
        ? Math.round(activePlayers.reduce((sum, p) => sum + p.score, 0) / totalPlayers)
        : 0;
    const totalCorrect = activePlayers.reduce((sum, p) => sum + p.correctCount, 0);
    const totalWrong = activePlayers.reduce((sum, p) => sum + p.wrongCount, 0);
    const totalAttempts = totalCorrect + totalWrong;
    const accuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
    return { totalPlayers, avgScore, totalCorrect, totalWrong, totalAttempts, accuracyPct };
  }, [activePlayers]);

  const questionStats = useMemo(() => {
    const map = new Map<string, { correct: number; wrong: number }>();
    for (const log of logs) {
      const cur = map.get(log.questionId) ?? { correct: 0, wrong: 0 };
      if (log.isCorrect) cur.correct += 1;
      else cur.wrong += 1;
      map.set(log.questionId, cur);
    }
    return (quiz?.questions ?? [])
      .map((q, index) => {
        const stat = map.get(q.id) ?? { correct: 0, wrong: 0 };
        const total = stat.correct + stat.wrong;
        const wrongRate = total > 0 ? Math.round((stat.wrong / total) * 100) : 0;
        return {
          index: index + 1,
          question: q,
          correct: stat.correct,
          wrong: stat.wrong,
          total,
          wrongRate,
        };
      })
      .sort((a, b) => b.wrong - a.wrong || b.wrongRate - a.wrongRate);
  }, [quiz, logs]);

  const handleExportExcel = () => {
    if (!room) return;
    sound.correct();
    exportReportXlsx(room, quiz, players, logs);
    setExported(true);
    setTimeout(() => setExported(false), 2500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
        Đang tổng hợp báo cáo phòng {code}...
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-xl font-bold">Không tìm thấy báo cáo cho phòng {code}</h1>
        <Link
          href="/edugame/teacher"
          className="inline-flex rounded-full bg-sky-500 px-5 py-2.5 text-xs font-bold text-white"
        >
          Về Khu vực Giáo viên
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/edugame/teacher"
            className="h-9 w-9 shrink-0 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center hover:border-sky-400 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-extrabold tracking-widest rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2.5 py-0.5">
                MÃ {room.code}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {room.mode === "treasure" ? "Đào Kho Báu" : "Thủ Thành Tri Thức"} ·{" "}
                {room.sessionType === "live" ? "Trực tiếp tại lớp" : "Bài tập về nhà"}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white truncate mt-0.5">
              Báo cáo kết quả: {room.quizTitle}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.click();
              void loadSnapshot();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exported ? "Đã xuất file Excel!" : "Xuất báo cáo Excel (.xlsx)"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-4 space-y-1">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Users className="h-4 w-4 text-sky-500" />
            Học sinh tham gia
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-slate-950 dark:text-white">
            {summary.totalPlayers}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-4 space-y-1">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500" />
            Điểm trung bình
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-sky-600 dark:text-sky-400">
            {summary.avgScore.toLocaleString("vi-VN")}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-4 space-y-1">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Percent className="h-4 w-4 text-emerald-500" />
            Tỉ lệ trả lời đúng
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {summary.accuracyPct}%
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-4 space-y-1">
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" />
            Tổng lượt trả lời
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-black text-slate-950 dark:text-white">
            {summary.totalAttempts}
            <span className="text-xs font-sans font-semibold text-slate-500 ml-1.5">
              ({summary.totalCorrect} đúng / {summary.totalWrong} sai)
            </span>
          </div>
        </div>
      </div>

      {/* Student Scores Table */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-sm">
        <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white">
          Bảng điểm chi tiết từng học sinh
        </h2>

        {activePlayers.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            Chưa có học sinh nào hoàn thành hoặc tham gia phòng này.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-2">Hạng</th>
                  <th className="py-2.5 px-2">Họ và tên</th>
                  <th className="py-2.5 px-2">Lớp</th>
                  <th className="py-2.5 px-2 text-right">Điểm số</th>
                  <th className="py-2.5 px-2 text-center">Đúng / Sai</th>
                  <th className="py-2.5 px-2 text-right">Chính xác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 text-sm">
                {activePlayers.map((p, idx) => {
                  const total = p.correctCount + p.wrongCount;
                  const acc = total > 0 ? Math.round((p.correctCount / total) * 100) : 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                      <td className="py-3 px-2 font-mono font-extrabold text-slate-600 dark:text-slate-300">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-2 font-bold text-slate-950 dark:text-white">
                        {p.name}
                      </td>
                      <td className="py-3 px-2 text-slate-600 dark:text-slate-300">
                        {p.className || "—"}
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-black text-sky-600 dark:text-sky-400">
                        {p.score.toLocaleString("vi-VN")}
                      </td>
                      <td className="py-3 px-2 text-center font-mono text-xs">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {p.correctCount}
                        </span>{" "}
                        /{" "}
                        <span className="text-rose-600 dark:text-rose-400 font-bold">
                          {p.wrongCount}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-xs font-bold">
                        {acc}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Top Most Missed Questions */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-rose-500" />
            Top câu hỏi sai nhiều nhất (Ưu tiên chữa bài)
          </h2>
        </div>

        {questionStats.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">Chưa có dữ liệu câu hỏi.</p>
        ) : (
          <div className="space-y-3">
            {questionStats.map((item) => (
              <div
                key={item.question.id}
                className={`rounded-2xl border p-4 space-y-2 ${
                  item.wrong > 0
                    ? "border-rose-500/30 bg-rose-500/[0.06]"
                    : "border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-slate-950 dark:text-white">
                    <span className="font-mono text-xs text-sky-600 dark:text-sky-400 mr-2">
                      Câu {item.index}:
                    </span>
                    {item.question.prompt}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs font-mono font-bold">
                    <span className="rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 px-2.5 py-0.5">
                      Sai: {item.wrong} ({item.wrongRate}%)
                    </span>
                    <span className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5">
                      Đúng: {item.correct}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300">
                  <strong className="text-emerald-600 dark:text-emerald-400">Đáp án đúng:</strong>{" "}
                  {LETTERS[item.question.correctIndex]}.{" "}
                  {item.question.options[item.question.correctIndex]}
                  {item.question.explanation && (
                    <span className="text-slate-500 dark:text-slate-400">
                      {" "}
                      — {item.question.explanation}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Đang tải báo cáo...
        </div>
      }
    >
      <ReportInner />
    </Suspense>
  );
}
