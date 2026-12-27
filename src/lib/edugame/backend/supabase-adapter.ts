import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { getTeacherToken } from "@/lib/edugame/quiz-storage";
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

let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    client = createClient(url, key, {
      realtime: { params: { eventsPerSecond: 20 } },
    });
  }
  return client;
}

function mapRoom(row: Record<string, unknown>): Room {
  return {
    id: String(row.id),
    code: String(row.code),
    quizId: String(row.quiz_id),
    quizTitle: String(row.quiz_title),
    mode: row.mode as Room["mode"],
    sessionType: row.session_type as Room["sessionType"],
    status: row.status as RoomStatus,
    durationSec: Number(row.duration_sec ?? 300),
    hostToken: row.host_token ? String(row.host_token) : undefined,
    startedAt: row.started_at ? String(row.started_at) : null,
    endedAt: row.ended_at ? String(row.ended_at) : null,
    createdAt: String(row.created_at),
  };
}

function mapPlayer(row: Record<string, unknown>): RoomPlayer {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    sessionToken: row.session_token ? String(row.session_token) : undefined,
    name: String(row.name),
    className: String(row.class_name ?? ""),
    score: Number(row.score ?? 0),
    correctCount: Number(row.correct_count ?? 0),
    wrongCount: Number(row.wrong_count ?? 0),
    streak: Number(row.streak ?? 0),
    isKicked: Boolean(row.is_kicked),
    status: (row.status as RoomPlayer["status"]) ?? "active",
    joinedAt: String(row.joined_at),
    updatedAt: String(row.updated_at),
  };
}

function mapLog(row: Record<string, unknown>): AnswerLog {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    playerId: String(row.player_id),
    questionId: String(row.question_id),
    selectedIndex: Number(row.selected_index),
    isCorrect: Boolean(row.is_correct),
    pointsDelta: Number(row.points_delta ?? 0),
    clientEventId: String(row.client_event_id),
    createdAt: String(row.created_at),
  };
}

async function broadcastToRoom(code: string, event: string, payload: Record<string, unknown>) {
  const sb = getClient();
  const ch = sb.channel(`room:${code.toUpperCase()}`);
  await ch.send({ type: "broadcast", event, payload });
}

