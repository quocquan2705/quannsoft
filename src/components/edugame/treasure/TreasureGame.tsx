"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Gem,
  Gift,
  Repeat,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { ChestRewardType, Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";
import { TreasureChestSvg } from "@/components/edugame/GameSprites";

const LETTERS = ["A", "B", "C", "D"] as const;

interface TreasureGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  players: RoomPlayer[];
  sessionToken: string;
}

type Phase = "question" | "wrong" | "chest" | "pick_target" | "reward";

function buildChestChoices(hasOtherPlayers: boolean): ChestRewardType[] {
  const pool: ChestRewardType[] = hasOtherPlayers
    ? ["gold", "double", Math.random() < 0.65 ? "steal" : "swap"]
    : ["gold", "double", "rare"];
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function TreasureGame({ room, quiz, me, players, sessionToken }: TreasureGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("question");
  const [submitting, setSubmitting] = useState(false);

  const [wrongInfo, setWrongInfo] = useState<{
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const [chests, setChests] = useState<ChestRewardType[]>(["gold", "double", "rare"]);
  const [pendingAction, setPendingAction] = useState<"steal" | "swap" | null>(null);
  const [rewardBanner, setRewardBanner] = useState<{
    title: string;
    detail: string;
    tone: "gold" | "double" | "steal";
  } | null>(null);

  const otherPlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isKicked && p.id !== me.id)
        .sort((a, b) => b.score - a.score),
    [players, me.id]
  );

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  const nextQuestion = () => {
    sound.click();
    setWrongInfo(null);
    setRewardBanner(null);
    setPendingAction(null);
    setQIdx((i) => i + 1);
    setPhase("question");
  };

  const handleSelectOption = async (selectedIndex: number) => {
    if (submitting || phase !== "question" || !currentQuestion) return;
    setSubmitting(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("ans"),
      });

      if (res.isCorrect) {
        sound.correct();
        setChests(buildChestChoices(room.sessionType === "live" && otherPlayers.length > 0));
        setPhase("chest");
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

  const handlePickChest = async (chestIndex: number) => {
    if (submitting) return;
    const rewardType = chests[chestIndex];

    if ((rewardType === "steal" || rewardType === "swap") && otherPlayers.length > 0) {
      sound.steal();
      setPendingAction(rewardType);
      setPhase("pick_target");
      return;
    }

    setSubmitting(true);
    try {
      const effectiveReward =
        rewardType === "steal" || rewardType === "swap" ? "rare" : rewardType;
      const res = await backend.applyChestReward({
        code: room.code,
        playerId: me.id,
        sessionToken,
        rewardType: effectiveReward,
      });
      sound.chest();
      setRewardBanner({
        title:
          effectiveReward === "double"
            ? `Nhân Đôi Sức Mạnh! (+${res.pointsDelta} điểm)`
            : effectiveReward === "rare"
              ? `Kho Báu Hiếm! (+${res.pointsDelta} điểm)`
              : `Rương Vàng Ròng! (+${res.pointsDelta} điểm)`,
        detail: res.event.message,
        tone: effectiveReward === "double" ? "double" : "gold",
      });
      setPhase("reward");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickTarget = async (target: RoomPlayer) => {
    if (submitting || !pendingAction) return;
    setSubmitting(true);
    try {
      const res = await backend.applyChestReward({
        code: room.code,
        playerId: me.id,
        sessionToken,
        rewardType: pendingAction,
        targetPlayerId: target.id,
      });
      sound.steal();
      setRewardBanner({
        title:
          pendingAction === "steal"
            ? `Lật Kèo Thành Công! (+${res.pointsDelta} điểm)`
            : `Hoán Đổi Điểm Với ${target.name}!`,
        detail: res.event.message,
        tone: "steal",
      });
      setPhase("reward");
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Themed 2D Chibi Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/35 bg-[#091229] shadow-lg">
        <img
          src="/edugame/explorer-chest.jpg"
          alt="Nhà thám hiểm Đào Kho Báu"
          className="w-full h-36 sm:h-44 object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050A18]/90 via-[#050A18]/40 to-transparent flex items-center px-5 sm:px-6">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40">
              Đào Kho Báu · Mở Rương Lật Kèo
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white/95">
              Trả lời đúng để mở rương vàng, nhân đôi hoặc lật kèo bạn cùng lớp!
            </p>
          </div>
        </div>
      </div>

      {/* PHASE 1: QUESTION */}
      {phase === "question" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-5 shadow-lg animate-pop">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
              CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              Đúng {me.correctCount} · Chuỗi {me.streak} 🔥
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
                onClick={() => handleSelectOption(idx)}
                className="w-full min-h-[56px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-sky-400 hover:bg-sky-500/10 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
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
        </div>
      )}

      {/* PHASE 2: WRONG FEEDBACK + EXPLANATION */}
      {phase === "wrong" && wrongInfo && (
        <div className="rounded-3xl border border-rose-500/35 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-5 shadow-lg animate-shake">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 shrink-0 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <XCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold text-rose-600 dark:text-rose-400">
                Chưa chính xác!
              </h2>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Đáp án đúng:{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {LETTERS[wrongInfo.correctIndex]}. {currentQuestion.options[wrongInfo.correctIndex]}
                </span>
              </p>
              {wrongInfo.explanation && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                  {wrongInfo.explanation}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 cursor-pointer"
          >
            Câu hỏi tiếp theo
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* PHASE 3: PICK 1 OF 3 TREASURE CHESTS */}
      {phase === "chest" && (
        <div className="rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-5 shadow-xl text-center animate-pop">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Trả lời chính xác!
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              Chọn 1 trong 3 Rương Kho Báu
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Ẩn chứa Vàng ròng, Nhân đôi điểm hoặc Quyền năng Lật Kèo!
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => handlePickChest(idx)}
                className="group animate-wiggle rounded-2xl border-2 border-amber-400/45 bg-gradient-to-b from-amber-500/20 via-amber-900/20 to-slate-950/60 hover:border-amber-300 hover:-translate-y-1.5 p-3 sm:p-5 flex flex-col items-center justify-center gap-2 transition shadow-lg cursor-pointer disabled:opacity-60"
              >
                <TreasureChestSvg className="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-[0_6px_14px_rgba(251,191,36,0.4)] group-hover:scale-110 transition" />
                <span className="font-display text-xs sm:text-sm font-extrabold text-amber-600 dark:text-amber-300">
                  Rương {idx + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PHASE 4: PICK CLASSMATE TARGET FOR STEAL / SWAP */}
      {phase === "pick_target" && pendingAction && (
        <div className="rounded-3xl border border-rose-500/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-4 shadow-xl animate-pop">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
              {pendingAction === "steal" ? <Zap className="h-6 w-6" /> : <Repeat className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-rose-600 dark:text-rose-400">
                {pendingAction === "steal"
                  ? "⚡ Rương Lật Kèo — Lấy 20% điểm!"
                  : "🔄 Rương Đảo Chiều — Hoán đổi điểm!"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chọn 1 bạn trong phòng để thực hiện ngay lập tức:
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {otherPlayers.map((target, idx) => (
              <button
                key={target.id}
                type="button"
                disabled={submitting}
                onClick={() => handlePickTarget(target)}
                className="w-full min-h-[52px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 flex items-center justify-between gap-3 hover:border-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {idx === 0 && <Crown className="h-4 w-4 text-amber-400 shrink-0" />}
                  <div className="text-left min-w-0">
                    <div className="font-bold text-sm text-slate-950 dark:text-white truncate">
                      {target.name}
                    </div>
                    {target.className && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {target.className}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-mono text-base font-extrabold text-sky-600 dark:text-sky-400 shrink-0">
                  {target.score.toLocaleString("vi-VN")} đ
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* PHASE 5: REWARD CELEBRATION */}
      {phase === "reward" && rewardBanner && (
        <div
          className={`rounded-3xl border p-6 text-center space-y-5 shadow-xl animate-pop ${
            rewardBanner.tone === "steal"
              ? "border-rose-500/40 bg-rose-500/10"
              : rewardBanner.tone === "double"
                ? "border-amber-400/50 bg-amber-500/10"
                : "border-emerald-500/40 bg-emerald-500/10"
          }`}
        >
          <div className="mx-auto w-fit animate-float">
            <TreasureChestSvg open className="w-24 h-24 drop-shadow-[0_8px_18px_rgba(250,204,21,0.45)]" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              {rewardBanner.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">{rewardBanner.detail}</p>
          </div>

          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer"
          >
            Tiếp tục trả lời
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
