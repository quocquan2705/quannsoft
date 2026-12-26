"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, PartyPopper, Sparkles, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

interface BalloonPrize {
  label: string;
  color: string;
  pts: number;
  title: string;
}

function makeBalloons(): BalloonPrize[] {
  const prizes = [
    { pts: 120, title: "Bóng Kẹo Ngọt (+120 điểm)" },
    { pts: 200, title: "Bóng Ngôi Sao (+200 điểm)" },
    { pts: 320, title: "Bóng Lễ Hội Đặc Biệt (+320 điểm)" },
  ];
  for (let i = prizes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [prizes[i], prizes[j]] = [prizes[j], prizes[i]];
  }
  return [
    { label: "Bóng Hồng", color: "from-pink-400 to-rose-500", ...prizes[0] },
    { label: "Bóng Vàng", color: "from-amber-300 to-yellow-500", ...prizes[1] },
    { label: "Bóng Xanh", color: "from-sky-400 to-blue-500", ...prizes[2] },
  ];
}

interface BalloonPopGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function BalloonPopGame({ room, quiz, me, sessionToken }: BalloonPopGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [phase, setPhase] = useState<"question" | "wrong" | "pop" | "reward">("question");
  const [balloons, setBalloons] = useState<BalloonPrize[]>(makeBalloons);
  const [won, setWon] = useState<BalloonPrize | null>(null);
  const [wrongInfo, setWrongInfo] = useState<{ correctIndex: number; explanation?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  const handleAnswer = async (selectedIndex: number) => {
    if (submitting || phase !== "question" || !currentQuestion) return;
    setSubmitting(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("pop"),
      });

      if (res.isCorrect) {
        sound.correct();
        setBalloons(makeBalloons());
        setPhase("pop");
      } else {
        sound.wrong();
        setWrongInfo({ correctIndex: res.correctIndex, explanation: res.explanation });
        setPhase("wrong");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePop = async (idx: number) => {
    if (submitting) return;
    const picked = balloons[idx];
    setSubmitting(true);
    try {
      sound.chest();
      setWon(picked);
      await backend.awardPoints({
        code: room.code,
        playerId: me.id,
        sessionToken,
        delta: picked.pts,
        eventType: "gold",
        message: `🎉 ${me.name} đập vỡ ${picked.label} nhận +${picked.pts} điểm!`,
      });
      setPhase("reward");
    } finally {
      setSubmitting(false);
    }
  };

  const nextQuestion = () => {
    sound.click();
    setWon(null);
    setWrongInfo(null);
    setQIdx((i) => i + 1);
    setPhase("question");
  };

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Carnival Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-pink-300/45 bg-rose-950 shadow-lg">
        <img
          src="/edugame/game15-balloonpop.jpg"
          alt="Bắt Bóng Lễ Hội"
          className="w-full h-32 sm:h-40 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/25 to-transparent flex items-center px-5 text-white">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-pink-400/25 px-2.5 py-0.5 text-[11px] font-bold text-pink-200">
              <PartyPopper className="h-3.5 w-3.5" /> Bắt Bóng Lễ Hội Sân Trường
            </span>
            <p className="text-xs sm:text-sm font-semibold">
              Trả lời đúng → chọn đập 1 trong 3 quả bóng sắc màu nhận quà điểm!
            </p>
          </div>
        </div>
      </div>

      {phase === "question" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-bold text-pink-600 dark:text-pink-400">
              CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
            </span>
            <span>Điểm lễ hội: {me.score} · Chuỗi {me.streak} 🔥</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
            {currentQuestion.prompt}
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => handleAnswer(idx)}
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-pink-400 hover:bg-pink-500/10 transition cursor-pointer"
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
        </div>
      )}

      {phase === "wrong" && wrongInfo && (
        <div className="rounded-3xl border border-rose-500/35 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-4 shadow-lg animate-shake">
          <div className="flex items-start gap-3">
            <XCircle className="h-6 w-6 text-rose-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-rose-600 dark:text-rose-400">Chưa trúng bóng rồi!</div>
              <p className="text-sm font-semibold">
                Đáp án đúng:{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {LETTERS[wrongInfo.correctIndex]}. {currentQuestion.options[wrongInfo.correctIndex]}
                </span>
              </p>
              {wrongInfo.explanation && (
                <p className="text-xs text-slate-600 dark:text-slate-300">{wrongInfo.explanation}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-pink-400 to-rose-500 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            Câu tiếp theo <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {phase === "pop" && (
        <div className="rounded-3xl border border-pink-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 text-center space-y-5 shadow-xl animate-pop">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-4 w-4" /> Trả lời đúng! Chọn đập 1 quả bóng lễ hội!
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-1">
            {balloons.map((b, idx) => (
              <button
                key={b.label}
                type="button"
                disabled={submitting}
                onClick={() => handlePop(idx)}
                className="group flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-slate-100/70 dark:hover:bg-white/5 transition cursor-pointer"
              >
                <div
                  className={`h-24 w-20 rounded-full bg-gradient-to-b ${b.color} shadow-lg ring-4 ring-white/30 flex items-center justify-center animate-float group-hover:scale-110 transition`}
                >
                  <span className="font-display text-2xl font-black text-white drop-shadow">?</span>
                </div>
                <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  {b.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "reward" && won && (
        <div className="rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 text-center space-y-4 shadow-xl animate-pop">
          <PartyPopper className="h-14 w-14 mx-auto text-pink-500" />
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold">{won.title}</h2>
            <p className="text-xs text-slate-500">Tổng điểm hiện tại: {me.score} điểm</p>
          </div>
          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
          >
            Chơi tiếp câu sau <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
