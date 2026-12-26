"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Sparkles, Trophy, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

const MAGIC_BOOKS = [
  { title: "Toán Học", color: "from-sky-400 to-blue-600" },
  { title: "Ngữ Văn", color: "from-rose-400 to-pink-600" },
  { title: "Tiếng Anh", color: "from-emerald-400 to-teal-600" },
  { title: "Khoa Học", color: "from-violet-400 to-indigo-600" },
  { title: "Lịch Sử", color: "from-amber-400 to-orange-600" },
  { title: "Địa Lý", color: "from-cyan-400 to-sky-600" },
  { title: "Tin Học", color: "from-blue-400 to-indigo-600" },
  { title: "Âm Nhạc", color: "from-pink-400 to-fuchsia-600" },
  { title: "Mỹ Thuật", color: "from-lime-400 to-emerald-600" },
];

interface MagicLibraryGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function MagicLibraryGame({ room, quiz, me, sessionToken }: MagicLibraryGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [booksCollected, setBooksCollected] = useState(0);
  const [score, setScore] = useState(me.score || 0);
  const [correctLocal, setCorrectLocal] = useState(me.correctCount || 0);
  const [wrongLocal, setWrongLocal] = useState(me.wrongCount || 0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    bookName?: string;
    pts?: number;
    correctIndex: number;
    explanation?: string;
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
        clientEventId: generateId("lib"),
      });

      if (res.isCorrect) {
        const nextCount = booksCollected + 1;
        const book = MAGIC_BOOKS[booksCollected % MAGIC_BOOKS.length];
        const shelfFull = nextCount === 9;
        const pts = shelfFull ? 300 : 100;

        if (shelfFull) sound.victory();
        else sound.chest();

        setBooksCollected(nextCount);
        setCorrectLocal((c) => c + 1);
        setScore((s) => s + pts);

        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: pts,
          eventType: "gold",
          message: `📚 Thủ thư ${me.name} xếp cuốn "${book.title}" lên kệ (+${pts} điểm)!`,
        });

        setFeedback({
          isCorrect: true,
          bookName: book.title,
          pts,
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
      <div className="rounded-3xl border border-amber-400/40 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 text-center space-y-5 shadow-xl animate-pop">
        <Trophy className="h-14 w-14 mx-auto text-amber-400" />
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-extrabold">Thư Viện Sáng Rực Tri Thức!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Đã gom <strong>{booksCollected} cuốn sách</strong> · Tổng điểm:{" "}
            <strong className="font-mono text-amber-500">{score}</strong> · Đúng{" "}
            <strong>{correctLocal}</strong> / Sai <strong>{wrongLocal}</strong>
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
      {/* Sunlit Magic Library Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-amber-950 shadow-lg">
        <img
          src="/edugame/game16-library.jpg"
          alt="Thư Viện Thần Kỳ"
          className="w-full h-36 sm:h-44 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-amber-950/90 via-amber-950/35 to-transparent flex items-center justify-between px-5 text-white">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
              <BookOpen className="h-3.5 w-3.5" /> Thư Viện Thần Kỳ
            </span>
            <p className="text-xs sm:text-sm font-semibold">
              Cùng chú cú nhỏ xếp đầy kệ sách ({Math.min(booksCollected, 9)}/9 cuốn)!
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

      {/* 9-Slot Bookshelf */}
      <div className="rounded-3xl border border-amber-500/30 bg-amber-50/80 dark:bg-[#1A140B] p-4 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-amber-500" />
            Kệ Sách Tri Thức ({booksCollected} cuốn đã gom)
          </span>
          <span className="font-mono">{score} điểm</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
          {MAGIC_BOOKS.map((book, idx) => {
            const collected = idx < booksCollected;
            return (
              <div
                key={book.title}
                className={`rounded-xl py-2.5 px-1.5 text-center text-[10px] font-extrabold border transition ${
                  collected
                    ? `bg-gradient-to-b ${book.color} text-white border-white/30 shadow-md animate-pop`
                    : "border-dashed border-amber-400/40 bg-white/50 dark:bg-white/5 text-slate-400"
                }`}
              >
                <BookOpen className="h-4 w-4 mx-auto mb-1" />
                <div className="truncate">{book.title}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-amber-400 hover:bg-amber-500/10 transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
                    ? `Tuyệt vời! Đã xếp cuốn "${feedback.bookName}" lên kệ (+${feedback.pts} điểm)!`
                    : `Cuốn sách bay đi mất rồi! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
                </div>
                {feedback.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{feedback.explanation}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={nextQuestion}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-amber-400 to-orange-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 cursor-pointer"
            >
              Gom cuốn sách tiếp theo <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
