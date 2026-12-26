import {
  AnswerLog,
  ChestRewardType,
  GameMode,
  LiveEvent,
  Quiz,
  Room,
  RoomPlayer,
  RoomStatus,
  SessionType,
} from "@/lib/edugame/types";

export interface RoomSnapshot {
  room: Room;
  quiz: Quiz | null;
  players: RoomPlayer[];
  logs: AnswerLog[];
}

export interface RoomSubscriptionHandlers {
  onRoom?: (room: Room) => void;
  onPlayers?: (players: RoomPlayer[]) => void;
  onEvent?: (event: LiveEvent) => void;
  onConnectionChange?: (state: "connected" | "reconnecting") => void;
}

export interface GameBackend {
  readonly isCloud: boolean;
  createRoom(input: {
    quiz: Quiz;
    mode: GameMode;
    sessionType: SessionType;
    durationSec: number;
  }): Promise<Room>;
  getRoomSnapshot(code: string): Promise<RoomSnapshot | null>;
  listRecentRooms(): Promise<Room[]>;
  joinRoom(input: {
    code: string;
    name: string;
    className: string;
    sessionToken: string;
  }): Promise<{ room: Room; player: RoomPlayer; quiz: Quiz }>;
  updateRoomStatus(code: string, status: RoomStatus, hostToken: string): Promise<Room>;
  kickPlayer(code: string, playerId: string, hostToken: string): Promise<void>;
  submitAnswer(input: {
    code: string;
    playerId: string;
    sessionToken: string;
    questionId: string;
    selectedIndex: number;
    clientEventId: string;
  }): Promise<{
    isCorrect: boolean;
    correctIndex: number;
    explanation?: string;
    player: RoomPlayer;
  }>;
  applyChestReward(input: {
    code: string;
    playerId: string;
    sessionToken: string;
    rewardType: ChestRewardType;
    targetPlayerId?: string;
  }): Promise<{
    player: RoomPlayer;
    targetPlayer?: RoomPlayer;
    pointsDelta: number;
    event: LiveEvent;
  }>;
  awardPoints(input: {
    code: string;
    playerId: string;
    sessionToken: string;
    delta: number;
    eventType: LiveEvent["type"];
    message: string;
  }): Promise<{
    player: RoomPlayer;
    event: LiveEvent;
  }>;
  submitHomeworkFinish(input: {
    code: string;
    playerId: string;
    sessionToken: string;
    score: number;
  }): Promise<RoomPlayer>;
  subscribeRoom(code: string, handlers: RoomSubscriptionHandlers): () => void;
}
