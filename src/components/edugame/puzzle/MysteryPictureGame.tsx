"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, Puzzle, Sparkles, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;
const GOLDEN_TILES = new Set([1, 4, 7]);

interface MysteryPictureGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function MysteryPictureGame({ room, quiz, me, sessionToken }: MysteryPictureGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [canPickTile, setCanPickTile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    note?: string;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];
  const allRevealed = revealed.length >= 9;

  const handleAnswer = async (selectedIndex: number) => {
    if (submitting || feedback || canPickTile || !currentQuestion) return;
    setSubmitting(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("puz"),
      });

      if (res.isCorrect) {
        sound.correct();
        if (allRevealed) {
          await backend.awardPoints({
            code: room.code,
            playerId: me.id,
            sessionToken,
            delta: 120,
            eventType: "gold",
            message: `🧩 ${me.name} trả lời đúng tiếp tục cộng +120 điểm!`,
          });
          setFeedback({
            isCorrect: true,
            note: "Chính xác! Tranh đã mở trọn vẹn (+120 điểm)!",
            correctIndex: res.correctIndex,
            explanation: res.explanation,
          });
        } else {
          setCanPickTile(true);
        }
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

  const handlePickTile = async (tileIdx: number) => {
    if (!canPickTile || revealed.includes(tileIdx)) return;
    const isGold = GOLDEN_TILES.has(tileIdx);
    const nextRevealed = [...revealed, tileIdx];
    const completedNow = nextRevealed.length === 9;
    const pts = completedNow ? 300 : isGold ? 220 : 120;

    setRevealed(nextRevealed);
    setCanPickTile(false);
    if (completedNow) sound.victory();
    else sound.chest();

    await backend.awardPoints({
      code: room.code,
      playerId: me.id,
      sessionToken,
      delta: pts,
      eventType: isGold || completedNow ? "double" : "gold",
      message: completedNow
        ? `🎉 ${me.name} đã mở trọn vẹn Bức Tranh Bí Ẩn (+${pts} điểm)!`
        : `🧩 ${me.name} lật mảnh ghép #${tileIdx + 1} (+${pts} điểm)!`,
    });

    setFeedback({
      isCorrect: true,
      note: completedNow
        ? `Hoàn hảo! Bạn đã mở hết 9/9 mảnh ghép bức tranh sân trường (+${pts} điểm)!`
        : isGold
          ? `Mảnh ghép Vàng #${tileIdx + 1}! Nhận +${pts} điểm!`
          : `Đã lật mở mảnh ghép #${tileIdx + 1} (+${pts} điểm)!`,
      correctIndex: currentQuestion.correctIndex,
      explanation: currentQuestion.explanation,
    });
  };

  const nextQuestion = () => {
    sound.click();
    setFeedback(null);
    setQIdx((i) => i + 1);
  };

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* 3x3 Mystery Picture Board */}
      <div className="rounded-3xl border border-pink-400/35 bg-white/95 dark:bg-[#0B1120]/95 p-4 space-y-3 shadow-lg">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-pink-600 dark:text-pink-300">
            <Puzzle className="h-4 w-4" /> Mở Tranh Bí Ẩn ({revealed.length}/9 mảnh)
          </span>
          {canPickTile ? (
            <span className="rounded-full bg-amber-400 text-slate-950 px-3 py-0.5 animate-pulse">
              Chạm vào 1 mảnh khóa để lật mở!
            </span>
          ) : (
            <span className="font-mono text-sky-600 dark:text-sky-400">{me.score} điểm</span>
          )}
        </div>

        <div className="relative overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-white/15 aspect-[16/9] max-h-[260px] mx-auto w-full">
          <img
            src="/edugame/game13-puzzle.jpg"
            alt="Bức tranh sân trường bí ẩn"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }).map((_, idx) => {
              const isOpen = revealed.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!canPickTile || isOpen}
                  onClick={() => void handlePickTile(idx)}
                  className={`border border-white/25 flex flex-col items-center justify-center gap-1 transition-all duration-300 ${
                    isOpen
                      ? "opacity-0 pointer-events-none scale-90"
                      : canPickTile
                        ? "bg-gradient-to-br from-sky-500/95 to-indigo-600/95 hover:from-amber-400 hover:to-pink-500 text-white cursor-pointer"
                        : "bg-slate-900/90 text-slate-300 cursor-default"
                  }`}
                >
                  {canPickTile ? (
                    <Sparkles className="h-5 w-5 text-amber-200" />
                  ) : (
                    <Lock className="h-4 w-4 opacity-70" />
                  )}
                  <span className="font-mono text-sm font-black">#{idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono font-bold text-pink-600 dark:text-pink-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Trả lời đúng để mở thêm mảnh tranh!</span>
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
                disabled={submitting || canPickTile}
                onClick={() => handleAnswer(idx)}
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-pink-400 hover:bg-pink-500/10 transition cursor-pointer disabled:opacity-50"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-pink-500/15 text-pink-700 dark:text-pink-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
                    ? feedback.note
                    : `Chưa mở được mảnh tranh! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-pink-400 to-rose-500 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Câu hỏi tiếp theo <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
