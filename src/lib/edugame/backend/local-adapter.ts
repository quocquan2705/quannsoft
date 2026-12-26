import { getLocalQuizById, saveLocalQuiz } from "@/lib/edugame/quiz-storage";
import {
  AnswerLog,
  ChestRewardType,
  LiveEvent,
  Quiz,
  Room,
  RoomPlayer,
  RoomStatus,
  generateId,
  generateRoomCode,
} from "@/lib/edugame/types";
import { GameBackend, RoomSnapshot, RoomSubscriptionHandlers } from "./types";

const ROOMS_KEY = "quannsoft_edugame_rooms_v1";
const PLAYERS_KEY = "quannsoft_edugame_players_v1";
const LOGS_KEY = "quannsoft_edugame_logs_v1";
const QUIZ_SNAPSHOTS_KEY = "quannsoft_edugame_room_quizzes_v1";
const CHANNEL_NAME = "quannsoft_edugame_rt_v1";

type BroadcastMsg =
  | { kind: "room_update"; code: string; room: Room }
  | { kind: "players_update"; code: string; players: RoomPlayer[] }
  | { kind: "live_event"; code: string; event: LiveEvent };

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function broadcast(msg: BroadcastMsg): void {
  if (typeof window === "undefined") return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage(msg);
    ch.close();
  } catch {
    // Fallback handled by storage event
  }
}

function getRoomsMap(): Record<string, Room> {
  return readJson<Record<string, Room>>(ROOMS_KEY, {});
}

function getPlayersByRoom(roomId: string): RoomPlayer[] {
  const all = readJson<Record<string, RoomPlayer[]>>(PLAYERS_KEY, {});
  return all[roomId] ?? [];
}

function savePlayersByRoom(roomId: string, players: RoomPlayer[]): void {
  const all = readJson<Record<string, RoomPlayer[]>>(PLAYERS_KEY, {});
  all[roomId] = players;
  writeJson(PLAYERS_KEY, all);
}

function getLogsByRoom(roomId: string): AnswerLog[] {
  const all = readJson<Record<string, AnswerLog[]>>(LOGS_KEY, {});
  return all[roomId] ?? [];
}

function saveLogsByRoom(roomId: string, logs: AnswerLog[]): void {
  const all = readJson<Record<string, AnswerLog[]>>(LOGS_KEY, {});
  all[roomId] = logs;
  writeJson(LOGS_KEY, all);
}

function getQuizSnapshot(quizId: string): Quiz | null {
  const map = readJson<Record<string, Quiz>>(QUIZ_SNAPSHOTS_KEY, {});
  return map[quizId] ?? getLocalQuizById(quizId) ?? null;
}

function saveQuizSnapshot(quiz: Quiz): void {
  const map = readJson<Record<string, Quiz>>(QUIZ_SNAPSHOTS_KEY, {});
  map[quiz.id] = quiz;
  writeJson(QUIZ_SNAPSHOTS_KEY, map);
  saveLocalQuiz(quiz);
}

