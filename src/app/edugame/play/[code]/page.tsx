"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, PauseCircle, Trophy, Wifi } from "lucide-react";
import { backend, getStudentSessionToken } from "@/lib/edugame/backend";
import { GAME_MODES, Quiz, Room, RoomPlayer } from "@/lib/edugame/types";
import { TreasureGame } from "@/components/edugame/treasure/TreasureGame";
import { TowerDefenseGame } from "@/components/edugame/tower/TowerDefenseGame";
import { SpaceRaceGame } from "@/components/edugame/race/SpaceRaceGame";
import { TugOfWarGame } from "@/components/edugame/tugofwar/TugOfWarGame";
import { MillionaireGame } from "@/components/edugame/millionaire/MillionaireGame";
import { FishingGame } from "@/components/edugame/fishing/FishingGame";
import { FarmGame } from "@/components/edugame/farm/FarmGame";
import { MountainGame } from "@/components/edugame/mountain/MountainGame";
import { ChefGame } from "@/components/edugame/chef/ChefGame";
import { BalloonGame } from "@/components/edugame/balloon/BalloonGame";
import { StackerGame } from "@/components/edugame/stacker/StackerGame";
import { StarCatcherGame } from "@/components/edugame/starcatcher/StarCatcherGame";
import { MysteryPictureGame } from "@/components/edugame/puzzle/MysteryPictureGame";
import { DragonBoatGame } from "@/components/edugame/dragonboat/DragonBoatGame";
import { BalloonPopGame } from "@/components/edugame/balloonpop/BalloonPopGame";
import { MagicLibraryGame } from "@/components/edugame/library/MagicLibraryGame";

