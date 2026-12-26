"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, MoonStar, Sparkles, Star, Trophy, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

interface StarPrize {
  name: string;
  stars: number;
  color: string;
}

function buildStarChoices(): StarPrize[] {
  const pool: StarPrize[] = [
    { name: "Sao Bạc Lấp Lánh", stars: 100, color: "from-sky-300 to-indigo-400" },
    { name: "Sao Vàng Ước Mơ", stars: 200, color: "from-amber-300 to-yellow-500" },
    { name: "Sao Chổi Cầu Vồng", stars: 350, color: "from-pink-400 via-amber-300 to-cyan-400" },
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

interface StarCatcherGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function StarCatcherGame({ room, quiz, me, sessionToken }: StarCatcherGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [phase, setPhase] = useState<"question" | "wrong" | "catch" | "caught">("question");
  const [choices, setChoices] = useState<StarPrize[]>(buildStarChoices);
  const [caughtPrize, setCaughtPrize] = useState<StarPrize | null>(null);
  const [jarCount, setJarCount] = useState(0);
  const [score, setScore] = useState(me.score || 0);
  const [correctLocal, setCorrectLocal] = useState(me.correctCount || 0);
  const [wrongLocal, setWrongLocal] = useState(me.wrongCount || 0);
  const [wrongInfo, setWrongInfo] = useState<{ correctIndex: number; explanation?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);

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
        clientEventId: generateId("star"),
      });
      if (res.isCorrect) {
        sound.correct();
        setCorrectLocal((c) => c + 1);
        setChoices(buildStarChoices());
        setPhase("catch");
      } else {
        sound.wrong();
        setWrongLocal((w) => w + 1);
        setWrongInfo({ correctIndex: res.correctIndex, explanation: res.explanation });
        setPhase("wrong");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCatchStar = async (idx: number) => {
    if (submitting) return;
    const prize = choices[idx];
    setSubmitting(true);
    try {
      sound.chest();
      setCaughtPrize(prize);
      setJarCount((c) => c + 1);
      setScore((s) => s + prize.stars);
      await backend.awardPoints({
        code: room.code,
        playerId: me.id,
        sessionToken,
        delta: prize.stars,
        eventType: "catch",
        message: `⭐ ${me.name} vừa bắt được ${prize.name} (+${prize.stars} sao)!`,
      });
      setPhase("caught");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async () => {
    setFinished(true);
    sound.victory();
    try {
      await backend.submitHomeworkFinish({
        code: room.code,
        playerId: me.id,
        sessionToken,
        score,
      });
      setSaved(true);
    } catch {
      // Ignore network hiccup
    }
  };

  const nextQuestion = () => {
    sound.click();
    setWrongInfo(null);
    setCaughtPrize(null);
    setQIdx((i) => i + 1);
    setPhase("question");
  };

  if (finished) {
    return (
      <div className="rounded-3xl border border-indigo-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 text-center space-y-5 shadow-xl animate-pop">
        <Trophy className="h-14 w-14 mx-auto text-amber-400" />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-extrabold">Lọ Ước Mơ Đầy Sao!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tổng: <strong className="font-mono text-amber-500">{score} sao</strong> ({jarCount} ngôi
            sao bắt được) · Đúng <strong>{correctLocal}</strong> / Sai <strong>{wrongLocal}</strong>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {saved ? "Kết quả đã tự động gửi về bảng thống kê giáo viên!" : "Đang lưu..."}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href={`/edugame/report/${room.code}`}
            className="inline-flex rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white"
          >
            Xem bảng thống kê
          </Link>
          <Link
            href="/edugame"
            className="inline-flex rounded-full border border-slate-300 dark:border-white/15 px-5 py-2.5 text-xs sm:text-sm font-semibold"
          >
            Về EduGame
          </Link>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* Twilight Hilltop Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/40 bg-[#121638] shadow-lg">
        <img
          src="/edugame/game12-starcatcher.jpg"
          alt="Săn Sao Đêm Trăng"
          className="w-full h-36 sm:h-44 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F2B]/90 via-[#0B0F2B]/35 to-transparent flex items-center justify-between px-5">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              <MoonStar className="h-3.5 w-3.5" /> Săn Sao Đêm Trăng
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white">
              Lọ ước mơ: <strong>{jarCount} ngôi sao</strong> ({score} điểm sao)
            </p>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            className="rounded-full bg-amber-300 text-slate-950 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer shrink-0"
          >
            Nộp bài
          </button>
        </div>
      </div>

      {phase === "question" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
              CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
            </span>
            <span>Đúng {correctLocal} · Sai {wrongLocal}</span>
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-indigo-400 hover:bg-indigo-500/10 transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
              <div className="font-bold text-rose-600 dark:text-rose-400">Ngôi sao bay qua mất rồi!</div>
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
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-indigo-400 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            Câu hỏi tiếp theo <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {phase === "catch" && (
        <div className="rounded-3xl border border-amber-300/40 bg-gradient-to-b from-[#131942] to-[#090D24] p-6 text-center space-y-5 shadow-xl text-white animate-pop">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-bold text-emerald-300">
            <Sparkles className="h-4 w-4" /> Trả lời đúng! Chọn bắt 1 ngôi sao băng!
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => handleCatchStar(idx)}
                className="group rounded-2xl border-2 border-amber-300/40 bg-indigo-900/50 hover:border-amber-300 hover:-translate-y-1.5 p-4 sm:p-6 flex flex-col items-center gap-2.5 transition cursor-pointer"
              >
                <div className="h-14 w-14 rounded-full bg-gradient-to-b from-amber-200 to-amber-500 text-slate-950 flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.5)] group-hover:scale-110 transition animate-float">
                  <Star className="h-8 w-8 fill-current" />
                </div>
                <span className="text-xs sm:text-sm font-extrabold text-amber-200">
                  Sao #{idx + 1}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "caught" && caughtPrize && (
        <div className="rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 text-center space-y-4 shadow-xl animate-pop">
          <div
            className={`h-20 w-20 mx-auto rounded-full bg-gradient-to-br ${caughtPrize.color} flex items-center justify-center shadow-lg animate-float`}
          >
            <Star className="h-10 w-10 text-slate-950 fill-current" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-extrabold">{caughtPrize.name}!</h2>
            <p className="font-mono text-xl font-black text-amber-500">+{caughtPrize.stars} sao</p>
          </div>
          <button
            type="button"
            onClick={nextQuestion}
            className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
          >
            Săn ngôi sao tiếp theo <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
