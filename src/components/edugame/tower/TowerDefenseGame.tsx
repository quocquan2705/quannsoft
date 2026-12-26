"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  Coins,
  Flame,
  Heart,
  Play,
  Shield,
  Snowflake,
  Swords,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { backend } from "@/lib/edugame/backend";
import { sound } from "@/lib/edugame/sound";
import { Quiz, Room, RoomPlayer, generateId } from "@/lib/edugame/types";
import { MonsterSpriteGroup, TowerSpriteGroup } from "@/components/edugame/GameSprites";

interface TowerDefenseGameProps {
  room: Room;
  quiz: Quiz;
  me: RoomPlayer;
  sessionToken: string;
}

type TowerKind = "laser" | "ice" | "cannon";

interface TowerConfig {
  kind: TowerKind;
  name: string;
  cost: number;
  upgradeCost: number;
  damage: number;
  range: number;
  cooldownMs: number;
  color: string;
  desc: string;
}

const TOWER_CONFIGS: Record<TowerKind, TowerConfig> = {
  laser: {
    kind: "laser",
    name: "Tháp Laser",
    cost: 60,
    upgradeCost: 70,
    damage: 24,
    range: 135,
    cooldownMs: 520,
    color: "#38bdf8",
    desc: "Bắn nhanh, sát thương ổn định",
  },
  ice: {
    kind: "ice",
    name: "Tháp Băng",
    cost: 80,
    upgradeCost: 85,
    damage: 16,
    range: 130,
    cooldownMs: 750,
    color: "#67e8f9",
    desc: "Làm chậm quái 45%",
  },
  cannon: {
    kind: "cannon",
    name: "Tháp Pháo",
    cost: 100,
    upgradeCost: 105,
    damage: 48,
    range: 145,
    cooldownMs: 1150,
    color: "#fbbf24",
    desc: "Nổ lan diện rộng (AoE)",
  },
};

const WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 20, y: 75 },
  { x: 185, y: 75 },
  { x: 185, y: 245 },
  { x: 405, y: 245 },
  { x: 405, y: 95 },
  { x: 575, y: 95 },
];

const TOWER_SLOTS: Array<{ id: number; x: number; y: number }> = [
  { id: 0, x: 110, y: 145 },
  { id: 1, x: 260, y: 155 },
  { id: 2, x: 295, y: 180 },
  { id: 3, x: 335, y: 140 },
  { id: 4, x: 485, y: 170 },
  { id: 5, x: 485, y: 40 },
];

const TOTAL_WAVES = 5;
const LETTERS = ["A", "B", "C", "D"] as const;

interface PlacedTower {
  slotId: number;
  kind: TowerKind;
  level: number;
  lastFire: number;
}

interface Monster {
  id: string;
  x: number;
  y: number;
  wpIdx: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowUntil: number;
  isBoss: boolean;
}

interface Beam {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  expiresAt: number;
}