function StudentPlayInner() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = String(params.code ?? "").toUpperCase();

  const [room, setRoom] = useState<Room | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [playerId, setPlayerId] = useState<string>("");
  const [connState, setConnState] = useState<"connected" | "reconnecting">("connected");
  const [loading, setLoading] = useState(true);

  const sessionToken = useMemo(() => (code ? getStudentSessionToken(code) : ""), [code]);

  const loadRoom = useCallback(async () => {
    const snap = await backend.getRoomSnapshot(code);
    if (!snap) {
      setLoading(false);
      return;
    }
    setRoom(snap.room);
    setQuiz(snap.quiz);
    setPlayers(snap.players);

    const savedId = window.localStorage.getItem(`quannsoft_player_id_${code}`);
    const matched =
      snap.players.find((p) => p.sessionToken === sessionToken) ??
      snap.players.find((p) => p.id === savedId);

    if (matched) {
      setPlayerId(matched.id);
    } else {
      router.replace(`/edugame/join?code=${code}`);
      return;
    }
    setLoading(false);
  }, [code, sessionToken, router]);

  useEffect(() => {
    void loadRoom();
    const unsub = backend.subscribeRoom(code, {
      onRoom: (nextRoom) => setRoom(nextRoom),
      onPlayers: (nextPlayers) => setPlayers(nextPlayers),
      onConnectionChange: setConnState,
    });
    return unsub;
  }, [code, loadRoom]);

  const me = useMemo(() => players.find((p) => p.id === playerId) ?? null, [players, playerId]);

  const rank = useMemo(() => {
    const active = players
      .filter((p) => !p.isKicked)
      .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount);
    return active.findIndex((p) => p.id === playerId) + 1;
  }, [players, playerId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-3">
        <Loader2 className="h-7 w-7 animate-spin mx-auto text-sky-500" />
        <p className="text-sm text-slate-500">Đang kết nối phòng {code}...</p>
      </div>
    );
  }

  if (!room || !quiz || !me) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <p className="text-base font-bold">Không tìm thấy phiên chơi cho phòng {code}.</p>
        <Link
          href={`/edugame/join?code=${code}`}
          className="inline-flex rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950"
        >
          Vào lại phòng
        </Link>
      </div>
    );
  }

  if (me.isKicked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <div className="h-14 w-14 mx-auto rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="font-display text-xl font-extrabold">Bạn đã bị mời khỏi phòng</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Giáo viên đã xóa tên bạn khỏi sảnh chờ. Vui lòng nhập lại đúng Họ tên & Lớp nếu muốn tham
          gia.
        </p>
        <Link
          href="/edugame/join"
          className="inline-flex rounded-full bg-sky-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          Nhập lại phòng
        </Link>
      </div>
    );
  }

  const modeMeta = GAME_MODES[room.mode] ?? GAME_MODES.treasure;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 space-y-5">
      {/* Compact Student Status Bar */}
      <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 px-4 py-3 flex items-center justify-between gap-2 shadow-sm">
        <div className="min-w-0">
          <div className="font-bold text-sm text-slate-950 dark:text-white truncate">
            {me.name} {me.className ? `· ${me.className}` : ""}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
            <Wifi
              className={`h-3 w-3 ${connState === "connected" ? "text-emerald-500" : "text-amber-500"}`}
            />
            <span>{modeMeta.name}</span>
            <span>·</span>
            <span className="font-mono font-bold">{room.code}</span>
            {room.sessionType === "live" && rank > 0 && <span>· Hạng #{rank}</span>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-xl font-black text-sky-600 dark:text-sky-400">
            {me.score.toLocaleString("vi-VN")}
          </div>
          <div className="text-[10px] font-semibold uppercase text-slate-400">{modeMeta.unit}</div>
        </div>
      </div>

      {/* LOBBY WAITING */}
      {room.status === "lobby" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-8 text-center space-y-4 shadow-lg animate-pop">
          <div className="h-16 w-16 mx-auto rounded-3xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Bạn đã vào sảnh chờ!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Chế độ: <strong>{modeMeta.name}</strong>. Hãy nhìn tên mình trên máy chiếu và chờ giáo
            viên bấm <strong>Bắt đầu</strong>.
          </p>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            Đã sẵn sàng · {room.quizTitle}
          </div>
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {room.status === "paused" && (
        <div className="rounded-3xl border border-amber-500/35 bg-amber-500/10 p-8 text-center space-y-3 animate-pop">
          <PauseCircle className="h-12 w-12 mx-auto text-amber-500" />
          <h2 className="font-display text-xl font-extrabold">Trò chơi đang tạm dừng</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Giáo viên đã tạm dừng trận đấu. Hãy chờ tiếp tục nhé!
          </p>
        </div>
      )}

      {/* ENDED SUMMARY */}
      {room.status === "ended" && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-8 text-center space-y-5 shadow-lg animate-pop">
          <Trophy className="h-14 w-14 mx-auto text-amber-400" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              Trận đấu đã kết thúc!
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Bạn đạt <strong>Hạng #{rank}</strong> với{" "}
              <strong>
                {me.score.toLocaleString("vi-VN")} {modeMeta.unit}
              </strong>{" "}
              ({me.correctCount} đúng / {me.wrongCount} sai).
            </p>
          </div>
          <Link
            href="/edugame"
            className="inline-flex rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3 text-sm font-bold text-white"
          >
            Về trang chủ
          </Link>
        </div>
      )}

      {/* ACTIVE GAME DISPATCHER (ALL 16 MODES) */}
      {room.status === "playing" && (
        <>
          {room.mode === "treasure" && (
            <TreasureGame room={room} quiz={quiz} me={me} players={players} sessionToken={sessionToken} />
          )}
          {room.mode === "tower" && (
            <TowerDefenseGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "race" && (
            <SpaceRaceGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "tugofwar" && (
            <TugOfWarGame room={room} quiz={quiz} me={me} players={players} sessionToken={sessionToken} />
          )}
          {room.mode === "millionaire" && (
            <MillionaireGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "fishing" && (
            <FishingGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "farm" && (
            <FarmGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "mountain" && (
            <MountainGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "chef" && (
            <ChefGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "balloon" && (
            <BalloonGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "stacker" && (
            <StackerGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "starcatcher" && (
            <StarCatcherGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "puzzle" && (
            <MysteryPictureGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "dragonboat" && (
            <DragonBoatGame room={room} quiz={quiz} me={me} players={players} sessionToken={sessionToken} />
          )}
          {room.mode === "balloonpop" && (
            <BalloonPopGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
          {room.mode === "library" && (
            <MagicLibraryGame room={room} quiz={quiz} me={me} sessionToken={sessionToken} />
          )}
        </>
      )}
    </div>
  );
}

export default function StudentPlayPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-slate-500">
          Đang tải phòng chơi...
        </div>
      }
    >
      <StudentPlayInner />
    </Suspense>
  );
}
