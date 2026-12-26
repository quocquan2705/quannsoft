"use client";

import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Swords, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId, getPlayerTeam } from "@/lib/edugame/types";
import { TugChibiSvg } from "@/components/edugame/GameSprites";

const LETTERS = ["A", "B", "C", "D"] as const;

interface TugOfWarGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  players: RoomPlayer[];
  sessionToken: string;
}

export function TugOfWarGame({ room, quiz, me, players, sessionToken }: TugOfWarGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    pullPower?: number;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const myTeam = useMemo(() => getPlayerTeam(me, players), [me, players]);

  const { blueScore, redScore, ropePct } = useMemo(() => {
    let blue = 0;
    let red = 0;
    for (const p of players) {
      if (p.isKicked) continue;
      if (getPlayerTeam(p, players) === "blue") blue += p.score;
      else red += p.score;
    }
    const diff = red - blue; // positive pulls right (Red), negative pulls left (Blue)
    const clamped = Math.max(-500, Math.min(500, diff));
    const pct = 50 + (clamped / 500) * 38; // 12%..88%
    return { blueScore: blue, redScore: red, ropePct: pct };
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
        clientEventId: generateId("tug"),
      });

      if (res.isCorrect) {
        const pull = 100 + Math.min(res.player.streak - 1, 3) * 25;
        sound.chest();
        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: pull,
          eventType: "pull",
          message: `${myTeam === "blue" ? "🔵 Đội Xanh" : "🔴 Đội Đỏ"} · ${me.name} kéo mạnh +${pull} lực!`,
        });
        setFeedback({
          isCorrect: true,
          pullPower: pull,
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

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Themed 2D Chibi Tug-of-War Arena Banner + Live Mini Rope */}
      <div
        className={`overflow-hidden rounded-3xl border shadow-lg ${
          myTeam === "blue"
            ? "border-sky-500/45 bg-sky-950/60"
            : "border-rose-500/45 bg-rose-950/60"
        }`}
      >
        <img
          src="/edugame/tugofwar-teams.jpg"
          alt="Kéo Co Đồng Đội Xanh vs Đỏ"
          className="w-full h-28 sm:h-36 object-cover"
        />
        <div className="p-4 sm:p-5 space-y-3 bg-white/95 dark:bg-[#0B1120]/95">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                myTeam === "blue" ? "bg-sky-500 text-slate-950" : "bg-rose-500 text-white"
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              Bạn thuộc {myTeam === "blue" ? "ĐỘI XANH" : "ĐỘI ĐỎ"}
            </span>
            <span className="font-mono text-xs font-bold">
              <span className="text-sky-600 dark:text-sky-400">Xanh {blueScore}</span>
              {" vs "}
              <span className="text-rose-600 dark:text-rose-400">Đỏ {redScore}</span>
            </span>
          </div>

          {/* Animated Chibi Tug Rope */}
          <div className="relative h-14 rounded-2xl bg-slate-900/95 border border-white/10 flex items-center justify-between px-2 overflow-hidden">
            <div className="absolute inset-y-0 left-0 w-1/2 bg-sky-500/15 border-r border-dashed border-white/30" />
            <div className="absolute inset-y-0 right-0 w-1/2 bg-rose-500/15" />
            <div className="absolute inset-x-10 h-2 rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500" />
            <TugChibiSvg team="blue" className="relative z-10 w-11 h-11" />
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-8 w-8 rounded-full bg-amber-400 border-2 border-white shadow-lg flex items-center justify-center text-xs font-black text-slate-950 transition-all duration-500 z-20"
              style={{ left: `${ropePct}%` }}
            >
              VS
            </div>
            <TugChibiSvg team="red" className="relative z-10 w-11 h-11" />
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-sky-600 dark:text-sky-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Đóng góp của bạn: {me.score} lực · Chuỗi {me.streak} 🔥</span>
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
                    ? `Kéo tuyệt vời! +${feedback.pullPower} lực cho ${myTeam === "blue" ? "Đội Xanh" : "Đội Đỏ"}!`
                    : `Hụt dây rồi! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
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
              Kéo tiếp câu sau
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
