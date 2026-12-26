export type GameMode = "treasure" | "tower";
export type SessionType = "live" | "homework";
export type RoomStatus = "lobby" | "playing" | "paused" | "ended";

export interface Question {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation?: string;
  timeLimitSec?: number;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  description: string;
  questions: Question[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Room {
  id: string;
  code: string;
  quizId: string;
  quizTitle: string;
  mode: GameMode;
  sessionType: SessionType;
  status: RoomStatus;
  durationSec: number;
  hostToken?: string;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

export interface RoomPlayer {
  id: string;
  roomId: string;
  sessionToken?: string;
  name: string;
  className: string;
  score: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  isKicked: boolean;
  status: "active" | "finished";
  joinedAt: string;
  updatedAt: string;
}

export interface AnswerLog {
  id: string;
  roomId: string;
  playerId: string;
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  pointsDelta: number;
  clientEventId: string;
  createdAt: string;
}

export type ChestRewardType = "gold" | "double" | "steal" | "swap" | "rare";

export interface LiveEvent {
  id: string;
  roomCode: string;
  type: "join" | "kick" | "steal" | "swap" | "double" | "gold" | "status" | "finish";
  actorName: string;
  actorClass?: string;
  targetName?: string;
  pointsDelta?: number;
  message: string;
  timestamp: string;
}

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function generateRoomCode(): string {
  // Exclude ambiguous characters (0, O, 1, I) for classroom projector readability
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
