"use client";

import React from "react";

/** 1. Ornate 2D Chibi Treasure Chest (closed or open bursting with gold) */
export function TreasureChestSvg({
  open = false,
  className = "w-20 h-20",
}: {
  open?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="woodMain" x1="20" y1="45" x2="100" y2="105" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="goldTrim" x1="15" y1="30" x2="105" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <radialGradient id="chestGlow" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#FDE047" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="60" cy="62" r="52" fill="url(#chestGlow)" />

      {open ? (
        <>
          {/* Open lid tilted back */}
          <path
            d="M22 46C22 28 38 18 60 18C82 18 98 28 98 46H22Z"
            fill="url(#woodMain)"
            stroke="#451A03"
            strokeWidth="3.5"
          />
          <path d="M22 44H98" stroke="url(#goldTrim)" strokeWidth="6" />
          {/* Overflowing gold coins & blue gems */}
          <circle cx="42" cy="54" r="9" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
          <circle cx="56" cy="50" r="10" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
          <circle cx="72" cy="53" r="9" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
          <polygon points="60,34 69,48 60,57 51,48" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
          {/* Sparkles */}
          <path d="M30 24L33 30L39 32L33 34L30 40L27 34L21 32L27 30Z" fill="#FEF08A" />
          <path d="M90 22L92 27L97 29L92 31L90 36L88 31L83 29L88 27Z" fill="#7DD3FC" />
        </>
      ) : (
        <>
          {/* Closed dome lid */}
          <path
            d="M20 58C20 35 36 25 60 25C84 25 100 35 100 58H20Z"
            fill="url(#woodMain)"
            stroke="#451A03"
            strokeWidth="3.5"
          />
          <rect x="34" y="27" width="8" height="31" rx="3" fill="url(#goldTrim)" />
          <rect x="78" y="27" width="8" height="31" rx="3" fill="url(#goldTrim)" />
          <path d="M18 57H102" stroke="url(#goldTrim)" strokeWidth="7" strokeLinecap="round" />
        </>
      )}

      {/* Chest base */}
      <rect
        x="20"
        y="57"
        width="80"
        height="44"
        rx="10"
        fill="url(#woodMain)"
        stroke="#451A03"
        strokeWidth="3.5"
      />
      <rect x="34" y="57" width="8" height="44" fill="url(#goldTrim)" />
      <rect x="78" y="57" width="8" height="44" fill="url(#goldTrim)" />
      <rect
        x="20"
        y="57"
        width="80"
        height="44"
        rx="10"
        stroke="url(#goldTrim)"
        strokeWidth="4"
        fill="none"
      />
      {/* Lock plate */}
      <rect x="50" y="51" width="20" height="22" rx="6" fill="url(#goldTrim)" stroke="#451A03" strokeWidth="2.5" />
      <circle cx="60" cy="60" r="3" fill="#451A03" />
      <rect x="58.5" y="61" width="3" height="6" rx="1" fill="#451A03" />
    </svg>
  );
}

/** 2. Illustrated 2D Chibi Tower Turret inside SVG arena (centered at x, y) */
export function TowerSpriteGroup({
  x,
  y,
  kind,
  level,
}: {
  x: number;
  y: number;
  kind: "laser" | "ice" | "cannon";
  level: number;
}) {
  const palette =
    kind === "laser"
      ? { base: "#1D4ED8", trim: "#38BDF8", gem: "#7DD3FC" }
      : kind === "ice"
        ? { base: "#0E7490", trim: "#67E8F9", gem: "#E0F2FE" }
        : { base: "#B45309", trim: "#FBBF24", gem: "#FEF08A" };

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Pedestal shadow */}
      <ellipse cx="0" cy="15" rx="20" ry="7" fill="#000" fillOpacity="0.4" />
      {/* Base tower body */}
      <path
        d="M-15 12 L-11 -10 L11 -10 L15 12 Z"
        fill={palette.base}
        stroke="#0F172A"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Gold/cyan collar */}
      <rect x="-13" y="-12" width="26" height="6" rx="3" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />
      {/* Cute glowing eyes on turret */}
      <circle cx="-4.5" cy="1" r="2.6" fill="#FFFFFF" />
      <circle cx="4.5" cy="1" r="2.6" fill="#FFFFFF" />
      <circle cx="-4" cy="1" r="1.3" fill="#0F172A" />
      <circle cx="5" cy="1" r="1.3" fill="#0F172A" />
      {/* Top weapon crystal / cannon */}
      {kind === "laser" && (
        <polygon points="0,-27 9,-13 0,-9 -9,-13" fill={palette.gem} stroke="#0369A1" strokeWidth="2" />
      )}
      {kind === "ice" && (
        <path
          d="M0,-28 L7,-17 L12,-14 L6,-10 L0,-12 L-6,-10 L-12,-14 L-7,-17 Z"
          fill={palette.gem}
          stroke="#0891B2"
          strokeWidth="2"
        />
      )}
      {kind === "cannon" && (
        <>
          <circle cx="0" cy="-16" r="9" fill="#334155" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="0" cy="-16" r="4.5" fill={palette.trim} />
        </>
      )}
      {/* Level stars */}
      <text x="0" y="28" textAnchor="middle" fill={palette.trim} fontSize="10" fontWeight="800">
        {"★".repeat(level)}
      </text>
    </g>
  );
}

