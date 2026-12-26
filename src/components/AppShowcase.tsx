"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Monitor,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import type { AppCategory, AppItem } from "@/lib/types";
import { CATEGORY_LABELS } from "@/config/site";

function AppMark({ slug }: { slug: string }) {
  const base =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-white";
  if (slug === "classt") {
    return (
      <span className={`${base} border-blue-600/20 bg-blue-600`}>
        <Monitor className="h-5 w-5" />
      </span>
    );
  }
  if (slug === "boctham") {
    return (
      <span className={`${base} border-amber-600/20 bg-amber-600`}>
        <Trophy className="h-5 w-5" />
      </span>
    );
  }
  if (slug === "converter-studio-pro") {
    return (
      <span className={`${base} border-teal-700/20 bg-teal-700`}>
        <FileText className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span className={`${base} border-emerald-600/20 bg-emerald-600`}>
      <FileSpreadsheet className="h-5 w-5" />
    </span>
  );
}

export function AppShowcase({ apps }: { apps: AppItem[] }) {
  const [category, setCategory] = useState<"all" | AppCategory>("all");

  const visible =
    category === "all" ? apps : apps.filter((a) => a.category === category);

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

  return (
    <section id="san-pham" className="mx-auto max-w-5xl px-4 pt-8 pb-10 sm:px-6">
      {/* Compact Header + Segmented Filter Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end dark:border-zinc-800">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
            Phần mềm cho giáo viên &amp; văn phòng
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Miễn phí tải về, gọn nhẹ, chạy trực tiếp không quảng cáo.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Lọc theo nhóm phần mềm"
          className="inline-flex w-fit items-center rounded-lg border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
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
                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition duration-150 ${
                  active
                    ? "bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] ${
                    active ? "text-teal-700 dark:text-teal-400" : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Precision 2-Column Software Grid */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {visible.map((app) => (
          <article
            key={app.slug}
            className="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white transition duration-150 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#111114] dark:hover:border-zinc-700"
          >
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AppMark slug={app.slug} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-bold text-zinc-950 dark:text-white">
                        <Link
                          href={`/apps/${app.slug}`}
                          className="hover:text-teal-700 dark:hover:text-teal-400"
                        >
                          {app.name}
                        </Link>
                      </h2>
                      {app.badge && (
                        <span className="rounded-md border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300">
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        v{app.version}
                      </span>
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-medium dark:bg-zinc-800">
                        {app.platform}
                      </span>
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono dark:bg-zinc-800">
                        {app.fileSize}
                      </span>
                    </div>
                  </div>
                </div>

                {app.sha256 && (
                  <span
                    title="Có mã kiểm chứng SHA-256"
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    SHA-256
                  </span>
                )}
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {app.tagline}
              </p>
            </div>

            {/* Unified Action Bar */}
            <div className="flex items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/70 px-5 py-3 dark:border-zinc-800/80 dark:bg-zinc-900/40">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <Download className="h-3.5 w-3.5" />
                <span>{app.downloads.toLocaleString("vi-VN")} lượt</span>
              </span>

              <div className="flex items-center gap-2">
                <Link
                  href={`/apps/${app.slug}`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 transition duration-150 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Chi tiết
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                {app.liveUrl ? (
                  <a
                    href={`/api/download/${app.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white transition duration-150 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Dùng ngay
                  </a>
                ) : (
                  <a
                    href={`/api/download/${app.slug}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-xs font-semibold text-white transition duration-150 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Tải về
                  </a>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
