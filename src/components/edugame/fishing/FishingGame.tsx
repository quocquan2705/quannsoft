"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Fish, Waves, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";
import { FishCatchSvg } from "@/components/edugame/GameSprites";

const LETTERS = ["A", "B", "C", "D"] as const;

interface CatchItem {
  id: string;
  emoji: string;
  name: string;
  weightKg: number;
  rarity: "common" | "rare" | "epic" | "funny";
}

const CATCH_TABLE: CatchItem[] = [
  { id: "boot", emoji: "👟", name: "Chiếc Giày Cũ", weightKg: 5, rarity: "funny" },
  { id: "sardine", emoji: "🐟", name: "Cá Mòi Xanh", weightKg: 15, rarity: "common" },
  { id: "salmon", emoji: "🐠", name: "Cá Hồi Nhiệt Đới", weightKg: 35, rarity: "common" },
  { id: "puffer", emoji: "🐡", name: "Cá Nóc Vàng", weightKg: 55, rarity: "rare" },
  { id: "shark", emoji: "🦈", name: "Cá Mập Trắng", weightKg: 120, rarity: "epic" },
  { id: "chest", emoji: "🏴‍☠️", name: "Rương Chìm Đại Dương", weightKg: 180, rarity: "epic" },
];

function rollCatch(): CatchItem {
  const r = Math.random();
  if (r < 0.1) return CATCH_TABLE[0]; // 10% funny boot
  if (r < 0.35) return CATCH_TABLE[1]; // 25%
  if (r < 0.62) return CATCH_TABLE[2]; // 27%
  if (r < 0.82) return CATCH_TABLE[3]; // 20%
  if (r < 0.94) return CATCH_TABLE[4]; // 12% shark
  return CATCH_TABLE[5]; // 6% sunken chest
}

interface FishingGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

type Phase = "question" | "wrong" | "cast" | "caught";

export function FishingGame({ room, quiz, me, sessionToken }: FishingGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("question");
  const [submitting, setSubmitting] = useState(false);

  const [wrongInfo, setWrongInfo] = useState<{
    correctIndex: number;
    explanation?: string;
  } | null>(null);
  const [lastCatch, setLastCatch] = useState<CatchItem | null>(null);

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
        clientEventId: generateId("fish"),
      });

      if (res.isCorrect) {
        sound.correct();
        setPhase("cast");
      } else {
        sound.wrong();
        setWrongInfo({
          correctIndex: res.correctIndex,
          explanation: res.explanation,
        });
        setPhase("wrong");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCastSpot = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const item = rollCatch();
      if (item.rarity === "epic") sound.victory();
      else if (item.rarity === "funny") sound.wrong();
      else sound.chest();

      await backend.awardPoints({
        code: room.code,
        playerId: me.id,
        sessionToken,
        delta: item.weightKg,
        eventType: "catch",
        message: `${item.emoji} ${me.name} vừa câu được ${item.name} nặng ${item.weightKg} kg!`,
      });
      setLastCatch(item);
      setPhase("caught");
    } finally {
      setSubmitting(false);
    }
  };

  const nextQuestion = () => {
    sound.click();
    setWrongInfo(null);
    setLastCatch(null);
    setQIdx((i) => i + 1);
    setPhase("question");
  };

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Themed 2D Chibi Fishing Boat Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-cyan-400/35 bg-[#06182C] shadow-lg">
        <img
          src="/edugame/fishing-boat.jpg"
          alt="Câu Cá Kho Báu Chibi"
          className="w-full h-36 sm:h-44 object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#041122]/90 via-[#041122]/35 to-transparent flex items-center px-5 sm:px-6">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 px-2.5 py-0.5 text-[11px] font-bold text-cyan-200 ring-1 ring-cyan-400/40">
              Câu Cá Kho Báu · Đại Dương Xanh
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white/95">
              Trả lời đúng để thả cần săn Cá Mập Trắng & Rương Chìm 180 kg!
            </p>
          </div>
        </div>
      </div>

      {phase === "question" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg animate-pop">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
              CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-sky-600 dark:text-sky-300">
              <Fish className="h-3.5 w-3.5" /> Tổng đã câu: {me.score} kg
            </span>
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-cyan-400 hover:bg-cyan-500/10 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
              <h2 className="font-display text-lg font-extrabold text-rose-600 dark:text-rose-400">
                Cá chạy mất rồi!
              </h2>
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
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            Câu hỏi tiếp theo
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {phase === "cast" && (
        <div className="rounded-3xl border border-cyan-400/40 bg-gradient-to-b from-cyan-950/90 to-slate-950 p-6 text-center space-y-5 shadow-xl text-white animate-pop">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Trả lời đúng! Chọn vị trí thả cần câu!
          </div>
          <h2 className="font-display text-2xl font-extrabold">Chọn 1 vùng sóng trên mặt biển</h2>

          <div className="grid grid-cols-3 gap-3">
            {["Vùng Nông", "Vùng San Hô", "Vực Sâu"].map((label, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={handleCastSpot}
                className="rounded-2xl border-2 border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-400/25 hover:border-cyan-300 hover:-translate-y-1 p-4 sm:p-5 flex flex-col items-center gap-2 transition cursor-pointer"
              >
                <Waves className="h-8 w-8 text-cyan-300" />
                <span className="text-xs sm:text-sm font-extrabold text-cyan-100">{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "caught" && lastCatch && (
        <div className="rounded-3xl border border-cyan-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 text-center space-y-4 shadow-xl animate-pop">
          <div className="mx-auto w-fit animate-float">
            <FishCatchSvg id={lastCatch.id} className="w-28 h-24 drop-shadow-[0_6px_14px_rgba(34,211,238,0.4)]" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              {lastCatch.name}!
            </h2>
            <p className="font-mono text-xl font-black text-cyan-600 dark:text-cyan-400">
              +{lastCatch.weightKg} kg
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tổng sản lượng hiện tại: <strong>{me.score} kg</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-sm font-extrabold text-slate-950 cursor-pointer"
          >
            Câu tiếp câu sau
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
