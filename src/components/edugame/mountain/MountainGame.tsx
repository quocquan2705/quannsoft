"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Flag, Mountain, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;
const SUMMIT_METERS = 1000;
const CAMPS = [200, 400, 600, 800, 1000];

interface MountainGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function MountainGame({ room, quiz, me, sessionToken }: MountainGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [speedBonus, setSpeedBonus] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    climbMeters?: number;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  useEffect(() => {
    if (feedback) return;
    setSpeedBonus(60);
    const t = window.setInterval(() => setSpeedBonus((p) => Math.max(15, p - 3)), 700);
    return () => window.clearInterval(t);
  }, [qIdx, feedback]);

  const handleSelect = async (selectedIndex: number) => {
    if (submitting || feedback || !currentQuestion) return;
    setSubmitting(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("mnt"),
      });

      if (res.isCorrect) {
        const streakBonus = Math.min(res.player.streak - 1, 4) * 20;
        const climb = 80 + speedBonus + streakBonus;
        sound.chest();
        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: climb,
          eventType: "boost",
          message: `🏔️ ${me.name} leo thêm +${climb}m lên sườn núi!`,
        });
        setFeedback({
          isCorrect: true,
          climbMeters: climb,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
        });
      } else {
        sound.wrong();
        setFeedback({
          isCorrect: false,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const nextQuestion = () => {
    sound.click();
    setFeedback(null);
    setQIdx((i) => i + 1);
  };

  const pct = Math.min(100, Math.round((me.score / SUMMIT_METERS) * 100));
  const currentCamp = CAMPS.filter((c) => me.score >= c).length;

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Mountain Summit Banner + 5-Camp Altitude Progress */}
      <div className="overflow-hidden rounded-3xl border border-emerald-400/40 bg-white/95 dark:bg-[#0B1120]/95 shadow-lg">
        <div className="relative">
          <img
            src="/edugame/game08-mountain.jpg"
            alt="Leo Núi Đỉnh Tri Thức"
            className="w-full h-36 sm:h-44 object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex items-end justify-between p-4 sm:p-5 text-white">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                <Mountain className="h-3.5 w-3.5" /> Trạm {currentCamp} / 5
              </span>
              <div className="font-display text-base sm:text-lg font-extrabold mt-0.5">
                Độ cao hiện tại: {me.score.toLocaleString("vi-VN")}m / 1.000m
              </div>
            </div>
            <div className="text-right font-mono text-xs text-amber-300 font-bold">
              Thưởng nhanh: +{speedBonus}m
            </div>
          </div>
        </div>

        <div className="p-4 space-y-2.5">
          <div className="relative h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-amber-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="grid grid-cols-5 gap-1 text-center text-[10px] font-mono font-bold">
            {CAMPS.map((c, idx) => {
              const reached = me.score >= c;
              return (
                <div
                  key={c}
                  className={`rounded-lg py-1 flex items-center justify-center gap-0.5 ${
                    reached
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                      : "bg-slate-100 dark:bg-white/5 text-slate-400"
                  }`}
                >
                  {idx === 4 && <Flag className="h-3 w-3 text-amber-500" />}
                  {c}m
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Chuỗi leo dốc: {me.streak} 🔥</span>
        </div>

        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
          {currentQuestion.prompt}
        </h2>

        {!feedback ? (
          <div className="grid grid-cols-1 gap-3">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => handleSelect(idx)}
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-emerald-400 hover:bg-emerald-500/10 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-sm font-extrabold flex items-center justify-center">
                  {LETTERS[idx]}
                </span>
                <span className="text-sm sm:text-base font-medium text-slate-900 dark:text-slate-100">
                  {opt}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div
            className={`rounded-2xl p-4 space-y-3 border animate-pop ${
              feedback.isCorrect
                ? "border-emerald-500/35 bg-emerald-500/10"
                : "border-rose-500/35 bg-rose-500/10"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <div className="font-bold">
                  {feedback.isCorrect
                    ? `Tuyệt vời! Bạn vừa leo cao thêm +${feedback.climbMeters}m!`
                    : `Trượt chân nhẹ! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
            >
              Tiếp tục leo đỉnh
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
