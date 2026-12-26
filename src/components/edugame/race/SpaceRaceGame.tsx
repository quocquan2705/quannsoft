"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Flame, Rocket, Trophy, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";
import { SpaceshipSvg } from "@/components/edugame/GameSprites";

const LETTERS = ["A", "B", "C", "D"] as const;
const GOAL_METERS = 1000;

interface SpaceRaceGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function SpaceRaceGame({ room, quiz, me, sessionToken }: SpaceRaceGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [speedBonus, setSpeedBonus] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    boostMeters?: number;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  // Speed bonus decays from 100 -> 20 over 12s to reward fast accurate answers
  useEffect(() => {
    if (feedback) return;
    setSpeedBonus(100);
    const t = window.setInterval(() => {
      setSpeedBonus((prev) => Math.max(20, prev - 4));
    }, 600);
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
        clientEventId: generateId("race"),
      });

      if (res.isCorrect) {
        const streakBonus = Math.min(res.player.streak - 1, 4) * 20;
        const boost = 70 + Math.round(speedBonus * 0.6) + streakBonus; // ~82..210m
        sound.chest();
        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: boost,
          eventType: "boost",
          message: `🚀 ${me.name} tăng tốc +${boost}m${streakBonus > 0 ? " (TURBO!)" : ""}!`,
        });
        setFeedback({
          isCorrect: true,
          boostMeters: boost,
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

  const progressPct = Math.min(100, Math.round((me.score / GOAL_METERS) * 100));

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Themed 2D Chibi Space Race Banner + Personal Track */}
      <div className="overflow-hidden rounded-3xl border border-sky-500/35 bg-[#070D1D] shadow-lg">
        <img
          src="/edugame/spaceship-race.jpg"
          alt="Đua Phi Thuyền Tốc Độ"
          className="w-full h-32 sm:h-40 object-cover"
        />
        <div className="p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-sky-300 flex items-center gap-1.5">
              <Rocket className="h-4 w-4 text-sky-400" />
              Phi thuyền của bạn
            </span>
            <span className="font-mono font-extrabold text-amber-300">
              {me.score.toLocaleString("vi-VN")}m / {GOAL_METERS.toLocaleString("vi-VN")}m
            </span>
          </div>

          <div className="relative h-12 rounded-full bg-slate-900 border border-white/15 overflow-hidden flex items-center px-2">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-500/40 via-blue-500/50 to-emerald-400/60 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
            <div
              className="relative z-10 flex items-center transition-all duration-500"
              style={{ marginLeft: `calc(${Math.min(progressPct, 82)}%)` }}
            >
              <SpaceshipSvg className="w-14 h-9 drop-shadow-[0_0_10px_rgba(56,189,248,0.65)]" />
            </div>
            <Trophy className="h-5 w-5 text-amber-400 absolute right-3 z-10" />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Thưởng tốc độ hiện tại: <strong className="text-amber-300">+{Math.round(speedBonus * 0.6)}m</strong>
            </span>
            <span>Chuỗi Turbo: {me.streak}</span>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Trả lời càng nhanh, phi thuyền bay càng xa!</span>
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-sky-400 hover:bg-sky-500/10 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
                    ? `Tăng tốc thành công! Phi thuyền bay thêm +${feedback.boostMeters}m!`
                    : `Trượt động cơ! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Câu tiếp theo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
