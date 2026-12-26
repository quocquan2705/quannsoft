export type GameMode =
  | "treasure"
  | "tower"
  | "race"
  | "tugofwar"
  | "millionaire"
  | "fishing"
  | "farm"
  | "mountain"
  | "chef"
  | "balloon"
  | "stacker"
  | "starcatcher"
  | "puzzle"
  | "dragonboat"
  | "balloonpop"
  | "library";

export type SessionType = "live" | "homework";
export type RoomStatus = "lobby" | "playing" | "paused" | "ended";

export interface GameModeMeta {
  id: GameMode;
  order: number;
  name: string;
  shortDesc: string;
  unit: string;
  supportsLive: boolean;
  supportsHomework: boolean;
  isTeam?: boolean;
  badge: string;
  art: string;
}

export const GAME_MODES: Record<GameMode, GameModeMeta> = {
  treasure: {
    id: "treasure",
    order: 1,
    name: "Đào Kho Báu",
    shortDesc: "Trả lời đúng → mở 1 trong 3 rương cộng điểm, x2 hoặc lật kèo lấy/tráo điểm.",
    unit: "điểm",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime & Cá nhân",
    art: "/edugame/explorer-chest.jpg",
  },
  tower: {
    id: "tower",
    order: 2,
    name: "Thủ Thành Tri Thức",
    shortDesc: "Trả lời đúng kiếm vàng đặt & nâng cấp 3 loại tháp chặn 5 đợt quái vật.",
    unit: "điểm",
    supportsLive: false,
    supportsHomework: true,
    badge: "Giao bài về nhà",
    art: "/edugame/tower-vs-bug.jpg",
  },
  race: {
    id: "race",
    order: 3,
    name: "Đua Phi Thuyền Tốc Độ",
    shortDesc: "Trả lời nhanh để tăng tốc phi thuyền trên đường đua chiếu máy chiếu realtime.",
    unit: "m",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime Đường đua",
    art: "/edugame/spaceship-race.jpg",
  },
  tugofwar: {
    id: "tugofwar",
    order: 4,
    name: "Kéo Co Đồng Đội",
    shortDesc: "Cả lớp chia 2 đội Xanh vs Đỏ — mỗi câu đúng kéo dây thừng về phía đội mình!",
    unit: "lực",
    supportsLive: true,
    supportsHomework: false,
    isTeam: true,
    badge: "Realtime 2 Đội",
    art: "/edugame/tugofwar-teams.jpg",
  },
  millionaire: {
    id: "millionaire",
    order: 5,
    name: "Ai Là Triệu Phú",
    shortDesc: "Vượt bậc thang mốc thưởng với 3 quyền trợ giúp: 50:50, Gợi ý và Đổi câu hỏi.",
    unit: "điểm",
    supportsLive: false,
    supportsHomework: true,
    badge: "Giao bài & Cá nhân",
    art: "/edugame/millionaire-stage.jpg",
  },
  fishing: {
    id: "fishing",
    order: 6,
    name: "Câu Cá Kho Báu",
    shortDesc: "Trả lời đúng → thả cần câu cá vàng, cá mập, rương chìm — xếp hạng theo tổng kg!",
    unit: "kg",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime & Cá nhân",
    art: "/edugame/fishing-boat.jpg",
  },
  farm: {
    id: "farm",
    order: 7,
    name: "Nông Trại Tri Thức",
    shortDesc: "Gieo hạt & chăm vườn trường qua 4 giai đoạn lớn lên rồi thu hoạch trái ngọt.",
    unit: "điểm",
    supportsLive: false,
    supportsHomework: true,
    badge: "Giao bài & Cá nhân",
    art: "/edugame/game07-farm.jpg",
  },
  mountain: {
    id: "mountain",
    order: 8,
    name: "Leo Núi Đỉnh Tri Thức",
    shortDesc: "Học sinh đeo ba lô leo qua 5 trạm cắm trại lên đỉnh núi 1.000m trực tiếp trên máy chiếu.",
    unit: "m",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime Leo núi",
    art: "/edugame/game08-mountain.jpg",
  },
  chef: {
    id: "chef",
    order: 9,
    name: "Đầu Bếp Nhí Siêu Hạng",
    shortDesc: "Trả lời đúng thu thập nguyên liệu tươi ngon hoàn thiện Phở, Bánh mì & Bánh kem.",
    unit: "điểm",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime & Cá nhân",
    art: "/edugame/game09-chef.jpg",
  },
  balloon: {
    id: "balloon",
    order: 10,
    name: "Bay Khinh Khí Cầu",
    shortDesc: "Bơm hơi ấm đưa khinh khí cầu pastel bay vượt tầng mây cầu vồng trên máy chiếu.",
    unit: "m",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime Bầu trời",
    art: "/edugame/game10-balloon.jpg",
  },
  stacker: {
    id: "stacker",
    order: 11,
    name: "Xây Tháp Khối Gỗ",
    shortDesc: "Đội mũ kỹ sư xếp chồng tầng khối gỗ pastel cao vút — chuỗi đúng nhận tầng vàng x2!",
    unit: "tầng",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime & Cá nhân",
    art: "/edugame/game11-stacker.jpg",
  },
  starcatcher: {
    id: "starcatcher",
    order: 12,
    name: "Săn Sao Đêm Trăng",
    shortDesc: "Cầm vợt ánh sáng bắt Sao Bạc, Sao Vàng và Sao Chổi Cầu Vồng vào lọ ước mơ.",
    unit: "sao",
    supportsLive: false,
    supportsHomework: true,
    badge: "Giao bài & Cá nhân",
    art: "/edugame/game12-starcatcher.jpg",
  },
  puzzle: {
    id: "puzzle",
    order: 13,
    name: "Mở Tranh Bí Ẩn",
    shortDesc: "Mỗi câu trả lời đúng lật mở 1 trong 9 mảnh ghép ẩn giấu bức tranh sân trường rực rỡ.",
    unit: "điểm",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime & Cá nhân",
    art: "/edugame/game13-puzzle.jpg",
  },
  dragonboat: {
    id: "dragonboat",
    order: 14,
    name: "Đua Thuyền Rồng",
    shortDesc: "Cả lớp chia 2 đội Xanh vs Vàng cùng chèo thuyền rồng vượt sóng trên màn hình máy chiếu!",
    unit: "m",
    supportsLive: true,
    supportsHomework: false,
    isTeam: true,
    badge: "Realtime 2 Đội",
    art: "/edugame/game14-dragonboat.jpg",
  },
  balloonpop: {
    id: "balloonpop",
    order: 15,
    name: "Bắt Bóng Lễ Hội",
    shortDesc: "Chọn đập 1 trong 3 quả bóng bay lễ hội sân trường săn điểm thưởng & nhân đôi vui nhộn.",
    unit: "điểm",
    supportsLive: true,
    supportsHomework: true,
    badge: "Realtime Lễ hội",
    art: "/edugame/game15-balloonpop.jpg",
  },
  library: {
    id: "library",
    order: 16,
    name: "Thư Viện Thần Kỳ",
    shortDesc: "Cùng thủ thư nhí và chú cú nhỏ thu thập những cuốn sách bay lơ lửng xếp đầy kệ sáng.",
    unit: "điểm",
    supportsLive: false,
    supportsHomework: true,
    badge: "Giao bài & Cá nhân",
    art: "/edugame/game16-library.jpg",
  },
};

export const ALL_GAME_MODES: GameModeMeta[] = Object.values(GAME_MODES).sort(
  (a, b) => a.order - b.order
);

export const LIVE_GAME_MODES: GameModeMeta[] = ALL_GAME_MODES.filter((m) => m.supportsLive);
export const HOMEWORK_GAME_MODES: GameModeMeta[] = ALL_GAME_MODES.filter((m) => m.supportsHomework);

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
  type:
    | "join"
    | "kick"
    | "steal"
    | "swap"
    | "double"
    | "gold"
    | "status"
    | "finish"
    | "boost"
    | "catch"
    | "pull";
  actorName: string;
  actorClass?: string;
  targetName?: string;
  pointsDelta?: number;
  message: string;
  timestamp: string;
}

export function getPlayerTeam(player: RoomPlayer, allPlayers: RoomPlayer[]): "blue" | "red" {
  const ordered = [...allPlayers]
    .filter((p) => !p.isKicked)
    .sort((a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.id.localeCompare(b.id));
  const idx = ordered.findIndex((p) => p.id === player.id);
  return (idx >= 0 ? idx : 0) % 2 === 0 ? "blue" : "red";
}

export function generateId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
