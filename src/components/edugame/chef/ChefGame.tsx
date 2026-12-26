"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, ChefHat, Utensils, XCircle } from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";

const LETTERS = ["A", "B", "C", "D"] as const;

interface Recipe {
  name: string;
  icon: string;
  ingredients: [string, string, string];
  bonus: number;
}

const RECIPES: Recipe[] = [
  { name: "Phở Bò Thơm Ngon", icon: "🍜", ingredients: ["Bánh phở", "Nước dùng", "Hành lá"], bonus: 180 },
  { name: "Bánh Mì Giòn Tan", icon: "🥖", ingredients: ["Ổ bánh mì", "Pate bơ", "Rau dưa"], bonus: 180 },
  { name: "Bánh Kem Dâu Tây", icon: "🍰", ingredients: ["Cốt bánh", "Kem tươi", "Dâu tây"], bonus: 200 },
  { name: "Trà Sữa Trân Châu", icon: "🧋", ingredients: ["Trà thơm", "Sữa tươi", "Trân châu"], bonus: 190 },
];

interface ChefGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

export function ChefGame({ room, quiz, me, sessionToken }: ChefGameProps) {
  const [qIdx, setQIdx] = useState(0);
  const [recipeIdx, setRecipeIdx] = useState(0);
  const [stepInRecipe, setStepInRecipe] = useState(0); // 0, 1, 2
  const [dishesServed, setDishesServed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    dishCompleted?: string;
    ingredientAdded?: string;
    points?: number;
    correctIndex: number;
    explanation?: string;
  } | null>(null);

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];
  const recipe = RECIPES[recipeIdx % RECIPES.length];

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
        clientEventId: generateId("chef"),
      });

      if (res.isCorrect) {
        const addedIng = recipe.ingredients[stepInRecipe];
        const nextStep = stepInRecipe + 1;
        const completedDish = nextStep >= 3;
        const pts = completedDish ? recipe.bonus : 70;

        if (completedDish) {
          sound.victory();
          setDishesServed((d) => d + 1);
          setStepInRecipe(0);
          setRecipeIdx((r) => r + 1);
        } else {
          sound.correct();
          setStepInRecipe(nextStep);
        }

        await backend.awardPoints({
          code: room.code,
          playerId: me.id,
          sessionToken,
          delta: pts,
          eventType: "gold",
          message: completedDish
            ? `${recipe.icon} Đầu bếp ${me.name} vừa ra lò món ${recipe.name} (+${pts} điểm)!`
            : `👨‍🍳 ${me.name} thêm "${addedIng}" cho món ${recipe.name} (+${pts} điểm)`,
        });

        setFeedback({
          isCorrect: true,
          dishCompleted: completedDish ? `${recipe.icon} ${recipe.name}` : undefined,
          ingredientAdded: addedIng,
          points: pts,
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
      {/* Cozy Classroom Kitchen Banner + Active Recipe Progress */}
      <div className="overflow-hidden rounded-3xl border border-amber-300/45 bg-white/95 dark:bg-[#0B1120]/95 shadow-lg">
        <div className="relative">
          <img
            src="/edugame/game09-chef.jpg"
            alt="Đầu Bếp Nhí Siêu Hạng"
            className="w-full h-36 sm:h-44 object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex items-end justify-between p-4 sm:p-5 text-white">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                <ChefHat className="h-3.5 w-3.5" /> Đang nấu: {recipe.icon} {recipe.name}
              </span>
              <div className="text-xs text-white/90 mt-1">
                Thu thập đủ 3 nguyên liệu để hoàn thiện món ăn (+{recipe.bonus} điểm)!
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 backdrop-blur px-3 py-1.5 text-center shrink-0">
              <div className="font-mono text-lg font-black text-amber-300">{dishesServed}</div>
              <div className="text-[10px] font-semibold">Món xong</div>
            </div>
          </div>
        </div>

        <div className="p-4 grid grid-cols-3 gap-2">
          {recipe.ingredients.map((ing, idx) => {
            const done = idx < stepInRecipe;
            return (
              <div
                key={ing}
                className={`rounded-2xl border px-3 py-2 text-center text-xs font-bold flex items-center justify-center gap-1.5 ${
                  done
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-500"
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Utensils className="h-3.5 w-3.5 opacity-50" />}
                <span>{ing}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 sm:p-6 space-y-4 shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
            CÂU {(qIdx % quiz.questions.length) + 1} / {quiz.questions.length}
          </span>
          <span>Điểm bếp trưởng: {me.score} · Chuỗi {me.streak} 🔥</span>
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
                className="w-full min-h-[54px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-3 text-left flex items-center gap-3 hover:border-amber-400 hover:bg-amber-500/10 active:scale-[0.99] transition cursor-pointer"
              >
                <span className="h-8 w-8 shrink-0 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono text-sm font-extrabold flex items-center justify-center">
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
                    ? feedback.dishCompleted
                      ? `Hoàn hảo! Món ${feedback.dishCompleted} đã ra lò (+${feedback.points} điểm)!`
                      : `Chính xác! Đã thêm "${feedback.ingredientAdded}" (+${feedback.points} điểm)!`
                    : `Cháy chảo mất rồi! Đáp án đúng: ${LETTERS[feedback.correctIndex]}. ${currentQuestion.options[feedback.correctIndex]}`}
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
              Nấu tiếp câu sau
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
