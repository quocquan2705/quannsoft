"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  LayoutGrid,
  List,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { AppCategory, AppItem } from "@/lib/types";
import { CATEGORY_LABELS } from "@/config/site";
import { AppLogo } from "@/components/AppLogo";
import { QrShareModal } from "@/components/QrShareModal";

const SPOTLIGHT_ACCENT: Record<string, string> = {
  classt:
    "from-blue-600/25 via-indigo-500/15 to-pink-500/25 border-blue-500/25",
  boctham:
    "from-blue-600/25 via-sky-500/15 to-amber-500/25 border-amber-500/25",
  "converter-studio-pro":
    "from-indigo-600/25 via-violet-500/15 to-orange-500/25 border-indigo-500/25",
  "personal-office":
    "from-emerald-600/25 via-teal-500/15 to-blue-500/25 border-emerald-500/25",
};

type SortKey = "default" | "downloads" | "name";

export function AppShowcase({ apps }: { apps: AppItem[] }) {
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [category, setCategory] = useState<"all" | AppCategory>("all");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("default");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [qrApp, setQrApp] = useState<AppItem | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const featured = apps[spotlightIndex] ?? apps[0];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = apps.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.tagline.toLowerCase().includes(q) ||
        a.platform.toLowerCase().includes(q)
      );
    });

    if (sortBy === "downloads") {
      return [...list].sort((a, b) => b.downloads - a.downloads);
    }
    if (sortBy === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, "vi"));
    }
    return list;
  }, [apps, category, query, sortBy]);

  const tabs: Array<{ key: "all" | AppCategory; label: string; count: number }> = [
    { key: "all", label: CATEGORY_LABELS.all, count: apps.length },
    {
      key: "teacher",
      label: CATEGORY_LABELS.teacher,
      count: apps.filter((a) => a.category === "teacher").length,
    },
    {
      key: "office",
      label: CATEGORY_LABELS.office,
      count: apps.filter((a) => a.category === "office").length,
    },
    {
      key: "webapp",
      label: CATEGORY_LABELS.webapp,
      count: apps.filter((a) => a.category === "webapp").length,
    },
  ];

  const copyShareUrl = async (app: AppItem) => {
    const url = `${window.location.origin}/apps/${app.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(app.slug);
      setTimeout(() => setCopiedSlug(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const stepSpotlight = (dir: -1 | 1) => {
    if (apps.length === 0) return;
    setSpotlightIndex((prev) => (prev + dir + apps.length) % apps.length);
  };

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-7 pb-10 sm:px-6">
        {/* 1. Interactive Spotlight Hero Banner */}
        {featured && (
          <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/90 shadow-xl shadow-slate-900/5 backdrop-blur-xl dark:border-white/12 dark:bg-[#0B1120]/90 dark:shadow-black/50">
            {/* Dynamic ambient aura matching active app */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-24 bg-gradient-to-br opacity-45 blur-3xl transition-all duration-500 dark:opacity-55 ${
                SPOTLIGHT_ACCENT[featured.slug] ?? "from-sky-500/20 to-indigo-500/20"
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/25"
            />

            <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              {/* Left: Featured App Info & CTA */}
              <div className="lg:col-span-7">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 dark:text-sky-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Nổi bật trên QuannSoft</span>
                  <span className="text-slate-300 dark:text-white/20">/</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    v{featured.version}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <AppLogo slug={featured.slug} name={featured.name} size="lg" priority />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                        {featured.name}
                      </h1>
                      {featured.badge && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
                          {featured.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-300">
                      {featured.tagline}
                    </p>
                  </div>
                </div>

                <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                  {featured.features.slice(0, 2).map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:border-white/8 dark:bg-white/[0.04] dark:text-slate-300"
                    >
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {/* Flagship Action Bar */}
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  {featured.liveUrl ? (
                    <a
                      href={`/api/download/${featured.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/25 ring-1 ring-white/30 transition hover:brightness-110 active:scale-[0.98]"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Mở dùng ngay
                    </a>
                  ) : (
                    <a
                      href={`/api/download/${featured.slug}`}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-6 text-xs font-bold text-white shadow-lg shadow-blue-600/30 ring-1 ring-white/25 transition hover:brightness-110 active:scale-[0.98]"
                    >
                      <Download className="h-4 w-4" />
                      Tải xuống ({featured.fileSize})
                    </a>
                  )}

                  <Link
                    href={`/apps/${featured.slug}`}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-4 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-white dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
                  >
                    Chi tiết
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => setQrApp(featured)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-4 text-xs font-semibold text-slate-800 transition hover:border-sky-400/50 dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
                  >
                    <QrCode className="h-3.5 w-3.5 text-sky-500" />
                    Mã QR
                  </button>
                </div>
              </div>

              {/* Right: Interactive 4-App Switcher Dock */}
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-3 backdrop-blur-md dark:border-white/10 dark:bg-black/30">
                  <div className="mb-2 flex items-center justify-between px-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Chọn nhanh ({spotlightIndex + 1}/{apps.length})
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => stepSpotlight(-1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:text-slate-950 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                        aria-label="Phần mềm trước"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepSpotlight(1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:text-slate-950 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                        aria-label="Phần mềm tiếp theo"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {apps.map((app, idx) => {
                      const active = idx === spotlightIndex;
                      return (
                        <button
                          key={app.slug}
                          type="button"
                          onClick={() => setSpotlightIndex(idx)}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition duration-150 ${
                            active
                              ? "border border-sky-500/40 bg-sky-500/12 shadow-sm dark:bg-sky-500/15"
                              : "border border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <AppLogo slug={app.slug} name={app.name} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                {app.name}
                              </div>
                              <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                v{app.version} • {app.platform}
                              </div>
                            </div>
                          </div>
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full transition ${
                              active
                                ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                                : "bg-slate-300 dark:bg-white/15"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. Pro Command Toolbar (Search + Filter + Sort + Grid/List Toggle) */}
        <div
          id="san-pham"
          className="mt-7 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/85 p-3 shadow-xs backdrop-blur-xl lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0B1120]/85"
        >
          {/* Left: Inline Search + Category Pills */}
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Lọc nhanh phần mềm"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Lọc nhanh phần mềm..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-10 text-xs font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-400 dark:focus:bg-white/[0.07]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Xóa từ khóa"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Lọc nhóm phần mềm"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-white/10 dark:bg-white/[0.04]"
            >
              {tabs.map((tab) => {
                const active = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(tab.key)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition duration-150 ${
                      active
                        ? "bg-white text-slate-950 shadow-xs dark:bg-sky-500 dark:text-slate-950"
                        : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        active
                          ? "text-blue-600 dark:text-slate-900"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Sort + Grid/List Switcher */}
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <select
              aria-label="Sắp xếp phần mềm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs leading-normal font-semibold text-slate-700 outline-none focus:border-sky-500 dark:border-white/10 dark:bg-[#0E1629] dark:text-slate-200"
            >
              <option value="default">Sắp xếp: Mặc định</option>
              <option value="downloads">Tải nhiều nhất</option>
              <option value="name">Tên A → Z</option>
            </select>

            <div
              className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-white/10 dark:bg-white/[0.04]"
              role="group"
              aria-label="Chế độ hiển thị"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                  viewMode === "grid"
                    ? "bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
                aria-label="Xem dạng lưới"
                title="Xem dạng lưới"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                  viewMode === "list"
                    ? "bg-white text-slate-950 shadow-xs dark:bg-white/15 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
                aria-label="Xem dạng danh sách"
                title="Xem dạng danh sách"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 3. Software Catalog (Grid or List Mode) */}
        {visible.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-12 text-center text-sm text-slate-500 dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-400">
            Không tìm thấy phần mềm nào khớp với từ khóa &ldquo;{query}&rdquo;.
          </div>
        ) : viewMode === "grid" ? (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            {visible.map((app) => (
              <article
                key={app.slug}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/50 hover:shadow-xl hover:shadow-blue-600/10 dark:border-white/10 dark:bg-[#0B1120]/90 dark:hover:border-sky-400/40 dark:hover:shadow-sky-500/10"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/20"
                />

                <div className="p-6">
                  <div className="flex items-start gap-4">
                    <AppLogo slug={app.slug} name={app.name} size="md" />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white">
                          <Link
                            href={`/apps/${app.slug}`}
                            className="transition hover:text-blue-600 dark:hover:text-sky-400"
                          >
                            {app.name}
                          </Link>
                        </h2>
                        {app.badge && (
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-600/15 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/20">
                            {app.badge}
                          </span>
                        )}
                      </div>

                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {app.tagline}
                      </p>

                      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-slate-700 dark:bg-white/8 dark:text-slate-200">
                          v{app.version}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 dark:bg-white/8">
                          <HardDrive className="h-3 w-3 opacity-70" />
                          {app.platform}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono dark:bg-white/8">
                          {app.fileSize}
                        </span>
                        {app.sha256 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            SHA-256
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Unified Action Bar with QR + Copy + Detail + Download */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3.5 dark:border-white/8 dark:bg-white/[0.025]">
                  <div className="flex items-center gap-1.5">
                    {app.downloads > 0 ? (
                      <span className="inline-flex items-center gap-1.5 pr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                        <Download className="h-3.5 w-3.5 text-sky-500" />
                        {app.downloads.toLocaleString("vi-VN")}
                      </span>
                    ) : (
                      <span className="pr-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        Miễn phí
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setQrApp(app)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
                      title="Hiện mã QR tải nhanh"
                      aria-label={`Mã QR ${app.name}`}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void copyShareUrl(app)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-sky-400 hover:text-sky-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
                      title="Sao chép link chia sẻ"
                      aria-label={`Sao chép link ${app.name}`}
                    >
                      {copiedSlug === app.slug ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/apps/${app.slug}`}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                    >
                      Chi tiết
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>

                    {app.liveUrl ? (
                      <a
                        href={`/api/download/${app.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 text-xs font-bold text-slate-950 shadow-sm shadow-emerald-600/25 transition hover:brightness-110 active:scale-[0.98]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Dùng ngay
                      </a>
                    ) : (
                      <a
                        href={`/api/download/${app.slug}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-b from-sky-400 to-blue-600 px-4 text-xs font-bold text-white shadow-sm shadow-blue-600/25 transition hover:brightness-110 active:scale-[0.98]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Tải xuống
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            {visible.map((app) => (
              <article
                key={app.slug}
                className="group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white/95 p-4 transition duration-150 hover:border-sky-400/50 sm:flex-row sm:items-center dark:border-white/10 dark:bg-[#0B1120]/90 dark:hover:border-sky-400/40"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <AppLogo slug={app.slug} name={app.name} size="sm" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                        <Link
                          href={`/apps/${app.slug}`}
                          className="hover:text-blue-600 dark:hover:text-sky-400"
                        >
                          {app.name}
                        </Link>
                      </h2>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                        v{app.version}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {app.platform} • {app.fileSize}
                        {app.downloads > 0 ? ` • ${app.downloads.toLocaleString("vi-VN")} lượt` : ""}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                      {app.tagline}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQrApp(app)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-400 hover:text-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                    title="Mã QR tải nhanh"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyShareUrl(app)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-400 hover:text-sky-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                    title="Sao chép link"
                  >
                    {copiedSlug === app.slug ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <Link
                    href={`/apps/${app.slug}`}
                    className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    Chi tiết
                  </Link>
                  {app.liveUrl ? (
                    <a
                      href={`/api/download/${app.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-3.5 text-xs font-bold text-slate-950"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Dùng ngay
                    </a>
                  ) : (
                    <a
                      href={`/api/download/${app.slug}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 px-3.5 text-xs font-bold text-white"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <QrShareModal app={qrApp} onClose={() => setQrApp(null)} />
    </>
  );
}
