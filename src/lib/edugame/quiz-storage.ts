import { SAMPLE_QUIZZES } from "./sample-quizzes";
import { Quiz, generateId } from "./types";

const QUIZZES_KEY = "quannsoft_edugame_quizzes_v1";
const TEACHER_TOKEN_KEY = "quannsoft_edugame_teacher_token_v1";

export function getTeacherToken(): string {
  if (typeof window === "undefined") return "ssr";
  let token = window.localStorage.getItem(TEACHER_TOKEN_KEY);
  if (!token) {
    token = generateId("teacher");
    window.localStorage.setItem(TEACHER_TOKEN_KEY, token);
  }
  return token;
}

export function loadLocalQuizzes(): Quiz[] {
  if (typeof window === "undefined") return SAMPLE_QUIZZES;
  const raw = window.localStorage.getItem(QUIZZES_KEY);
  if (!raw) {
    window.localStorage.setItem(QUIZZES_KEY, JSON.stringify(SAMPLE_QUIZZES));
    return SAMPLE_QUIZZES;
  }
  try {
    const parsed = JSON.parse(raw) as Quiz[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(QUIZZES_KEY, JSON.stringify(SAMPLE_QUIZZES));
      return SAMPLE_QUIZZES;
    }
    return parsed;
  } catch {
    return SAMPLE_QUIZZES;
  }
}

export function saveLocalQuiz(quiz: Quiz): Quiz[] {
  const current = loadLocalQuizzes();
  const idx = current.findIndex((q) => q.id === quiz.id);
  const nextQuiz: Quiz = {
    ...quiz,
    updatedAt: new Date().toISOString(),
  };
  const updated =
    idx >= 0 ? current.map((q) => (q.id === quiz.id ? nextQuiz : q)) : [nextQuiz, ...current];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(QUIZZES_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function deleteLocalQuiz(quizId: string): Quiz[] {
  const current = loadLocalQuizzes();
  const updated = current.filter((q) => q.id !== quizId);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(QUIZZES_KEY, JSON.stringify(updated));
  }
  return updated;
}

export function getLocalQuizById(quizId: string): Quiz | undefined {
  return loadLocalQuizzes().find((q) => q.id === quizId);
}