export const localAdapter: GameBackend = {
  isCloud: false,

  async createRoom({ quiz, mode, sessionType, durationSec }) {
    saveQuizSnapshot(quiz);
    const rooms = getRoomsMap();
    let code = generateRoomCode();
    while (rooms[code]) code = generateRoomCode();

    const now = new Date().toISOString();
    const room: Room = {
      id: generateId("room"),
      code,
      quizId: quiz.id,
      quizTitle: quiz.title,
      mode,
      sessionType,
      status: sessionType === "homework" ? "playing" : "lobby",
      durationSec,
      hostToken: generateId("host"),
      startedAt: sessionType === "homework" ? now : null,
      endedAt: null,
      createdAt: now,
    };

    rooms[code] = room;
    writeJson(ROOMS_KEY, rooms);
    savePlayersByRoom(room.id, []);
    saveLogsByRoom(room.id, []);
    return room;
  },

  async getRoomSnapshot(code): Promise<RoomSnapshot | null> {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) return null;
    return {
      room,
      quiz: getQuizSnapshot(room.quizId),
      players: getPlayersByRoom(room.id),
      logs: getLogsByRoom(room.id),
    };
  },

  async listRecentRooms(): Promise<Room[]> {
    return Object.values(getRoomsMap()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async joinRoom({ code, name, className, sessionToken }) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) throw new Error(`Không tìm thấy phòng có mã "${clean}".`);

    const quiz = getQuizSnapshot(room.quizId);
    if (!quiz) throw new Error("Không tìm thấy bộ câu hỏi của phòng này.");

    const players = getPlayersByRoom(room.id);
    const existing = players.find((p) => p.sessionToken === sessionToken);
    if (existing) {
      if (existing.isKicked) {
        throw new Error("Bạn đã bị giáo viên mời khỏi phòng này.");
      }
      return { room, player: existing, quiz };
    }

    if (room.status === "ended") {
      throw new Error("Phòng chơi này đã kết thúc.");
    }

    const now = new Date().toISOString();
    const player: RoomPlayer = {
      id: generateId("pl"),
      roomId: room.id,
      sessionToken,
      name: name.trim().slice(0, 40),
      className: className.trim().slice(0, 20),
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      streak: 0,
      isKicked: false,
      status: "active",
      joinedAt: now,
      updatedAt: now,
    };

    const nextPlayers = [...players, player];
    savePlayersByRoom(room.id, nextPlayers);
    broadcast({ kind: "players_update", code: clean, players: nextPlayers });

    const joinEvent: LiveEvent = {
      id: generateId("ev"),
      roomCode: clean,
      type: "join",
      actorName: player.name,
      actorClass: player.className,
      message: `${player.name}${player.className ? ` (${player.className})` : ""} đã vào phòng`,
      timestamp: now,
    };
    broadcast({ kind: "live_event", code: clean, event: joinEvent });

    return { room, player, quiz };
  },

  async updateRoomStatus(code: string, status: RoomStatus, hostToken: string) {
    const clean = code.trim().toUpperCase();
    const rooms = getRoomsMap();
    const room = rooms[clean];
    if (!room) throw new Error("Không tìm thấy phòng.");
    if (room.hostToken && room.hostToken !== hostToken) {
      throw new Error("Bạn không có quyền điều khiển phòng này.");
    }

    const now = new Date().toISOString();
    const nextRoom: Room = {
      ...room,
      status,
      startedAt: status === "playing" && !room.startedAt ? now : room.startedAt,
      endedAt: status === "ended" ? now : room.endedAt,
    };
    rooms[clean] = nextRoom;
    writeJson(ROOMS_KEY, rooms);
    broadcast({ kind: "room_update", code: clean, room: nextRoom });
    return nextRoom;
  },

  async kickPlayer(code: string, playerId: string, hostToken: string) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) return;
    if (room.hostToken && room.hostToken !== hostToken) {
      throw new Error("Không có quyền kích học sinh.");
    }
    const players = getPlayersByRoom(room.id);
    const kicked = players.find((p) => p.id === playerId);
    const nextPlayers = players.map((p) =>
      p.id === playerId ? { ...p, isKicked: true, updatedAt: new Date().toISOString() } : p
    );
    savePlayersByRoom(room.id, nextPlayers);
    broadcast({ kind: "players_update", code: clean, players: nextPlayers });

    if (kicked) {
      broadcast({
        kind: "live_event",
        code: clean,
        event: {
          id: generateId("ev"),
          roomCode: clean,
          type: "kick",
          actorName: kicked.name,
          message: `Giáo viên đã mời ${kicked.name} khỏi phòng`,
          timestamp: new Date().toISOString(),
        },
      });
    }
  },

  async submitAnswer({ code, playerId, sessionToken, questionId, selectedIndex, clientEventId }) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) throw new Error("Không tìm thấy phòng.");
    if (room.sessionType === "live" && room.status !== "playing") {
      throw new Error("Trò chơi đang tạm dừng hoặc chưa bắt đầu.");
    }

    const quiz = getQuizSnapshot(room.quizId);
    const question = quiz?.questions.find((q) => q.id === questionId);
    if (!question) throw new Error("Câu hỏi không hợp lệ.");

    const players = getPlayersByRoom(room.id);
    const player = players.find(
      (p) => p.id === playerId && p.sessionToken === sessionToken && !p.isKicked
    );
    if (!player) throw new Error("Phiên học sinh không hợp lệ.");

    const logs = getLogsByRoom(room.id);
    const isCorrect = selectedIndex === question.correctIndex;
    const now = new Date().toISOString();

    if (!logs.some((l) => l.clientEventId === clientEventId)) {
      const log: AnswerLog = {
        id: generateId("log"),
        roomId: room.id,
        playerId: player.id,
        questionId,
        selectedIndex,
        isCorrect,
        pointsDelta: 0,
        clientEventId,
        createdAt: now,
      };
      saveLogsByRoom(room.id, [...logs, log]);

      const updatedPlayer: RoomPlayer = {
        ...player,
        correctCount: player.correctCount + (isCorrect ? 1 : 0),
        wrongCount: player.wrongCount + (isCorrect ? 0 : 1),
        streak: isCorrect ? player.streak + 1 : 0,
        updatedAt: now,
      };
      const nextPlayers = players.map((p) => (p.id === player.id ? updatedPlayer : p));
      savePlayersByRoom(room.id, nextPlayers);
      broadcast({ kind: "players_update", code: clean, players: nextPlayers });

      return {
        isCorrect,
        correctIndex: question.correctIndex,
        explanation: question.explanation,
        player: updatedPlayer,
      };
    }

    return {
      isCorrect,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      player,
    };
  },

  async applyChestReward({ code, playerId, sessionToken, rewardType, targetPlayerId }) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) throw new Error("Không tìm thấy phòng.");

    const players = getPlayersByRoom(room.id);
    const actor = players.find(
      (p) => p.id === playerId && p.sessionToken === sessionToken && !p.isKicked
    );
    if (!actor) throw new Error("Phiên học sinh không hợp lệ.");

    const now = new Date().toISOString();
    let pointsDelta = 0;
    let nextActor = { ...actor, updatedAt: now };
    let nextTarget: RoomPlayer | undefined;
    let message = "";

    const target = targetPlayerId
      ? players.find((p) => p.id === targetPlayerId && !p.isKicked && p.id !== actor.id)
      : undefined;

    if (rewardType === "gold") {
      pointsDelta = 100 + Math.floor(Math.random() * 5) * 50; // 100..300
      nextActor.score += pointsDelta;
      message = `${actor.name} mở rương vàng nhận +${pointsDelta} điểm!`;
    } else if (rewardType === "double") {
      pointsDelta = Math.max(200, Math.min(actor.score, 600));
      nextActor.score += pointsDelta;
      message = `🔥 ${actor.name} mở Rương Nhân Đôi (+${pointsDelta} điểm)!`;
    } else if (rewardType === "rare") {
      pointsDelta = 500;
      nextActor.score += pointsDelta;
      message = `💎 ${actor.name} tìm thấy Kho Báu Hiếm (+500 điểm)!`;
    } else if (rewardType === "steal" && target) {
      pointsDelta = Math.max(50, Math.min(Math.floor(target.score * 0.2), target.score));
      nextTarget = { ...target, score: Math.max(0, target.score - pointsDelta), updatedAt: now };
      nextActor.score += pointsDelta;
      message = `⚡ LẬT KÈO! ${actor.name} vừa lấy ${pointsDelta} điểm từ ${target.name}!`;
    } else if (rewardType === "swap" && target) {
      pointsDelta = target.score - actor.score;
      nextTarget = { ...target, score: actor.score, updatedAt: now };
      nextActor.score = target.score;
      message = `🔄 ĐẢO CHIỀU! ${actor.name} vừa hoán đổi điểm với ${target.name}!`;
    } else {
      pointsDelta = 150;
      nextActor.score += pointsDelta;
      message = `${actor.name} mở rương nhận +150 điểm!`;
    }

    const nextPlayers = players.map((p) => {
      if (p.id === nextActor.id) return nextActor;
      if (nextTarget && p.id === nextTarget.id) return nextTarget;
      return p;
    });
    savePlayersByRoom(room.id, nextPlayers);
    broadcast({ kind: "players_update", code: clean, players: nextPlayers });

    const eventType: LiveEvent["type"] =
      rewardType === "steal"
        ? "steal"
        : rewardType === "swap"
          ? "swap"
          : rewardType === "double"
            ? "double"
            : "gold";

    const event: LiveEvent = {
      id: generateId("ev"),
      roomCode: clean,
      type: eventType,
      actorName: actor.name,
      actorClass: actor.className,
      targetName: target?.name,
      pointsDelta,
      message,
      timestamp: now,
    };
    broadcast({ kind: "live_event", code: clean, event });

    return { player: nextActor, targetPlayer: nextTarget, pointsDelta, event };
  },

  async awardPoints({ code, playerId, sessionToken, delta, eventType, message }) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) throw new Error("Không tìm thấy phòng.");

    const players = getPlayersByRoom(room.id);
    const actor = players.find(
      (p) => p.id === playerId && p.sessionToken === sessionToken && !p.isKicked
    );
    if (!actor) throw new Error("Phiên học sinh không hợp lệ.");

    const safeDelta = Math.max(0, Math.min(Math.round(delta), 600));
    const now = new Date().toISOString();
    const updated: RoomPlayer = {
      ...actor,
      score: actor.score + safeDelta,
      updatedAt: now,
    };
    const nextPlayers = players.map((p) => (p.id === actor.id ? updated : p));
    savePlayersByRoom(room.id, nextPlayers);
    broadcast({ kind: "players_update", code: clean, players: nextPlayers });

    const event: LiveEvent = {
      id: generateId("ev"),
      roomCode: clean,
      type: eventType,
      actorName: actor.name,
      actorClass: actor.className,
      pointsDelta: safeDelta,
      message,
      timestamp: now,
    };
    broadcast({ kind: "live_event", code: clean, event });
    return { player: updated, event };
  },

  async submitHomeworkFinish({ code, playerId, sessionToken, score }) {
    const clean = code.trim().toUpperCase();
    const room = getRoomsMap()[clean];
    if (!room) throw new Error("Không tìm thấy phòng.");

    const players = getPlayersByRoom(room.id);
    const actor = players.find(
      (p) => p.id === playerId && p.sessionToken === sessionToken && !p.isKicked
    );
    if (!actor) throw new Error("Phiên học sinh không hợp lệ.");

    const now = new Date().toISOString();
    const updated: RoomPlayer = {
      ...actor,
      score: Math.max(actor.score, Math.min(score, 50000)),
      status: "finished",
      updatedAt: now,
    };
    const nextPlayers = players.map((p) => (p.id === actor.id ? updated : p));
    savePlayersByRoom(room.id, nextPlayers);
    broadcast({ kind: "players_update", code: clean, players: nextPlayers });
    broadcast({
      kind: "live_event",
      code: clean,
      event: {
        id: generateId("ev"),
        roomCode: clean,
        type: "finish",
        actorName: actor.name,
        actorClass: actor.className,
        pointsDelta: updated.score,
        message: `🏆 ${actor.name} đã hoàn thành bài với ${updated.score} điểm!`,
        timestamp: now,
      },
    });
    return updated;
  },

  subscribeRoom(code: string, handlers: RoomSubscriptionHandlers) {
    const clean = code.trim().toUpperCase();
    handlers.onConnectionChange?.("connected");

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = (ev: MessageEvent<BroadcastMsg>) => {
        const msg = ev.data;
        if (!msg || msg.code !== clean) return;
        if (msg.kind === "room_update") handlers.onRoom?.(msg.room);
        if (msg.kind === "players_update") handlers.onPlayers?.(msg.players);
        if (msg.kind === "live_event") handlers.onEvent?.(msg.event);
      };
    } catch {
      // BroadcastChannel unavailable
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === ROOMS_KEY) {
        const room = getRoomsMap()[clean];
        if (room) handlers.onRoom?.(room);
      } else if (e.key === PLAYERS_KEY) {
        const room = getRoomsMap()[clean];
        if (room) handlers.onPlayers?.(getPlayersByRoom(room.id));
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      ch?.close();
      window.removeEventListener("storage", onStorage);
    };
  },
};
