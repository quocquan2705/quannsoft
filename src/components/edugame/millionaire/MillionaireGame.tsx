"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  HelpCircle,
  RefreshCw,
  Scissors,
  ShieldCheck,
  Trophy,
  XCircle,
} from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;
const LADDER_REWARDS = [100, 200, 300, 500, 800, 1200, 1800, 2500, 3500, 5000, 7000, 10000];

interface MillionaireGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function MillionaireGame({ room, quiz, me, sessionToken }: MillionaireGameProps) {
  const totalSteps = Math.min(quiz.questions.length, LADDER_REWARDS.length);
  const [step, setStep] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correctLocal, setCorrectLocal] = useState(0);
  const [wrongLocal, setWrongLocal] = useState(0);

  // 3 Lifelines
  const [used5050, setUsed5050] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);

  const [eliminated, setEliminated] = useState<number[]>([]);
  const [audiencePoll, setAudiencePoll] = useState<number[] | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const [finished, setFinished] = useState<"win" | "wrong" | "stopped" | null>(null);
  const [savedToReport, setSavedToReport] = useState(false);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  const safeMilestoneScore = useMemo(() => {
    if (step >= 7) return LADDER_REWARDS[6];
    if (step >= 3) return LADDER_REWARDS[2];
    return 0;
  }, [step]);

  const finishRun = async (outcome: "win" | "wrong" | "stopped", finalScore: number) => {
    setFinished(outcome);
    setScore(finalScore);
    if (outcome === "win") sound.victory();
    else if (outcome === "stopped") sound.chest();
    else sound.wrong();

    try {
      await backend.submitHomeworkFinish({
        code: room.code,
        playerId: me.id,
        sessionToken,
        score: finalScore,
      });
      setSavedToReport(true);
    } catch {
      // Keep summary visible
    }
  };

  const handle5050 = () => {
    if (used5050 || !currentQuestion || feedback) return;
    sound.click();
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    // Shuffle and remove 2 wrong options
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    setEliminated(wrongIndices.slice(0, 2));
    setUsed5050(true);
  };

  const handleAudienceHint = () => {
    if (usedHint || !currentQuestion || feedback) return;
    sound.click();
    const correctPct = 56 + Math.floor(Math.random() * 22); // 56%..77%
    let remain = 100 - correctPct;
    const poll = [0, 0, 0, 0];
    poll[currentQuestion.correctIndex] = correctPct;
    const others = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    others.forEach((optIdx, idx) => {
      if (idx === others.length - 1) {
        poll[optIdx] = remain;
      } else {
        const v = Math.floor(Math.random() * (remain + 1));
        poll[optIdx] = v;
        remain -= v;
      }
    });
    setAudiencePoll(poll);
    setUsedHint(true);
  };

  const handleSkipQuestion = () => {
    if (usedSkip || feedback) return;
    sound.click();
    setUsedSkip(true);
    setEliminated([]);
    setAudiencePoll(null);
    setQIdx((i) => i + 1);
  };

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
        clientEventId: generateId("mil"),
      });

      if (res.isCorrect) {
        const nextScore = LADDER_REWARDS[step] ?? (step + 1) * 500;
        sound.correct();
        setScore(nextScore);
        setCorrectLocal((c) => c + 1);
        setFeedback({
          isCorrect: true,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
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

  const handleContinueAfterFeedback = () => {
    if (!feedback) return;
    if (!feedback.isCorrect) {
      void finishRun("wrong", Math.max(safeMilestoneScore, score > 0 ? safeMilestoneScore : 0));
      return;
    }
    const nextStep = step + 1;
    if (nextStep >= totalSteps) {
      void finishRun("win", LADDER_REWARDS[totalSteps - 1]);
      return;
    }
    sound.click();
    setStep(nextStep);
    setQIdx((i) => i + 1);
    setFeedback(null);
    setEliminated([]);
    setAudiencePoll(null);
  };

  if (finished) {
    return (
      <div className="rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 text-center space-y-5 shadow-xl animate-pop">
        <div className="h-16 w-16 mx-auto rounded-3xl bg-amber-400/20 text-amber-500 flex items-center justify-center">
          <Trophy className="h-9 w-9" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            {finished === "win"
              ? "Chúc mừng Triệu Phú Tri Thức!"
              : finished === "stopped"
                ? "Bảo toàn điểm thành công!"
                : "Kết thúc hành trình!"}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Điểm chung cuộc:{" "}
            <strong className="font-mono text-amber-500 text-lg">{score.toLocaleString("vi-VN")}</strong>{" "}
            · Đúng <strong>{correctLocal}</strong> / Sai <strong>{wrongLocal}</strong>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {savedToReport ? "Kết quả đã tự động gửi về bảng thống kê giáo viên!" : "Đang lưu kết quả..."}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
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
      {/* Themed 2D Chibi TV Game Show Stage + Prize Ladder Strip + Lifelines */}
      <div className="overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0A1024] shadow-lg text-white">
        <img
          src="/edugame/millionaire-stage.jpg"
          alt="Sân khấu Ai Là Triệu Phú"
          className="w-full h-32 sm:h-40 object-cover"
        />
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <span className="font-display text-sm font-extrabold">
              Mốc {step + 1} / {totalSteps} · Thưởng{" "}
              <span className="font-mono text-amber-300">
                {LADDER_REWARDS[step].toLocaleString("vi-VN")} đ
              </span>
            </span>
          </div>
          <span className="text-[11px] text-emerald-300 inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            Mốc an toàn: {safeMilestoneScore.toLocaleString("vi-VN")} đ
          </span>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {Array.from({ length: totalSteps }).map((_, idx) => {
            const isSafe = idx === 2 || idx === 6;
            const isCurrent = idx === step;
            const isDone = idx < step;
            return (
              <div
                key={idx}
                className={`flex-1 min-w-[26px] rounded-lg py-1 text-center font-mono text-[10px] font-bold border ${
                  isCurrent
                    ? "border-amber-300 bg-amber-400 text-slate-950"
                    : isDone
                      ? "border-emerald-500/40 bg-emerald-500/25 text-emerald-200"
                      : isSafe
                        ? "border-sky-400/40 bg-sky-500/15 text-sky-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                }`}
              >
                {idx + 1}
              </div>
            );
          })}
        </div>

        {/* 3 Lifelines + Stop */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            disabled={used5050 || Boolean(feedback)}
            onClick={handle5050}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/25 transition cursor-pointer disabled:opacity-35"
          >
            <Scissors className="h-3.5 w-3.5" />
            50:50
          </button>

          <button
            type="button"
            disabled={usedHint || Boolean(feedback)}
            onClick={handleAudienceHint}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-400/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-400/25 transition cursor-pointer disabled:opacity-35"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Hỏi khán giả
          </button>

          <button
            type="button"
            disabled={usedSkip || Boolean(feedback)}
            onClick={handleSkipQuestion}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-400/25 transition cursor-pointer disabled:opacity-35"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Đổi câu hỏi
          </button>

          {score > 0 && !feedback && (
            <button
              type="button"
              onClick={() => void finishRun("stopped", score)}
              className="ml-auto rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-slate-300 hover:border-amber-400 transition cursor-pointer"
            >
              Dừng & Giữ {score} đ
            </button>
          )}
        </div>
        </div>
      </div>

      {/* Audience Poll Bar if used */}
      {audiencePoll && (
        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-3.5 space-y-2 animate-pop">
          <div className="text-xs font-bold text-sky-700 dark:text-sky-300">
            📊 Ý kiến khán giả trong lớp:
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {LETTERS.map((l, i) => (
              <div key={l} className="rounded-xl bg-white/80 dark:bg-slate-900/80 py-2 px-1">
                <div className="font-mono text-xs font-extrabold">{l}</div>
                <div className="font-mono text-sm font-black text-sky-600 dark:text-sky-400">
                  {audiencePoll[i]}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
          {currentQuestion.prompt}
        </h2>

        {!feedback ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt, idx) => {
              const isElim = eliminated.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting || isElim}
                  onClick={() => handleSelect(idx)}
                  className={`w-full min-h-[54px] rounded-2xl border px-4 py-3 text-left flex items-center gap-3 transition ${
                    isElim
                      ? "border-slate-200/40 dark:border-white/5 opacity-25 line-through cursor-not-allowed"
                      : "border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 hover:border-amber-400 hover:bg-amber-500/10 cursor-pointer"
                  }`}
                >
                  <span className="h-8 w-8 shrink-0 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-sm font-extrabold flex items-center justify-center">
                    {LETTERS[idx]}
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {opt}
                  </span>
                </button>
              );
            })}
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
                    ? `Chính xác! Bạn vượt qua mốc ${step + 1} (${LADDER_REWARDS[step].toLocaleString("vi-VN")} điểm)!`
                    : `Rất tiếc! Đáp án đúng là ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinueAfterFeedback}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
            >
              {feedback.isCorrect
                ? step + 1 >= totalSteps
                  ? "Nhận cúp Triệu Phú!"
                  : `Lên mốc ${step + 2}`
                : "Xem kết quả & Nộp bài"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