/** 3. Cute Mischievous Chibi Virus Bug Monster inside SVG arena */
export function MonsterSpriteGroup({
  x,
  y,
  hpPct,
  isBoss,
  isSlowed,
}: {
  x: number;
  y: number;
  hpPct: number;
  isBoss: boolean;
  isSlowed: boolean;
}) {
  const s = isBoss ? 1.45 : 1;
  const bodyColor = isSlowed ? "#38BDF8" : isBoss ? "#9333EA" : "#E11D48";
  const hornColor = isBoss ? "#FACC15" : "#FDA4AF";

  return (
    <g transform={`translate(${x}, ${y})`}>
      <g transform={`scale(${s})`}>
        {/* Shadow */}
        <ellipse cx="0" cy="11" rx="11" ry="4" fill="#000" fillOpacity="0.35" />
        {/* Tiny horns / antennae */}
        <path d="M-6,-9 L-10,-16 L-2,-11" fill={hornColor} stroke="#1E1B4B" strokeWidth="1.6" />
        <path d="M6,-9 L10,-16 L2,-11" fill={hornColor} stroke="#1E1B4B" strokeWidth="1.6" />
        {/* Chibi slime bug body */}
        <path
          d="M-11,4 C-12,-8 -6,-12 0,-12 C6,-12 12,-8 11,4 C11,10 6,11 0,11 C-6,11 -11,10 -11,4 Z"
          fill={bodyColor}
          stroke="#1E1B4B"
          strokeWidth="2"
        />
        {/* Goofy expressive eyes */}
        <circle cx="-4" cy="-2" r="3.4" fill="#FFFFFF" />
        <circle cx="4" cy="-2" r="3.4" fill="#FFFFFF" />
        <circle cx="-3.2" cy="-2" r="1.6" fill="#0F172A" />
        <circle cx="4.8" cy="-2" r="1.6" fill="#0F172A" />
        {/* Mischievous grin */}
        <path d="M-4,4 Q0,7 4,4" stroke="#FFFFFF" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {isBoss && (
          <polygon points="-6,-13 -3,-20 0,-15 3,-20 6,-13" fill="#FACC15" stroke="#854D0E" strokeWidth="1.4" />
        )}
      </g>
      {/* Crisp HP bar */}
      <rect x="-16" y={isBoss ? -31 : -22} width="32" height="5" rx="2.5" fill="#0F172A" stroke="#334155" strokeWidth="1" />
      <rect
        x="-15"
        y={isBoss ? -30 : -21}
        width={Math.max(0, Math.round(30 * hpPct))}
        height="3"
        rx="1.5"
        fill={hpPct > 0.5 ? "#34D399" : hpPct > 0.25 ? "#FBBF24" : "#F43F5E"}
      />
    </g>
  );
}

/** 4. Sleek 2D Chibi Rocket Spaceship with animated plasma flame */
export function SpaceshipSvg({
  accent = "#38BDF8",
  className = "w-14 h-9",
}: {
  accent?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 96 56" className={className} fill="none" aria-hidden="true">
      {/* Animated plasma exhaust */}
      <path
        d="M24 22 L4 28 L24 34 L16 28 Z"
        fill="#F97316"
        className="animate-flame"
      />
      <path
        d="M24 25 L11 28 L24 31 Z"
        fill="#FEF08A"
        className="animate-flame"
      />
      {/* Top & bottom wings */}
      <path d="M32 18 L20 6 L44 14 Z" fill="#2563EB" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M32 38 L20 50 L44 42 Z" fill="#2563EB" stroke="#0F172A" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Hull */}
      <path
        d="M24 20 C36 12 68 12 88 28 C68 44 36 44 24 36 Z"
        fill={accent}
        stroke="#0F172A"
        strokeWidth="3"
      />
      {/* Nose stripe */}
      <path d="M72 20 C78 22 83 25 88 28 C83 31 78 34 72 36 Z" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
      {/* Cockpit window */}
      <circle cx="52" cy="28" r="8" fill="#E0F2FE" stroke="#0F172A" strokeWidth="2.5" />
      <circle cx="54" cy="26" r="2.5" fill="#FFFFFF" />
    </svg>
  );
}

