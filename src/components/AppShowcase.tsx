"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  HardDrive,
  ShieldCheck,
} from "lucide-react";
import type { AppCategory, AppItem } from "@/lib/types";
import { CATEGORY_LABELS } from "@/config/site";
import { AppLogo } from "@/components/AppLogo";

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
    <section id="san-pham" className="mx-auto max-w-6xl px-4 pt-10 pb-10 sm:px-6">
      {/* Compact Editorial Header + Tactile Pill Segmented Bar */}
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
            Kho phần mềm QuannSoft
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base dark:text-slate-400">
            Công cụ cho giáo viên &amp; văn phòng — tải miễn phí, cài là chạy.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Lọc theo nhóm phần mềm"
          className="inline-flex w-fit items-center gap-1 rounded-full border border-slate-200/90 bg-white/85 p-1.5 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-white/5"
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
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition duration-150 ${
                  active
                    ? "bg-slate-950 text-white shadow-sm dark:bg-white dark:text-slate-950"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[10px] ${
                    active
                      ? "text-sky-300 dark:text-blue-600"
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

      {/* Flagship App Store Cards */}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {visible.map((app) => (
          <article
            key={app.slug}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-[0_8px_30px_rgba(15,23,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-300/80 hover:shadow-[0_16px_40px_rgba(37,99,235,0.09)] dark:border-white/10 dark:bg-[#0E1525]/90 dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)] dark:hover:border-sky-400/35"
          >
            {/* Subtle top highlight hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/20"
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

                  <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-slate-700 dark:bg-white/8 dark:text-slate-200">
                      v{app.version}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-white/8">
                      <HardDrive className="h-3 w-3 opacity-70" />
                      {app.platform}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono dark:bg-white/8">
                      {app.fileSize}
                    </span>
                    {app.sha256 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <ShieldCheck className="h-3 w-3" />
                        SHA-256
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Unified Tactile Action Bar */}
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/75 px-6 py-3.5 dark:border-white/8 dark:bg-white/[0.03]">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Download className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                <span>{app.downloads.toLocaleString("vi-VN")} lượt</span>
              </span>

              <div className="flex items-center gap-2">
                <Link
                  href={`/apps/${app.slug}`}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-xs transition duration-150 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  Chi tiết
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                {app.liveUrl ? (
                  <a
                    href={`/api/download/${app.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 px-5 text-xs font-semibold text-white shadow-sm shadow-emerald-600/25 ring-1 ring-white/20 transition duration-150 hover:from-emerald-400 hover:to-emerald-500 active:scale-[0.98]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Dùng ngay
                  </a>
                ) : (
                  <a
                    href={`/api/download/${app.slug}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-b from-blue-600 to-blue-700 px-5 text-xs font-semibold text-white shadow-sm shadow-blue-600/25 ring-1 ring-white/20 transition duration-150 hover:from-blue-500 hover:to-blue-600 active:scale-[0.98]"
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
    </section>
  );
}
