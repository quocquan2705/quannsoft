"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Sparkles, ThumbsUp } from "lucide-react";
import type { AppItem, FeedbackStatus, RoadmapItem } from "@/lib/types";

const STORAGE_KEY = "quannsoft_roadmap_votes_v1";

const STATUS_META: Record<
  FeedbackStatus,
  { label: string; className: string; icon: typeof Sparkles }
> = {
  new: {
    label: "Đề xuất",
    className:
      "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300",
    icon: Sparkles,
  },
  in_progress: {
    label: "Đang làm",
    className:
      "bg-amber-50 text-amber-700 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300",
    icon: Clock,
  },
  done: {
    label: "Đã xong",
    className:
      "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300",
    icon: CheckCircle2,
  },
};

export function RoadmapStrip({
  initialItems,
  apps,
}: {
  initialItems: RoadmapItem[];
  apps: AppItem[];
}) {
  const [items, setItems] = useState<RoadmapItem[]>(initialItems);
  const [votedIds, setVotedIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setVotedIds(JSON.parse(raw) as Record<string, boolean>);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  if (items.length === 0) return null;

  const appNameBySlug = new Map(apps.map((a) => [a.slug, a.name]));

  const onVote = async (item: RoadmapItem) => {
    if (votedIds[item.id] || busyId === item.id) return;

    const nextVoted = { ...votedIds, [item.id]: true };
    setVotedIds(nextVoted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextVoted));
    } catch {
      // ignore storage errors
    }

    // Optimistic increment
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, votes: it.votes + 1 } : it)),
    );

    if (item.isBuiltIn) return;

    setBusyId(item.id);
    try {
      const res = await fetch("/api/roadmap/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id }),
      });
      if (res.ok) {
        const json = (await res.json()) as { votes?: number };
        if (typeof json.votes === "number") {
          setItems((prev) =>
            prev.map((it) =>
              it.id === item.id ? { ...it, votes: json.votes! } : it,
            ),
          );
        }
      }
    } catch {
      // keep optimistic count on transient network error
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      aria-label="Lộ trình phát triển và bình chọn tính năng"
      className="mx-auto max-w-6xl px-4 pb-8 sm:px-6"
    >
      <div className="rounded-3xl border border-slate-200/90 bg-white/85 p-5 shadow-xs backdrop-blur-md sm:p-6 dark:border-white/10 dark:bg-[#0E1525]/80">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-extrabold tracking-tight text-slate-950 sm:text-base dark:text-white">
              Đang phát triển & Bình chọn tính năng
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Bấm 👍 để ưu tiên tính năng bạn muốn QuannSoft hoàn thiện sớm nhất.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-sky-500/15 dark:text-sky-300">
            Lộ trình công khai
          </span>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {items.map((item) => {
            const meta = STATUS_META[item.status] ?? STATUS_META.new;
            const StatusIcon = meta.icon;
            const voted = Boolean(votedIds[item.id]);
            const appLabel =
              appNameBySlug.get(item.appSlug) ??
              (item.appSlug === "general" ? "Hệ sinh thái" : item.appSlug);

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 dark:border-white/8 dark:bg-white/[0.03]"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {meta.label}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200/80 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                      {appLabel}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed font-medium text-slate-800 dark:text-slate-200">
                    {item.message}
                  </p>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={voted || busyId === item.id}
                    onClick={() => void onVote(item)}
                    aria-label={`Bình chọn cho: ${item.message}`}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition ${
                      voted
                        ? "bg-blue-600 text-white dark:bg-sky-500 dark:text-slate-950"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span className="font-mono">{item.votes}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