/** 5. Illustrated Chibi Tug-of-War Team Character */
export function TugChibiSvg({
  team,
  className = "w-11 h-11",
}: {
  team: "blue" | "red";
  className?: string;
}) {
  const hoodie = team === "blue" ? "#38BDF8" : "#F43F5E";
  const flip = team === "red" ? "scale(-1, 1) translate(-64, 0)" : "";
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <g transform={flip}>
        {/* Head */}
        <circle cx="28" cy="20" r="13" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.8" />
        {/* Hair cap */}
        <path d="M16 17 C18 7 38 7 40 17 C34 13 22 13 16 17 Z" fill="#1E293B" />
        {/* Determined cute eyes */}
        <circle cx="32" cy="20" r="2.2" fill="#0F172A" />
        <path d="M29 26 Q33 28 36 25" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
        {/* Leaning Hoodie Body */}
        <path
          d="M16 50 L21 32 L38 33 L42 50 Z"
          fill={hoodie}
          stroke="#1E293B"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Arms grabbing rope */}
        <path d="M35 37 L54 37" stroke="#FDE68A" strokeWidth="6" strokeLinecap="round" />
        <circle cx="54" cy="37" r="4" fill="#FDE68A" stroke="#1E293B" strokeWidth="2" />
      </g>
    </svg>
  );
}

/** 6. Custom Illustrated Ocean Catch Sprites (Fishing Game) */
export function FishCatchSvg({
  id,
  className = "w-24 h-24",
}: {
  id: string;
  className?: string;
}) {
  if (id === "chest") return <TreasureChestSvg open className={className} />;

  if (id === "boot") {
    return (
      <svg viewBox="0 0 100 100" className={className} fill="none" aria-hidden="true">
        <path
          d="M32 22 H56 V56 L78 62 C84 64 86 74 78 78 H28 V22 Z"
          fill="#92400E"
          stroke="#451A03"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <rect x="28" y="74" width="54" height="8" rx="4" fill="#451A03" />
        <path d="M32 34 H56 M32 44 H56" stroke="#D97706" strokeWidth="3" />
      </svg>
    );
  }

  const colors =
    id === "shark"
      ? { body: "#64748B", belly: "#E2E8F0", fin: "#475569" }
      : id === "puffer"
        ? { body: "#FACC15", belly: "#FEF9C3", fin: "#EA580C" }
        : id === "salmon"
          ? { body: "#FB7185", belly: "#FFE4E6", fin: "#E11D48" }
          : { body: "#38BDF8", belly: "#E0F2FE", fin: "#0284C7" };

  return (
    <svg viewBox="0 0 120 88" className={className} fill="none" aria-hidden="true">
      {/* Tail fin */}
      <path d="M28 44 L8 24 L14 44 L8 64 Z" fill={colors.fin} stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
      {/* Dorsal fin */}
      <path d="M54 22 L66 6 L74 24 Z" fill={colors.fin} stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
      {/* Body */}
      <ellipse cx="66" cy="44" rx="38" ry="24" fill={colors.body} stroke="#0F172A" strokeWidth="3.5" />
      {/* Belly highlight */}
      <path d="M38 52 C50 64 82 64 96 50 C82 56 52 56 38 52 Z" fill={colors.belly} />
      {/* Cute glossy eye */}
      <circle cx="86" cy="37" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
      <circle cx="88" cy="37" r="3.5" fill="#0F172A" />
      <circle cx="89.5" cy="35.5" r="1.3" fill="#FFFFFF" />
      {/* Happy smile */}
      <path d="M84 50 Q92 54 98 48" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Side fin */}
      <path d="M56 46 Q46 58 62 58 Z" fill={colors.fin} stroke="#0F172A" strokeWidth="2.5" />
    </svg>
  );
}
