const LOGO_MAP: Record<string, { src: string; glow: string }> = {
  "sao-do-pro": {
    src: "/logos/sao-do-pro.png",
    glow: "from-red-600/35 to-amber-500/35",
  },
  wxoffice: {
    src: "/logos/wxoffice.png",
    glow: "from-blue-500/35 to-pink-500/35",
  },
  classt: {
    src: "/logos/classt.png",
    glow: "from-blue-500/30 to-pink-500/30",
  },
  boctham: {
    src: "/logos/boctham.svg",
    glow: "from-blue-600/30 to-amber-500/30",
  },
  "converter-studio-pro": {
    src: "/logos/converter-studio-pro.png",
    glow: "from-indigo-500/30 to-orange-500/30",
  },
  "personal-office": {
    src: "/logos/personal-office.svg",
    glow: "from-blue-600/25 via-emerald-500/25 to-orange-500/25",
  },
  edugame: {
    src: "/logos/edugame.svg",
    glow: "from-sky-500/35 via-blue-600/30 to-emerald-500/30",
  },
};

export function AppLogo({
  slug,
  name,
  size = "md",
  priority = false,
}: {
  slug: string;
  name: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
}) {
  const meta = LOGO_MAP[slug] ?? {
    src: "/logos/personal-office.svg",
    glow: "from-sky-500/25 to-indigo-500/25",
  };

  const px = size === "sm" ? 36 : size === "lg" ? 72 : 64;
  const dims =
    size === "sm"
      ? "h-9 w-9 min-h-9 min-w-9 rounded-xl"
      : size === "lg"
        ? "h-[72px] w-[72px] min-h-[72px] min-w-[72px] rounded-[20px]"
        : "h-16 w-16 min-h-16 min-w-16 rounded-2xl";

  return (
    <div className="relative shrink-0">
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-1.5 rounded-[22px] bg-gradient-to-br ${meta.glow} opacity-75 blur-md transition duration-300 group-hover:opacity-100`}
      />
      <img
        src={meta.src}
        alt={`Logo ${name}`}
        width={px}
        height={px}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`relative block ${dims} bg-slate-900/20 object-cover shadow-md ring-1 ring-black/10 dark:ring-white/15`}
      />
    </div>
  );
}