function getPointDist(x1: number, y1: number, x2: number, y2: number) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function TowerDefenseGame({ room, quiz, me, sessionToken }: TowerDefenseGameProps) {
  const [gold, setGold] = useState(110);
  const [baseHp, setBaseHp] = useState(10);
  const [wave, setWave] = useState(0); // 0 = before Wave 1
  const [waveActive, setWaveActive] = useState(false);
  const [score, setScore] = useState(me.score || 0);
  const [correctLocal, setCorrectLocal] = useState(me.correctCount || 0);
  const [wrongLocal, setWrongLocal] = useState(me.wrongCount || 0);
  const [streak, setStreak] = useState(me.streak || 0);

  const [towers, setTowers] = useState<PlacedTower[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [monsters, setMonsters] = useState<Monster[]>([]);
  const [beams, setBeams] = useState<Beam[]>([]);

  const [gameOver, setGameOver] = useState<"win" | "lose" | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [answering, setAnswering] = useState(false);
  const [answerFeedback, setAnswerFeedback] = useState<{
    isCorrect: boolean;
    correctIndex: number;
    explanation?: string;
    goldGain?: number;
  } | null>(null);

  // Refs for smooth 50ms simulation loop
  const towersRef = useRef<PlacedTower[]>([]);
  const monstersRef = useRef<Monster[]>([]);
  const spawnQueueRef = useRef<number>(0);
  const lastSpawnRef = useRef<number>(0);
  const waveRef = useRef<number>(0);
  const scoreRef = useRef<number>(score);
  const gameOverRef = useRef<"win" | "lose" | null>(null);

  useEffect(() => {
    towersRef.current = towers;
  }, [towers]);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const finishHomework = async (outcome: "win" | "lose") => {
    if (gameOverRef.current) return;
    gameOverRef.current = outcome;
    setGameOver(outcome);
    setWaveActive(false);
    if (outcome === "win") sound.victory();
    else sound.wrong();

    try {
      await backend.submitHomeworkFinish({
        code: room.code,
        playerId: me.id,
        sessionToken,
        score: scoreRef.current + (outcome === "win" ? 300 : 0),
      });
      setSubmitted(true);
    } catch {
      // Keep UI responsive even if network hiccups
    }
  };

  // Start next wave
  const startNextWave = () => {
    if (waveActive || gameOver) return;
    const nextWave = wave + 1;
    if (nextWave > TOTAL_WAVES) return;
    sound.click();
    setWave(nextWave);
    waveRef.current = nextWave;
    spawnQueueRef.current = 4 + nextWave * 2;
    lastSpawnRef.current = 0;
    setWaveActive(true);
  };

  // Game tick loop (20 FPS, super light on mobile battery)
  useEffect(() => {
    if (!waveActive || gameOver) return;

    const interval = window.setInterval(() => {
      const now = Date.now();
      let list = [...monstersRef.current];

      // 1. Spawn queued monsters
      if (spawnQueueRef.current > 0 && now - lastSpawnRef.current >= 900) {
        const w = waveRef.current;
        const isBoss = w === TOTAL_WAVES && spawnQueueRef.current === 1;
        const maxHp = isBoss ? 340 : 55 + w * 32;
        list.push({
          id: generateId("m"),
          x: WAYPOINTS[0].x,
          y: WAYPOINTS[0].y,
          wpIdx: 1,
          hp: maxHp,
          maxHp,
          speed: isBoss ? 1.5 : 2.1 + w * 0.22,
          slowUntil: 0,
          isBoss,
        });
        spawnQueueRef.current -= 1;
        lastSpawnRef.current = now;
      }

      // 2. Move monsters
      let hpLost = 0;
      const survivors: Monster[] = [];
      for (const m of list) {
        const target = WAYPOINTS[m.wpIdx];
        if (!target) {
          hpLost += m.isBoss ? 3 : 1;
          continue;
        }
        const spd = now < m.slowUntil ? m.speed * 0.55 : m.speed;
        const dx = target.x - m.x;
        const dy = target.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= spd) {
          m.x = target.x;
          m.y = target.y;
          m.wpIdx += 1;
          if (m.wpIdx >= WAYPOINTS.length) {
            hpLost += m.isBoss ? 3 : 1;
            continue;
          }
        } else {
          m.x += (dx / dist) * spd;
          m.y += (dy / dist) * spd;
        }
        survivors.push(m);
      }
      list = survivors;

      if (hpLost > 0) {
        sound.wrong();
        setBaseHp((prev) => {
          const next = Math.max(0, prev - hpLost);
          if (next === 0) {
            void finishHomework("lose");
          }
          return next;
        });
      }

      // 3. Towers fire at nearest/furthest-along monster
      const newBeams: Beam[] = [];
      let killedGold = 0;
      let killedScore = 0;

      const updatedTowers = towersRef.current.map((t) => {
        const cfg = TOWER_CONFIGS[t.kind];
        if (now - t.lastFire < cfg.cooldownMs) return t;
        const slot = TOWER_SLOTS[t.slotId];
        const dmg = Math.round(cfg.damage * (1 + (t.level - 1) * 0.45));
        const range = cfg.range + (t.level - 1) * 14;

        // Target monster furthest along path inside range
        let bestTarget: Monster | null = null;
        for (const m of list) {
          if (m.hp <= 0) continue;
          if (getPointDist(slot.x, slot.y, m.x, m.y) <= range) {
            if (!bestTarget || m.wpIdx > bestTarget.wpIdx) bestTarget = m;
          }
        }

        if (!bestTarget) return t;

        sound.shoot();
        newBeams.push({
          id: generateId("b"),
          x1: slot.x,
          y1: slot.y,
          x2: bestTarget.x,
          y2: bestTarget.y,
          color: cfg.color,
          expiresAt: now + 180,
        });

        if (t.kind === "cannon") {
          for (const m of list) {
            if (getPointDist(bestTarget.x, bestTarget.y, m.x, m.y) <= 58) {
              m.hp -= dmg;
            }
          }
        } else {
          bestTarget.hp -= dmg;
          if (t.kind === "ice") {
            bestTarget.slowUntil = now + 1800;
          }
        }

        return { ...t, lastFire: now };
      });
      towersRef.current = updatedTowers;

      // 4. Filter dead monsters
      const alive: Monster[] = [];
      for (const m of list) {
        if (m.hp <= 0) {
          killedGold += m.isBoss ? 80 : 16;
          killedScore += m.isBoss ? 250 : 40;
        } else {
          alive.push(m);
        }
      }

      if (killedGold > 0) setGold((g) => g + killedGold);
      if (killedScore > 0) setScore((s) => s + killedScore);

      monstersRef.current = alive;
      setMonsters(alive);
      setBeams((prev) => [...prev.filter((b) => b.expiresAt > now), ...newBeams]);

      // 5. Wave cleared?
      if (spawnQueueRef.current === 0 && alive.length === 0 && !gameOverRef.current) {
        setWaveActive(false);
        setGold((g) => g + 45);
        setScore((s) => s + 100);
        if (waveRef.current >= TOTAL_WAVES) {
          void finishHomework("win");
        } else {
          sound.chest();
        }
      }
    }, 50);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waveActive, gameOver]);

  const selectedTower =
    selectedSlot !== null ? towers.find((t) => t.slotId === selectedSlot) ?? null : null;

  const handleBuildTower = (kind: TowerKind) => {
    if (selectedSlot === null) return;
    const cfg = TOWER_CONFIGS[kind];
    if (gold < cfg.cost) {
      sound.wrong();
      return;
    }
    sound.correct();
    setGold((g) => g - cfg.cost);
    const next = [...towers, { slotId: selectedSlot, kind, level: 1, lastFire: 0 }];
    setTowers(next);
    towersRef.current = next;
    setSelectedSlot(null);
  };

  const handleUpgradeTower = () => {
    if (!selectedTower || selectedTower.level >= 3) return;
    const cfg = TOWER_CONFIGS[selectedTower.kind];
    const cost = cfg.upgradeCost * selectedTower.level;
    if (gold < cost) {
      sound.wrong();
      return;
    }
    sound.chest();
    setGold((g) => g - cost);
    const next = towers.map((t) =>
      t.slotId === selectedTower.slotId ? { ...t, level: t.level + 1 } : t
    );
    setTowers(next);
    towersRef.current = next;
    setSelectedSlot(null);
  };

  const currentQuestion = quiz.questions[qIdx % quiz.questions.length];

  const handleAnswerQuiz = async (selectedIndex: number) => {
    if (answering || answerFeedback || !currentQuestion || gameOver) return;
    setAnswering(true);
    try {
      const res = await backend.submitAnswer({
        code: room.code,
        playerId: me.id,
        sessionToken,
        questionId: currentQuestion.id,
        selectedIndex,
        clientEventId: generateId("td"),
      });

      if (res.isCorrect) {
        const nextStreak = streak + 1;
        const goldGain = 60 + Math.min(nextStreak - 1, 4) * 15;
        sound.correct();
        setGold((g) => g + goldGain);
        setScore((s) => s + 50);
        setCorrectLocal((c) => c + 1);
        setStreak(nextStreak);
        setAnswerFeedback({
          isCorrect: true,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
          goldGain,
        });
      } else {
        sound.wrong();
        setWrongLocal((w) => w + 1);
        setStreak(0);
        setAnswerFeedback({
          isCorrect: false,
          correctIndex: res.correctIndex,
          explanation: res.explanation,
        });
      }
    } finally {
      setAnswering(false);
    }
  };

  const nextQuestion = () => {
    sound.click();
    setAnswerFeedback(null);
    setQIdx((i) => i + 1);
  };

  const pathD = WAYPOINTS.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  if (gameOver) {
    const finalScore = score + (gameOver === "win" ? 300 : 0);
    return (
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-6 sm:p-8 text-center space-y-5 shadow-xl animate-pop">
        <div
          className={`h-16 w-16 mx-auto rounded-3xl flex items-center justify-center ${
            gameOver === "win" ? "bg-emerald-500/15 text-emerald-500" : "bg-rose-500/15 text-rose-500"
          }`}
        >
          {gameOver === "win" ? <Trophy className="h-9 w-9" /> : <Shield className="h-9 w-9" />}
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            {gameOver === "win" ? "Chiến thắng! Bảo vệ thành công!" : "Thành đã thất thủ!"}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Điểm tổng: <strong className="font-mono text-sky-500">{finalScore}</strong> · Vượt đợt{" "}
            <strong>
              {wave}/{TOTAL_WAVES}
            </strong>{" "}
            · Đúng <strong>{correctLocal}</strong> / Sai <strong>{wrongLocal}</strong>
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-4 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" />
          {submitted ? "Kết quả đã tự động gửi về bảng thống kê của giáo viên!" : "Đang lưu kết quả..."}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href={`/edugame/report/${room.code}`}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white"
          >
            Xem bảng thống kê
          </Link>
          <Link
            href="/edugame"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-white/15 px-5 py-2.5 text-xs sm:text-sm font-semibold"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Themed 2D Chibi Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-sky-400/35 bg-[#070E24] shadow-lg">
        <img
          src="/edugame/tower-vs-bug.jpg"
          alt="Tháp Tri Thức vs Quái Vật Bug"
          className="w-full h-32 sm:h-40 object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050A18]/90 via-[#050A18]/45 to-transparent flex items-center px-5 sm:px-6">
          <div className="space-y-1 max-w-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
              Thủ Thành Tri Thức · 5 Đợt Quái
            </span>
            <p className="text-xs sm:text-sm font-semibold text-white/95">
              Trả lời đúng nhận vàng xây tháp Chibi chặn đàn Virus Bug xâm lược!
            </p>
          </div>
        </div>
      </div>

      {/* HUD Bar */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-center">
          <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300 flex items-center justify-center gap-1">
            <Coins className="h-3 w-3" /> Vàng
          </div>
          <div className="font-mono text-base sm:text-lg font-black text-amber-600 dark:text-amber-300">
            {gold}
          </div>
        </div>

        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-center">
          <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1">
            <Heart className="h-3 w-3" /> HP Thành
          </div>
          <div className="font-mono text-base sm:text-lg font-black text-rose-600 dark:text-rose-400">
            {baseHp}/10
          </div>
        </div>

        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-center">
          <div className="text-[10px] font-bold uppercase text-sky-700 dark:text-sky-300 flex items-center justify-center gap-1">
            <Swords className="h-3 w-3" /> Đợt quái
          </div>
          <div className="font-mono text-base sm:text-lg font-black text-sky-600 dark:text-sky-400">
            {wave}/{TOTAL_WAVES}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center">
          <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1">
            <Trophy className="h-3 w-3" /> Điểm
          </div>
          <div className="font-mono text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
            {score}
          </div>
        </div>
      </div>

      {/* 2D Arena Map */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-[#0B1224] p-3 sm:p-4 space-y-3 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-xs font-semibold text-slate-300">
            Chạm vào ô tròn <span className="text-sky-400 font-bold">+</span> trên bản đồ để xây hoặc
            nâng cấp tháp
          </span>
          <div className="flex items-center gap-2">
            {!waveActive && wave < TOTAL_WAVES && (
              <button
                type="button"
                onClick={startNextWave}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-1.5 text-xs font-extrabold text-slate-950 shadow-sm hover:brightness-110 transition cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Gọi Đợt {wave + 1} / {TOTAL_WAVES}
              </button>
            )}
            {waveActive && (
              <span className="rounded-full bg-rose-500/20 text-rose-300 px-3 py-1 text-[11px] font-bold animate-pulse">
                Đợt {wave} đang tấn công!
              </span>
            )}
            <button
              type="button"
              onClick={() => void finishHomework(wave >= TOTAL_WAVES ? "win" : "lose")}
              className="rounded-full border border-white/15 px-3 py-1 text-[11px] font-semibold text-slate-300 hover:border-sky-400 transition cursor-pointer"
            >
              Nộp bài
            </button>
          </div>
        </div>

        <svg
          viewBox="0 0 600 300"
          className="w-full h-auto rounded-2xl bg-[#070C18] border border-white/10 select-none"
        >
          {/* Subtle grid */}
          <defs>
            <pattern id="tdGrid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(148,163,184,0.08)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="600" height="300" fill="url(#tdGrid)" />

          {/* Road */}
          <path
            d={pathD}
            fill="none"
            stroke="#1e293b"
            strokeWidth="36"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={pathD}
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.3"
            strokeWidth="3"
            strokeDasharray="8 8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Spawn Portal */}
          <circle cx={WAYPOINTS[0].x} cy={WAYPOINTS[0].y} r="15" fill="#f43f5e" fillOpacity="0.25" stroke="#f43f5e" strokeWidth="2" />
          <text x={WAYPOINTS[0].x} y={WAYPOINTS[0].y + 4} textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="700">
            QUÁI
          </text>

          {/* Citadel */}
          <rect x={552} y={73} width={40} height={44} rx="10" fill="#10b981" fillOpacity="0.22" stroke="#34d399" strokeWidth="2" />
          <text x={572} y={99} textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="800">
            THÀNH
          </text>

          {/* Tower Slots */}
          {TOWER_SLOTS.map((slot) => {
            const placed = towers.find((t) => t.slotId === slot.id);
            const isSel = selectedSlot === slot.id;
            return (
              <g
                key={slot.id}
                onClick={() => {
                  sound.click();
                  setSelectedSlot(isSel ? null : slot.id);
                }}
                className="cursor-pointer"
              >
                {isSel && (
                  <circle
                    cx={slot.x}
                    cy={slot.y}
                    r={placed ? TOWER_CONFIGS[placed.kind].range : 130}
                    fill="#38bdf8"
                    fillOpacity="0.1"
                    stroke="#38bdf8"
                    strokeOpacity="0.45"
                    strokeDasharray="4 4"
                  />
                )}
                {placed ? (
                  <TowerSpriteGroup
                    x={slot.x}
                    y={slot.y}
                    kind={placed.kind}
                    level={placed.level}
                  />
                ) : (
                  <>
                    <circle
                      cx={slot.x}
                      cy={slot.y}
                      r="18"
                      fill="#0f172a"
                      fillOpacity="0.92"
                      stroke={isSel ? "#ffffff" : "#38bdf8"}
                      strokeWidth={isSel ? 2.5 : 2}
                      strokeDasharray={isSel ? undefined : "4 3"}
                    />
                    <text
                      x={slot.x}
                      y={slot.y + 6}
                      textAnchor="middle"
                      fill="#38bdf8"
                      fontSize="18"
                      fontWeight="800"
                    >
                      +
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Laser / Cannon Beams */}
          {beams.map((b) => (
            <g key={b.id}>
              <line
                x1={b.x1}
                y1={b.y1 - 12}
                x2={b.x2}
                y2={b.y2}
                stroke={b.color}
                strokeOpacity="0.35"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <line
                x1={b.x1}
                y1={b.y1 - 12}
                x2={b.x2}
                y2={b.y2}
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          ))}

          {/* Chibi Virus Bug Monsters */}
          {monsters.map((m) => (
            <MonsterSpriteGroup
              key={m.id}
              x={m.x}
              y={m.y}
              hpPct={Math.max(0, m.hp / m.maxHp)}
              isBoss={m.isBoss}
              isSlowed={Date.now() < m.slowUntil}
            />
          ))}
        </svg>

        {/* Build / Upgrade Bar when a slot is selected */}
        {selectedSlot !== null && (
          <div className="rounded-2xl border border-sky-500/30 bg-slate-900/95 p-3 space-y-2 animate-pop">
            {selectedTower ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-200">
                  <strong>{TOWER_CONFIGS[selectedTower.kind].name}</strong> (Cấp{" "}
                  {selectedTower.level}/3)
                </div>
                {selectedTower.level < 3 ? (
                  <button
                    type="button"
                    disabled={
                      gold < TOWER_CONFIGS[selectedTower.kind].upgradeCost * selectedTower.level
                    }
                    onClick={handleUpgradeTower}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 text-slate-950 px-4 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-45"
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    Nâng cấp ({TOWER_CONFIGS[selectedTower.kind].upgradeCost * selectedTower.level}{" "}
                    vàng)
                  </button>
                ) : (
                  <span className="text-xs font-bold text-emerald-400">Đã đạt cấp tối đa!</span>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {(["laser", "ice", "cannon"] as TowerKind[]).map((kind) => {
                  const cfg = TOWER_CONFIGS[kind];
                  const canAfford = gold >= cfg.cost;
                  return (
                    <button
                      key={kind}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleBuildTower(kind)}
                      className="rounded-xl border border-white/15 bg-white/5 hover:border-sky-400 p-2.5 text-left space-y-1 transition cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span className="inline-flex items-center gap-1">
                          {kind === "laser" ? (
                            <Zap className="h-3.5 w-3.5 text-sky-400" />
                          ) : kind === "ice" ? (
                            <Snowflake className="h-3.5 w-3.5 text-cyan-300" />
                          ) : (
                            <Flame className="h-3.5 w-3.5 text-amber-400" />
                          )}
                          {cfg.name}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] font-bold text-amber-300">
                        {cfg.cost} vàng
                      </div>
                      <div className="text-[10px] text-slate-400 leading-tight">{cfg.desc}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quiz Panel to Earn Gold */}
      {currentQuestion && (
        <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#0B1120]/95 p-5 space-y-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              TRẢ LỜI ĐỂ NHẬN VÀNG · CÂU {(qIdx % quiz.questions.length) + 1}/{quiz.questions.length}
            </span>
            <span>Chuỗi {streak} 🔥</span>
          </div>

          <h3 className="font-display text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug">
            {currentQuestion.prompt}
          </h3>

          {!answerFeedback ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={answering}
                  onClick={() => handleAnswerQuiz(idx)}
                  className="w-full min-h-[52px] rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:border-emerald-400 hover:bg-emerald-500/10 transition cursor-pointer"
                >
                  <span className="h-7 w-7 shrink-0 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-extrabold flex items-center justify-center">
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
                answerFeedback.isCorrect
                  ? "border-emerald-500/35 bg-emerald-500/10"
                  : "border-rose-500/35 bg-rose-500/10"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {answerFeedback.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 text-sm">
                  <div className="font-bold">
                    {answerFeedback.isCorrect
                      ? `Chính xác! Nhận +${answerFeedback.goldGain} vàng & +50 điểm!`
                      : `Chưa đúng! Đáp án đúng là ${LETTERS[answerFeedback.correctIndex]}. ${currentQuestion.options[answerFeedback.correctIndex]}`}
                  </div>
                  {answerFeedback.explanation && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <strong>Giải thích:</strong> {answerFeedback.explanation}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={nextQuestion}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Câu hỏi tiếp theo
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
