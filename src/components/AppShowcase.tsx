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

function AppIcon({ slug }: { slug: string }) {
  const base =
    "flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-sm";
  if (slug === "classt") {
    return (
      <span className={`${base} bg-gradient-to-br from-blue-600 to-pink-500`}>
        <Monitor className="h-5 w-5" />
      </span>
    );
  }
  if (slug === "boctham") {
    return (
      <span className={`${base} bg-gradient-to-br from-amber-500 to-orange-600`}>
        <Trophy className="h-5 w-5" />
      </span>
    );
  }
  if (slug === "converter-studio-pro") {
    return (
      <span className={`${base} bg-gradient-to-br from-indigo-600 to-violet-600`}>
        <FileText className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span className={`${base} bg-gradient-to-br from-emerald-500 to-teal-600`}>
      <FileSpreadsheet className="h-5 w-5" />
    </span>
  );
}

export function AppShowcase({ apps }: { apps: AppItem[] }) {
  const [category, setCategory] = useState<"all" | AppCategory>("all");

  const visible =
    category === "all" ? apps : apps.filter((a) => a.category === category);

  const tabs: Array<{ key: "all" | AppCategory; label: string }> = [
    { key: "all", label: CATEGORY_LABELS.all },
    { key: "teacher", label: CATEGORY_LABELS.teacher },
    { key: "office", label: CATEGORY_LABELS.office },
    { key: "webapp", label: CATEGORY_LABELS.webapp },
  ];

  return (
    <section id="san-pham" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Bộ phần mềm QuannSoft
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Chọn công cụ bạn cần — tải trực tiếp, không quảng cáo, không cài phần mềm rác.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {tabs.map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategory(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {visible.map((app) => (
          <article
            key={app.slug}
            className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/5 dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-indigo-500/50"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <AppIcon slug={app.slug} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        <Link
                          href={`/apps/${app.slug}`}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          {app.name}
                        </Link>
                      </h3>
                      {app.badge && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                      v{app.version} • {app.platform} • {app.fileSize}
                    </p>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {app.tagline}
              </p>

              <ul className="mt-4 space-y-1.5">
                {app.features.slice(0, 2).map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400"
                  >
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  {app.downloads.toLocaleString("vi-VN")} lượt
                </span>
                {app.sha256 && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    SHA-256
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/apps/${app.slug}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Chi tiết
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                {app.liveUrl ? (
                  <a
                    href={`/api/download/${app.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Dùng ngay
                  </a>
                ) : (
                  <a
                    href={`/api/download/${app.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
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
