"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Droplets,
  Flower2,
  Leaf,
  Sprout,
  Trophy,
  XCircle,
} from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

interface CropKind {
  name: string;
  color: string;
  reward: number;
  icon: string;
}

const CROPS: CropKind[] = [
  { name: "Dâu Tây Đỏ", color: "from-rose-400 to-pink-500", reward: 150, icon: "🍓" },
  { name: "Hướng Dương", color: "from-amber-400 to-yellow-500", reward: 160, icon: "🌻" },
  { name: "Cam Ngọt", color: "from-orange-400 to-amber-500", reward: 170, icon: "🍊" },
  { name: "Dưa Hấu Mát", color: "from-emerald-400 to-green-500", reward: 180, icon: "🍉" },
];

interface PlotState {
  id: number;
  cropIdx: number;
  stage: 0 | 1 | 2 | 3; // 0=empty, 1=sprout, 2=bloom, 3=ripe
}

interface FarmGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function FarmGame({ room, quiz, me, sessionToken }: FarmGameProps) {
  const [plots, setPlots] = useState<PlotState[]>(
    Array.from({ length: 6 }, (_, i) => ({
      id: i,
      cropIdx: i % CROPS.length,
      stage: i === 0 ? 1 : 0,
    }))
  );
  const [harvested, setHarvested] = useState(0);
  const [score, setScore] = useState(me.score || 0);
  const [correctLocal, setCorrectLocal] = useState(me.correctCount || 0);
  const [wrongLocal, setWrongLocal] = useState(me.wrongCount || 0);

  const [qIdx, setQIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctIndex: number;
    explanation?: string;
    note?: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [saved, setSaved] = useState(false);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  const handleAnswer = async (selectedIndex: number) => {
    if (submitting || feedback || !currentQuestion || finished) return;
    setSubmitting(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("farm"),
      });

      if (res.isCorrect) {
        sound.correct();
        setCorrectLocal((c) => c + 1);
        setScore((s) => s + 50);

        // Grow the first non-ripe plot (preferring already planted plots first)
        let grewName = "";
        let grewStage = 1;
        setPlots((prev) => {
          const targetIdx =
            prev.findIndex((p) => p.stage > 0 && p.stage < 3) !== -1
              ? prev.findIndex((p) => p.stage > 0 && p.stage < 3)
              : prev.findIndex((p) => p.stage === 0);
          if (targetIdx === -1) return prev;
          return prev.map((p, idx) => {
            if (idx !== targetIdx) return p;
            const nextStage = Math.min(3, p.stage + 1) as 0 | 1 | 2 | 3;
            grewName = CROPS[p.cropIdx].name;
            grewStage = nextStage;
            return { ...p, stage: nextStage };
          });
        });

        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: 50,
          eventType: "gold",
          message: `🌱 ${me.name} tưới nước chăm vườn trường (+50 điểm)!`,
        });