export const supabaseAdapter: GameBackend = {
  isCloud: true,

  async createRoom({ quiz, mode, sessionType, durationSec }) {
    const sb = getClient();
    const { error: quizErr } = await sb.rpc("upsert_quiz", {
      p_id: quiz.id,
      p_title: quiz.title,
      p_subject: quiz.subject,
      p_description: quiz.description,
      p_teacher_token: getTeacherToken(),
      p_questions: quiz.questions,
      p_is_sample: Boolean(quiz.isSample),
    });
    if (quizErr) throw new Error(quizErr.message || "Không thể lưu bộ câu hỏi trên Supabase.");

    const id = generateId("room");
    const code = generateRoomCode();
    const hostToken = generateId("host");
    const now = new Date().toISOString();
    const status: RoomStatus = sessionType === "homework" ? "playing" : "lobby";
    const startedAt = sessionType === "homework" ? now : null;

    const { error } = await sb.from("rooms").insert({
      id,
      code,
      quiz_id: quiz.id,
      quiz_title: quiz.title,
      mode,
      session_type: sessionType,
      status,
      duration_sec: durationSec,
      host_token: hostToken,
      started_at: startedAt,
    });

    if (error) throw new Error(error.message || "Không thể tạo phòng trên Supabase.");
    return {
      id,
      code,
      quizId: quiz.id,
      quizTitle: quiz.title,
      mode,
      sessionType,
      status,
      durationSec,
      hostToken,
      startedAt,
      endedAt: null,
      createdAt: now,
    };
  },

  async getRoomSnapshot(code): Promise<RoomSnapshot | null> {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data: roomRow } = await sb
      .from("rooms_public")
      .select("*")
      .eq("code", clean)
      .maybeSingle();
    if (!roomRow) return null;
    const room = mapRoom(roomRow);

    const [{ data: quizRow }, { data: playerRows }, { data: logRows }] = await Promise.all([
      sb.from("quizzes").select("*").eq("id", room.quizId).maybeSingle(),
      sb
        .from("room_players_public")
        .select("*")
        .eq("room_id", room.id)
        .order("score", { ascending: false }),
      sb.from("answer_logs").select("*").eq("room_id", room.id),
    ]);

    const quiz: Quiz | null = quizRow
      ? {
          id: String(quizRow.id),
          title: String(quizRow.title),
          subject: String(quizRow.subject),
          description: String(quizRow.description ?? ""),
          questions: quizRow.questions as Quiz["questions"],
          isSample: Boolean(quizRow.is_sample),
          createdAt: String(quizRow.created_at),
          updatedAt: String(quizRow.updated_at),
        }
      : null;

    return {
      room,
      quiz,
      players: (playerRows ?? []).map((r) => mapPlayer(r as Record<string, unknown>)),
      logs: (logRows ?? []).map((r) => mapLog(r as Record<string, unknown>)),
    };
  },

  async listRecentRooms(): Promise<Room[]> {
    const sb = getClient();
    const { data } = await sb
      .from("rooms_public")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    return (data ?? []).map((r) => mapRoom(r as Record<string, unknown>));
  },

  async joinRoom({ code, name, className, sessionToken }) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data: playerRow, error } = await sb.rpc("join_room", {
      p_code: clean,
      p_name: name,
      p_class_name: className,
      p_session_token: sessionToken,
    });
    if (error || !playerRow) throw new Error(error?.message || "Không thể vào phòng.");

    const snap = await this.getRoomSnapshot(clean);
    if (!snap || !snap.quiz) throw new Error("Không tải được dữ liệu phòng.");

    const player = mapPlayer(playerRow as Record<string, unknown>);
    await broadcastToRoom(clean, "players_refresh", {});
    await broadcastToRoom(clean, "live_event", {
      id: generateId("ev"),
      roomCode: clean,
      type: "join",
      actorName: player.name,
      actorClass: player.className,
      message: `${player.name}${player.className ? ` (${player.className})` : ""} đã vào phòng`,
      timestamp: new Date().toISOString(),
    });

    return { room: snap.room, player, quiz: snap.quiz };
  },

  async updateRoomStatus(code: string, status: RoomStatus, hostToken: string) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data, error } = await sb.rpc("update_room_status", {
      p_code: clean,
      p_status: status,
      p_host_token: hostToken,
    });
    if (error || !data) throw new Error(error?.message || "Không cập nhật được trạng thái phòng.");
    const room = mapRoom(data as Record<string, unknown>);
    const { hostToken: _omitted, ...publicRoom } = room;
    void _omitted;
    await broadcastToRoom(clean, "room_update", { room: publicRoom });
    return room;
  },

  async kickPlayer(code: string, playerId: string, hostToken: string) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { error } = await sb.rpc("kick_player", {
      p_code: clean,
      p_player_id: playerId,
      p_host_token: hostToken,
    });
    if (error) throw new Error(error.message);
    await broadcastToRoom(clean, "players_refresh", {});
  },

  async submitAnswer({ code, playerId, sessionToken, questionId, selectedIndex, clientEventId }) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data, error } = await sb.rpc("submit_game_answer", {
      p_code: clean,
      p_player_id: playerId,
      p_session_token: sessionToken,
      p_question_id: questionId,
      p_selected_index: selectedIndex,
      p_client_event_id: clientEventId,
    });
    if (error || !data) throw new Error(error?.message || "Không thể gửi câu trả lời.");
    const parsed = data as {
      isCorrect: boolean;
      correctIndex: number;
      explanation?: string;
      player: Record<string, unknown>;
    };
    await broadcastToRoom(clean, "players_refresh", {});
    return {
      isCorrect: parsed.isCorrect,
      correctIndex: parsed.correctIndex,
      explanation: parsed.explanation,
      player: mapPlayer(parsed.player),
    };
  },

  async applyChestReward({ code, playerId, sessionToken, rewardType, targetPlayerId }) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data, error } = await sb.rpc("resolve_treasure_chest", {
      p_code: clean,
      p_player_id: playerId,
      p_session_token: sessionToken,
      p_reward_type: rewardType,
      p_target_player_id: targetPlayerId ?? null,
    });
    if (error || !data) throw new Error(error?.message || "Không thể mở rương.");
    const parsed = data as {
      pointsDelta: number;
      player: Record<string, unknown>;
      targetPlayer?: Record<string, unknown> | null;
    };

    const player = mapPlayer(parsed.player);
    const targetPlayer = parsed.targetPlayer ? mapPlayer(parsed.targetPlayer) : undefined;
    const message =
      rewardType === "steal" && targetPlayer
        ? `⚡ LẬT KÈO! ${player.name} vừa lấy ${parsed.pointsDelta} điểm từ ${targetPlayer.name}!`
        : rewardType === "swap" && targetPlayer
          ? `🔄 ĐẢO CHIỀU! ${player.name} vừa hoán đổi điểm với ${targetPlayer.name}!`
          : rewardType === "double"
            ? `🔥 ${player.name} mở Rương Nhân Đôi (+${parsed.pointsDelta} điểm)!`
            : `${player.name} mở rương nhận +${parsed.pointsDelta} điểm!`;

    const event: LiveEvent = {
      id: generateId("ev"),
      roomCode: clean,
      type:
        rewardType === "steal"
          ? "steal"
          : rewardType === "swap"
            ? "swap"
            : rewardType === "double"
              ? "double"
              : "gold",
      actorName: player.name,
      actorClass: player.className,
      targetName: targetPlayer?.name,
      pointsDelta: parsed.pointsDelta,
      message,
      timestamp: new Date().toISOString(),
    };

    await broadcastToRoom(clean, "players_refresh", {});
    await broadcastToRoom(clean, "live_event", event as unknown as Record<string, unknown>);
    return { player, targetPlayer, pointsDelta: parsed.pointsDelta, event };
  },

  async awardPoints({ code, playerId, sessionToken, delta, eventType, message }) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const safeDelta = Math.max(0, Math.min(Math.round(delta), 600));
    const { data, error } = await sb.rpc("award_game_points", {
      p_code: clean,
      p_player_id: playerId,
      p_session_token: sessionToken,
      p_delta: safeDelta,
    });
    if (error || !data) throw new Error(error?.message || "Không thể cộng điểm.");
    const player = mapPlayer(data as Record<string, unknown>);
    const event: LiveEvent = {
      id: generateId("ev"),
      roomCode: clean,
      type: eventType,
      actorName: player.name,
      actorClass: player.className,
      pointsDelta: safeDelta,
      message,
      timestamp: new Date().toISOString(),
    };
    await broadcastToRoom(clean, "players_refresh", {});
    await broadcastToRoom(clean, "live_event", event as unknown as Record<string, unknown>);
    return { player, event };
  },

  async submitHomeworkFinish({ code, playerId, sessionToken, score }) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const { data, error } = await sb.rpc("submit_homework_finish", {
      p_code: clean,
      p_player_id: playerId,
      p_session_token: sessionToken,
      p_score: score,
    });
    if (error || !data) throw new Error(error?.message || "Không thể nộp bài.");
    await broadcastToRoom(clean, "players_refresh", {});
    return mapPlayer(data as Record<string, unknown>);
  },

  subscribeRoom(code: string, handlers: RoomSubscriptionHandlers) {
    const sb = getClient();
    const clean = code.trim().toUpperCase();
    const channel = sb.channel(`room:${clean}`);

    const refreshPlayers = async () => {
      const snap = await this.getRoomSnapshot(clean);
      if (snap) {
        handlers.onRoom?.(snap.room);
        handlers.onPlayers?.(snap.players);
      }
    };

    channel
      .on("broadcast", { event: "room_update" }, ({ payload }) => {
        if (payload?.room) handlers.onRoom?.(payload.room as Room);
      })
      .on("broadcast", { event: "players_refresh" }, () => {
        void refreshPlayers();
      })
      .on("broadcast", { event: "live_event" }, ({ payload }) => {
        if (payload) handlers.onEvent?.(payload as LiveEvent);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          handlers.onConnectionChange?.("connected");
          void refreshPlayers();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          handlers.onConnectionChange?.("reconnecting");
        }
      });

    return () => {
      void sb.removeChannel(channel);
    };
  },
};
