"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  BarChart3,
  Check,
  Clock,
  Copy,
  Pause,
  Play,
  Rocket,
  Square,
  Swords,
  Trophy,
  UserX,
  Users,
  Wifi,
  Zap,
} from "lucide-react";
import { backend, getHostToken } from "@/lib/edugame/backend";
import { GAME_MODES, LiveEvent, Room, RoomPlayer, getPlayerTeam } from "@/lib/edugame/types";
import { sound } from "@/lib/edugame/sound";
import { SpaceshipSvg, TugChibiSvg } from "@/components/edugame/GameSprites";

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function HostRoomInner() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? "").toUpperCase();

  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [remainingSec, setRemainingSec] = useState<number>(300);
  const [connState, setConnState] = useState<"connected" | "reconnecting">("connected");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const hostToken = useMemo(() => (code ? getHostToken(code) : ""), [code]);

  const loadSnapshot = useCallback(async () => {
    const snap = await backend.getRoomSnapshot(code);
    if (snap) {
      setRoom(snap.room);
      setPlayers(snap.players);
      setRemainingSec(snap.room.durationSec || 300);
    }
    setLoading(false);
  }, [code]);

  useEffect(() => {
    void loadSnapshot();
    const unsub = backend.subscribeRoom(code, {
      onRoom: (nextRoom) => setRoom(nextRoom),
      onPlayers: (nextPlayers) => setPlayers(nextPlayers),
      onEvent: (ev) => {
        setEvents((prev) => [ev, ...prev].slice(0, 12));
        if (ev.type === "steal" || ev.type === "swap") sound.steal();
        else if (ev.type === "join") sound.join();
      },
      onConnectionChange: setConnState,
    });
    return unsub;
  }, [code, loadSnapshot]);

  // Countdown timer when room is playing
  useEffect(() => {
    if (!room || room.status !== "playing") return;
    const timer = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void backend.updateRoomStatus(code, "ended", hostToken || room.hostToken || "");
          sound.victory();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [room, code, hostToken]);

  const activePlayers = useMemo(
    () =>
      players
        .filter((p) => !p.isKicked)
        .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount),
    [players]
  );

  const joinUrl =
    typeof window !== "undefined" ? `${window.location.origin}/edugame/join?code=${code}` : `/edugame/join?code=${code}`;

  const handleStatus = async (status: Room["status"]) => {
    if (!room) return;
    sound.click();
    const updated = await backend.updateRoomStatus(code, status, hostToken || room.hostToken || "");
    setRoom(updated);
    if (status === "ended") sound.victory();
  };

  const handleKick = async (player: RoomPlayer) => {
    if (!room) return;
    sound.click();
    await backend.kickPlayer(code, player.id, hostToken || room.hostToken || "");
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(joinUrl).catch(() => {});
    setCopied(true);
    sound.click();
    setTimeout(() => setCopied(false), 1800);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
        Đang tải phòng chơi {code}...
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-xl font-bold">Không tìm thấy phòng {code}</h1>
        <Link
          href="/edugame/teacher"
          className="inline-flex rounded-full bg-sky-500 px-5 py-2.5 text-xs font-bold text-white"
        >
          Về Khu vực Giáo viên
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Top Projector Control Bar */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="rounded-2xl bg-sky-500/15 px-3.5 py-2 ring-1 ring-sky-500/30">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Mã phòng
            </div>
            <div className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-slate-950 dark:text-white">
              {room.code}
            </div>
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-xl font-extrabold text-slate-950 dark:text-white truncate">
              {room.quizTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <Wifi className="h-3.5 w-3.5" />
                {connState === "connected" ? "Realtime ổn định" : "Đang kết nối lại..."}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-semibold">
                <Users className="h-3.5 w-3.5" />
                {activePlayers.length} học sinh
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {room.status !== "lobby" && (
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-lg font-extrabold ring-1 ${
                remainingSec <= 30
                  ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 ring-rose-500/30"
                  : "bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white ring-slate-300 dark:ring-white/15"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatClock(remainingSec)}
            </div>
          )}

          {room.status === "lobby" && (
            <button
              type="button"
              onClick={() => handleStatus("playing")}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-md shadow-emerald-600/25 hover:brightness-110 transition cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Bắt đầu ngay
            </button>
          )}

          {room.status === "playing" && (
            <button
              type="button"
              onClick={() => handleStatus("paused")}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 ring-1 ring-amber-500/40 px-4 py-2 text-xs sm:text-sm font-bold hover:bg-amber-500/30 transition cursor-pointer"
            >
              <Pause className="h-4 w-4" />
              Tạm dừng
            </button>
          )}

          {room.status === "paused" && (
            <button
              type="button"
              onClick={() => handleStatus("playing")}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 text-slate-950 px-4 py-2 text-xs sm:text-sm font-bold hover:brightness-110 transition cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Tiếp tục
            </button>
          )}

          {(room.status === "playing" || room.status === "paused") && (
            <button
              type="button"
              onClick={() => handleStatus("ended")}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/35 px-4 py-2 text-xs sm:text-sm font-bold hover:bg-rose-500/25 transition cursor-pointer"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Kết thúc sớm
            </button>
          )}

          {room.status === "ended" && (
            <Link
              href={`/edugame/report/${room.code}`}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/25"
            >
              <BarChart3 className="h-4 w-4" />
              Xem Báo cáo & Xuất Excel
            </Link>
          )}
        </div>
      </div>

      {/* LOBBY VIEW */}
      {room.status === "lobby" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* QR & Join instructions (Projector-ready) */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 flex flex-col items-center text-center space-y-5 shadow-lg">
            <span className="rounded-full bg-sky-500/15 px-3.5 py-1 text-xs font-bold text-sky-700 dark:text-sky-300">
              Quét mã QR hoặc nhập mã trên máy chiếu
            </span>

            <div className="rounded-3xl bg-white p-5 shadow-inner border border-slate-200">
              <QRCodeSVG value={joinUrl} size={230} level="M" />
            </div>

            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Mã phòng tham gia
              </div>
              <div className="font-mono text-5xl sm:text-6xl font-black tracking-[0.22em] text-sky-600 dark:text-sky-400">
                {room.code}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-4 py-2 text-xs font-semibold hover:border-sky-400 transition cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Đã chép link vào phòng!" : "Sao chép link cho học sinh"}
            </button>
          </div>

          {/* Live Student Roster */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-sky-500" />
                Sảnh chờ lớp học ({activePlayers.length} học sinh)
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Bấm biểu tượng đỏ để kích tên không hợp lệ
              </span>
            </div>

            {activePlayers.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 py-16 text-center space-y-2">
                <p className="text-base font-semibold text-slate-600 dark:text-slate-300">
                  Đang chờ học sinh quét QR hoặc nhập mã {room.code}...
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mẹo test nhanh: Mở thêm 1 tab mới vào{" "}
                  <Link href={`/edugame/join?code=${room.code}`} target="_blank" className="text-sky-500 underline font-semibold">
                    /join?code={room.code}
                  </Link>{" "}
                  để giả lập học sinh!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {activePlayers.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-4 py-3 flex items-center justify-between gap-2 animate-pop"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm sm:text-base text-slate-950 dark:text-white truncate">
                        {p.name}
                      </div>
                      {p.className && (
                        <div className="text-xs text-slate-500 dark:text-slate-400">{p.className}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleKick(p)}
                      title={`Kích ${p.name} khỏi phòng`}
                      aria-label={`Kích ${p.name}`}
                      className="h-8 w-8 shrink-0 rounded-full text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 flex items-center justify-center transition cursor-pointer"
                    >
                      <UserX className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PLAYING / PAUSED / ENDED PROJECTOR LEADERBOARD */}
      {room.status !== "lobby" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Projector Arena */}
          <div className="lg:col-span-8 space-y-6">
            {/* Special Live Arena for Tug-of-War */}
            {room.mode === "tugofwar" && (() => {
              const bluePlayers = activePlayers.filter((p) => getPlayerTeam(p, players) === "blue");
              const redPlayers = activePlayers.filter((p) => getPlayerTeam(p, players) === "red");
              const blueTotal = bluePlayers.reduce((s, p) => s + p.score, 0);
              const redTotal = redPlayers.reduce((s, p) => s + p.score, 0);
              const diff = Math.max(-600, Math.min(600, redTotal - blueTotal));
              const flagPct = 50 + (diff / 600) * 38;
              return (
                <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-5 shadow-lg">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-extrabold flex items-center gap-2">
                      <Swords className="h-6 w-6 text-amber-400" />
                      Đấu Trường Kéo Co Đồng Đội
                    </h2>
                    <span className="text-xs font-bold text-slate-500">
                      {blueTotal > redTotal
                        ? "🔵 Đội Xanh đang dẫn trước!"
                        : redTotal > blueTotal
                          ? "🔴 Đội Đỏ đang dẫn trước!"
                          : "⚖️ Hai đội đang cân bằng!"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-sky-500/15 border border-sky-500/35 p-4 text-center">
                      <div className="text-xs font-bold uppercase text-sky-600 dark:text-sky-300">
                        🔵 Đội Xanh ({bluePlayers.length} HS)
                      </div>
                      <div className="font-mono text-4xl font-black text-sky-600 dark:text-sky-400 mt-1">
                        {blueTotal.toLocaleString("vi-VN")}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-rose-500/15 border border-rose-500/35 p-4 text-center">
                      <div className="text-xs font-bold uppercase text-rose-600 dark:text-rose-300">
                        🔴 Đội Đỏ ({redPlayers.length} HS)
                      </div>
                      <div className="font-mono text-4xl font-black text-rose-600 dark:text-rose-400 mt-1">
                        {redTotal.toLocaleString("vi-VN")}
                      </div>
                    </div>
                  </div>

                  {/* Giant Animated Chibi Tug Rope */}
                  <div className="relative h-20 rounded-2xl bg-slate-900 border border-white/15 flex items-center justify-between px-4 overflow-hidden">
                    <div className="absolute inset-y-0 left-0 w-1/2 bg-sky-500/20 border-r-2 border-dashed border-white/40" />
                    <div className="absolute inset-y-0 right-0 w-1/2 bg-rose-500/20" />
                    <div className="absolute inset-x-14 h-3 rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500" />
                    <div className="relative z-10 flex items-center -space-x-2">
                      <TugChibiSvg team="blue" className="w-14 h-14" />
                      <TugChibiSvg team="blue" className="w-14 h-14 hidden sm:block" />
                    </div>
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-11 w-11 rounded-full bg-amber-400 border-4 border-white shadow-lg flex items-center justify-center text-sm font-black text-slate-950 transition-all duration-500 z-20"
                      style={{ left: `${flagPct}%` }}
                    >
                      VS
                    </div>
                    <div className="relative z-10 flex items-center -space-x-2">
                      <TugChibiSvg team="red" className="w-14 h-14 hidden sm:block" />
                      <TugChibiSvg team="red" className="w-14 h-14" />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Special Live Track for Space Race / Mountain / Balloon */}
            {(room.mode === "race" || room.mode === "mountain" || room.mode === "balloon") && (
              <div className="rounded-3xl border border-sky-500/30 bg-[#070D1D] p-6 space-y-4 shadow-lg text-white">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-extrabold flex items-center gap-2">
                    <Rocket className="h-6 w-6 text-sky-400" />
                    {room.mode === "mountain"
                      ? "Đường Leo Núi Đỉnh Tri Thức (1.000m)"
                      : room.mode === "balloon"
                        ? "Lễ Hội Khinh Khí Cầu Bay Cao (1.000m)"
                        : "Đường Đua Phi Thuyền Trực Tiếp (Đích 1.000m)"}
                  </h2>
                </div>
                <div className="space-y-3">
                  {activePlayers.slice(0, 8).map((p, idx) => {
                    const pct = Math.min(100, Math.round((p.score / 1000) * 100));
                    return (
                      <div key={p.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>
                            #{idx + 1} {p.name} {p.className ? `(${p.className})` : ""}
                          </span>
                          <span className="font-mono text-amber-300">{p.score}m</span>
                        </div>
                        <div className="relative h-11 rounded-full bg-slate-900 border border-white/15 overflow-hidden flex items-center px-2">
                          <div
                            className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                              room.mode === "mountain"
                                ? "bg-gradient-to-r from-emerald-500/50 to-amber-400/60"
                                : room.mode === "balloon"
                                  ? "bg-gradient-to-r from-sky-400/50 via-pink-400/50 to-amber-300/60"
                                  : "bg-gradient-to-r from-sky-500/40 to-emerald-400/60"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                          <div
                            className="relative z-10 transition-all duration-500"
                            style={{ marginLeft: `calc(${Math.min(pct, 86)}%)` }}
                          >
                            {room.mode === "race" ? (
                              <SpaceshipSvg
                                accent={idx === 0 ? "#FACC15" : idx === 1 ? "#38BDF8" : "#34D399"}
                                className="w-12 h-8"
                              />
                            ) : (
                              <span className="inline-flex h-8 w-8 rounded-full bg-white text-slate-950 font-mono text-xs font-black items-center justify-center shadow">
                                {idx + 1}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Special Live River Regatta for Dragon Boat 2 Teams */}
            {room.mode === "dragonboat" && (() => {
              const bluePlayers = activePlayers.filter((p) => getPlayerTeam(p, players) === "blue");
              const goldPlayers = activePlayers.filter((p) => getPlayerTeam(p, players) === "red");
              const blueTotal = bluePlayers.reduce((s, p) => s + p.score, 0);
              const goldTotal = goldPlayers.reduce((s, p) => s + p.score, 0);
              const bluePct = Math.min(100, Math.round((blueTotal / 1000) * 100));
              const goldPct = Math.min(100, Math.round((goldTotal / 1000) * 100));
              return (
                <div className="rounded-3xl border border-cyan-500/35 bg-[#06182C] p-6 space-y-4 shadow-lg text-white">
                  <h2 className="font-display text-2xl font-extrabold">
                    Đua Thuyền Rồng Trực Tiếp (Đội Xanh vs Đội Vàng)
                  </h2>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm font-bold text-sky-300">
                        <span>Đội Thuyền Xanh ({bluePlayers.length} HS)</span>
                        <span className="font-mono">{blueTotal}m</span>
                      </div>
                      <div className="h-8 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 to-blue-600 transition-all duration-500"
                          style={{ width: `${Math.max(5, bluePct)}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm font-bold text-amber-300">
                        <span>Đội Thuyền Vàng ({goldPlayers.length} HS)</span>
                        <span className="font-mono">{goldTotal}m</span>
                      </div>
                      <div className="h-8 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-300 to-orange-500 transition-all duration-500"
                          style={{ width: `${Math.max(5, goldPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Live Leaderboard (Big font for classroom projector) */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-4 shadow-lg">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2.5">
                  <Trophy className="h-6 w-6 text-amber-400" />
                  {room.status === "ended"
                    ? "Bảng Xếp Hạng Chung Cuộc"
                    : `Bảng Xếp Hạng · ${(GAME_MODES[room.mode] ?? GAME_MODES.treasure).name}`}
                </h2>
                {room.status === "paused" && (
                  <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-300">
                    ĐANG TẠM DỪNG
                  </span>
                )}
              </div>

              {activePlayers.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-500">Chưa có học sinh nào trong phòng.</p>
              ) : (
                <div className="space-y-2.5">
                  {activePlayers.slice(0, 15).map((p, idx) => {
                    const medalClass =
                      idx === 0
                        ? "bg-amber-400 text-slate-950"
                        : idx === 1
                          ? "bg-slate-300 text-slate-950"
                          : idx === 2
                            ? "bg-orange-400 text-slate-950"
                            : "bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300";
                    const unit = (GAME_MODES[room.mode] ?? GAME_MODES.treasure).unit;

                    return (
                      <div
                        key={p.id}
                        className={`rounded-2xl border px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 transition-all ${
                          idx === 0
                            ? "border-amber-400/50 bg-amber-500/10"
                            : "border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04]"
                        }`}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span
                            className={`h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full flex items-center justify-center font-mono text-base sm:text-lg font-black ${medalClass}`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-display text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white truncate">
                              {p.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {p.className ? `Lớp ${p.className} · ` : ""}
                              Đúng {p.correctCount} / Sai {p.wrongCount}
                            </div>
                          </div>
                        </div>

                        <div className="font-mono text-2xl sm:text-3xl font-black text-sky-600 dark:text-sky-400 shrink-0">
                          {p.score.toLocaleString("vi-VN")}{" "}
                          <span className="text-sm font-sans font-bold opacity-75">{unit}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live "Lật Kèo" Event Ticker */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 space-y-4 shadow-lg">
            <h2 className="font-display text-lg font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
              <Zap className="h-5 w-5 text-amber-400" />
              Diễn biến trực tiếp
            </h2>

            {events.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                Các pha mở rương, nhân đôi và &ldquo;lật kèo&rdquo; sẽ hiện trực tiếp tại đây!
              </p>
            ) : (
              <div className="space-y-2.5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border px-3.5 py-3 text-sm font-semibold animate-pop ${
                      ev.type === "steal" || ev.type === "swap"
                        ? "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200"
                        : ev.type === "double"
                          ? "border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-200"
                          : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {ev.message}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HostRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Đang tải phòng điều khiển...
        </div>
      }
    >
      <HostRoomInner />
    </Suspense>
  );
}
