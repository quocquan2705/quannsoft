"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Layers, Sparkles, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;
const FLOOR_COLORS = [
  "bg-sky-400 text-slate-950",
  "bg-emerald-400 text-slate-950",
  "bg-pink-400 text-slate-950",
  "bg-violet-400 text-slate-950",
  "bg-orange-400 text-slate-950",
];

interface StackerGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function StackerGame({ room, quiz, me, sessionToken }: StackerGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [floors, setFloors] = useState<Array<{ id: number; golden: boolean; colorIdx: number }>>([]);
  const [wobble, setWobble] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    addedFloors?: number;
    golden?: boolean;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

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
        clientEventId: generateId("stk"),
      });

      if (res.isCorrect) {
        const isGolden = res.player.streak >= 3;
        const delta = isGolden ? 2 : 1;
        sound.chest();
        setFloors((prev) => [
          { id: prev.length + 1, golden: isGolden, colorIdx: prev.length % FLOOR_COLORS.length },
          ...prev,
        ]);
        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta,
          eventType: isGolden ? "double" : "gold",
          message: isGolden
            ? `✨ ${me.name} đặt TẦNG VÀNG x2 (+2 tầng tháp)!`
            : `🧱 ${me.name} xếp thêm 1 tầng tháp vững chắc!`,
        });
        setFeedback({
          isCorrect: true,
          addedFloors: delta,
          golden: isGolden,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
        });
      } else {
        sound.wrong();
        setWobble(true);
        setTimeout(() => setWobble(false), 450);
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

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Builder Student Banner + Growing Visual Tower */}
      <div className="overflow-hidden rounded-3xl border border-sky-400/35 bg-white/95 dark:bg-[#0B1120]/95 shadow-lg">
        <div className="grid grid-cols-1 sm:grid-cols-12">
          <div className="sm:col-span-7 relative">
            <img
              src="/edugame/game11-stacker.jpg"
              alt="Xây Tháp Khối Gỗ"
              className="w-full h-36 sm:h-44 object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4 text-white">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  <Layers className="h-3.5 w-3.5" /> Xây Tháp Khối Gỗ
                </span>
                <div className="font-display text-base font-extrabold mt-0.5">
                  Chiều cao: {me.score} tầng · Chuỗi {me.streak} 🔥
                </div>
              </div>
            </div>
          </div>

          {/* Live Stacked Blocks Preview */}
          <div
            className={`sm:col-span-5 p-4 flex flex-col justify-end items-center gap-1 bg-sky-50/70 dark:bg-slate-900/80 min-h-[120px] ${
              wobble ? "animate-shake" : ""
            }`}
          >
            {floors.length === 0 ? (
              <span className="text-xs text-slate-400 my-auto text-center">
                Trả lời đúng để đặt tầng tháp đầu tiên!
              </span>
            ) : (
              floors.slice(0, 6).map((f) => (
                <div
                  key={f.id}
                  className={`w-4/5 rounded-xl py-1 px-3 text-center font-mono text-[11px] font-extrabold shadow-sm animate-pop flex items-center justify-center gap-1 ${
                    f.golden
                      ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300 text-slate-950 ring-2 ring-amber-200"
                      : FLOOR_COLORS[f.colorIdx]
                  }`}
                >
                  {f.golden && <Sparkles className="h-3 w-3" />}
                  Tầng {f.id} {f.golden ? "(Vàng x2)" : ""}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Đúng 3 câu liên tiếp mở khóa Tầng Vàng x2!</span>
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
                    ? feedback.golden
                      ? "Tầng Vàng rực rỡ! +2 tầng tháp!"
                      : "Xếp tháp chuẩn xác! +1 tầng mới!"
                    : `Tháp hơi rung lắc! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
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
              Xây tầng tiếp theo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
