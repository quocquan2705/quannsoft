"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Waves, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId, getPlayerTeam } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

interface DragonBoatGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  players: RoomPlayer[];
  sessionToken: string;
}

export function DragonBoatGame({ room, quiz, me, players, sessionToken }: DragonBoatGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    paddleMeters?: number;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const myTeam = useMemo(() => getPlayerTeam(me, players), [me, players]); // blue = Xanh, red = Vàng

  const { blueDist, goldDist } = useMemo(() => {
    let b = 0;
    let g = 0;
    for (const p of players) {
      if (p.isKicked) continue;
      if (getPlayerTeam(p, players) === "blue") b += p.score;
      else g += p.score;
    }
    return { blueDist: b, goldDist: g };
  }, [players]);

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
        clientEventId: generateId("boat"),
      });

      if (res.isCorrect) {
        const surge = 90 + Math.min(res.player.streak - 1, 3) * 20;
        sound.chest();
        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: surge,
          eventType: "boost",
          message: `${myTeam === "blue" ? "🚤 Đội Thuyền Xanh" : "🐉 Đội Thuyền Vàng"} · ${me.name} chèo bứt phá +${surge}m!`,
        });
        setFeedback({
          isCorrect: true,
          paddleMeters: surge,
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

  const bluePct = Math.min(100, Math.round((blueDist / 1000) * 100));
  const goldPct = Math.min(100, Math.round((goldDist / 1000) * 100));

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* River Regatta Banner + Dual Team River Track */}
      <div className="overflow-hidden rounded-3xl border border-cyan-400/40 bg-white/95 dark:bg-[#0B1120]/95 shadow-lg">
        <img
          src="/edugame/game14-dragonboat.jpg"
          alt="Đua Thuyền Rồng"
          className="w-full h-32 sm:h-40 object-cover"
        />
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                myTeam === "blue" ? "bg-sky-500 text-slate-950" : "bg-amber-400 text-slate-950"
              }`}
            >
              <Waves className="h-3.5 w-3.5" />
              Bạn chèo cho {myTeam === "blue" ? "ĐỘI THUYỀN XANH" : "ĐỘI THUYỀN VÀNG"}
            </span>
            <span className="font-mono text-xs font-bold text-slate-500">Đích 1.000m</span>
          </div>

          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-sky-600 dark:text-sky-400">
                <span>Đội Thuyền Xanh</span>
                <span className="font-mono">{blueDist}m</span>
              </div>
              <div className="h-3.5 rounded-full bg-cyan-950/30 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-500"
                  style={{ width: `${Math.max(4, bluePct)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-bold text-amber-600 dark:text-amber-300">
                <span>Đội Thuyền Vàng</span>
                <span className="font-mono">{goldDist}m</span>
              </div>
              <div className="h-3.5 rounded-full bg-cyan-950/30 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-500"
                  style={{ width: `${Math.max(4, goldPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Đóng góp của bạn: {me.score}m · Chuỗi {me.streak} 🔥</span>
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-cyan-400 hover:bg-cyan-500/10 transition cursor-pointer"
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
                    ? `Nhịp chèo cực mạnh! Thuyền tiến thêm +${feedback.paddleMeters}m!`
                    : `Lệch nhịp chèo! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-cyan-400 to-blue-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Chèo tiếp câu sau <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