        setFeedback({
          isCorrect: true,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
          note:
            grewStage === 3
              ? `${grewName} đã chín rực rỡ — hãy chạm vào ô vườn để thu hoạch!`
              : grewName
                ? `Đã tưới nước giúp ${grewName} lớn thêm 1 bậc (+50 điểm)!`
                : "Vườn đang chín đầy quả — hãy bấm thu hoạch ngay!",
        });
      } else {
        sound.wrong();
        setWrongLocal((w) => w + 1);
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

  const handleHarvestPlot = async (plotId: number) => {
    const plot = plots.find((p) => p.id === plotId);
    if (!plot || plot.stage !== 3) return;
    const crop = CROPS[plot.cropIdx];
    sound.chest();
    setHarvested((h) => h + 1);
    setScore((s) => s + crop.reward);
    setPlots((prev) =>
      prev.map((p) =>
        p.id === plotId
          ? { ...p, stage: 0, cropIdx: (p.cropIdx + 1) % CROPS.length }
          : p
      )
    );
    await backend.awardPoints({
      code: room.code,
      playerId: me.id,
      sessionToken,
      delta: crop.reward,
      eventType: "gold",
      message: `${crop.icon} ${me.name} vừa thu hoạch ${crop.name} (+${crop.reward} điểm)!`,
    });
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
      // Keep UI responsive
    }
  };

  const nextQuestion = () => {
    sound.click();
    setFeedback(null);
    setQIdx((i) => i + 1);
  };

  if (finished) {
    return (
      <div className="rounded-3xl border border-emerald-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 text-center space-y-5 shadow-xl animate-pop">
        <div className="h-16 w-16 mx-auto rounded-3xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
          <Trophy className="h-9 w-9" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            Thu hoạch Vườn Trường Thành Công!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tổng điểm: <strong className="font-mono text-emerald-500">{score}</strong> · Đã thu
            hoạch <strong>{harvested} giỏ quả</strong> · Đúng <strong>{correctLocal}</strong> / Sai{" "}
            <strong>{wrongLocal}</strong>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {saved ? "Kết quả đã tự động gửi về bảng thống kê của giáo viên!" : "Đang lưu kết quả..."}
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
      {/* Lush Sunny School Garden Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-400/40 bg-emerald-950 shadow-lg">
        <img
          src="/edugame/game07-farm.jpg"
          alt="Nông Trại Tri Thức"
          className="w-full h-36 sm:h-44 object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/40 to-transparent flex items-center justify-between px-5 sm:px-6">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100 ring-1 ring-emerald-300/40">
              <Sprout className="h-3 w-3" /> Nông Trại Tri Thức
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white">
              Trả lời đúng để tưới cây lớn lên và chạm ô chín để thu hoạch!
            </p>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            className="rounded-full bg-white/90 text-emerald-950 px-3.5 py-1.5 text-xs font-extrabold shadow hover:brightness-105 transition cursor-pointer shrink-0"
          >
            Nộp bài ({harvested} giỏ)
          </button>
        </div>
      </div>

      {/* 6 Interactive Garden Plots */}
      <div className="rounded-3xl border border-emerald-500/25 bg-gradient-to-b from-emerald-50 to-amber-50/70 dark:from-[#0A1E1B] dark:to-[#0B1120] p-4 space-y-3 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <Droplets className="h-4 w-4 text-sky-500" />
            Vườn cây lớp học (6 luống)
          </span>
          <span className="font-mono text-amber-600 dark:text-amber-300">
            🧺 Đã thu hoạch: {harvested} giỏ · {score} điểm
          </span>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {plots.map((plot) => {
            const crop = CROPS[plot.cropIdx];
            const isRipe = plot.stage === 3;
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => void handleHarvestPlot(plot.id)}
                className={`rounded-2xl border-2 p-3 flex flex-col items-center justify-center gap-1.5 min-h-[96px] transition ${
                  isRipe
                    ? "border-amber-400 bg-gradient-to-b from-amber-300/30 to-emerald-400/20 shadow-md animate-bounce cursor-pointer"
                    : "border-emerald-300/60 dark:border-emerald-500/25 bg-white/80 dark:bg-white/5 cursor-default"
                }`}
              >
                {plot.stage === 0 && (
                  <>
                    <div className="h-8 w-8 rounded-full bg-amber-900/20 dark:bg-amber-700/30 flex items-center justify-center">
                      <Leaf className="h-4 w-4 text-amber-700 dark:text-amber-300 opacity-60" />
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">Chưa gieo</span>
                  </>
                )}
                {plot.stage === 1 && (
                  <>
                    <Sprout className="h-7 w-7 text-emerald-500" />
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      Mầm xanh
                    </span>
                  </>
                )}
                {plot.stage === 2 && (
                  <>
                    <Flower2 className="h-7 w-7 text-pink-500" />
                    <span className="text-[10px] font-bold text-pink-600 dark:text-pink-300">
                      Đang ra hoa
                    </span>
                  </>
                )}
                {plot.stage === 3 && (
                  <>
                    <span className="text-2xl">{crop.icon}</span>
                    <span className="rounded-full bg-amber-400 text-slate-950 px-2 py-0.5 text-[10px] font-extrabold">
                      Thu hoạch!
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiz Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Đúng {correctLocal} · Sai {wrongLocal}</span>
        </div>

        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
          {currentQuestion.prompt}
        </h2>

        {!feedback ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={submitting}
                onClick={() => handleAnswer(idx)}
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-emerald-400 hover:bg-emerald-500/10 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-sm font-extrabold flex items-center justify-center">
                  {LETTERS[idx]}
                </span>
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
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
                    : `Chưa đúng! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {feedback.explanation}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
            >
              Câu hỏi tiếp theo
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
