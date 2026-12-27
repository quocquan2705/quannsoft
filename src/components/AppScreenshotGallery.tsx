"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Monitor, Play, X } from "lucide-react";
import type { AppScreenshot } from "@/lib/types";

function extractYoutubeId(url?: string): string | null {
  if (!url) return null;
  const m = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/i,
  );
  return m ? m[1] : null;
}

export function AppScreenshotGallery({
  screenshots,
  demoVideoUrl,
  appName,
}: {
  screenshots?: AppScreenshot[];
  demoVideoUrl?: string;
  appName: string;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(false);
  const ytId = extractYoutubeId(demoVideoUrl);

  const count = screenshots?.length ?? 0;
  const step = (dir: -1 | 1) => {
    if (count <= 1) return;
    setActiveIdx((prev) => (prev + dir + count) % count);
  };

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      else if (e.key === "ArrowLeft") setActiveIdx((prev) => (count > 1 ? (prev - 1 + count) % count : prev));
      else if (e.key === "ArrowRight") setActiveIdx((prev) => (count > 1 ? (prev + 1) % count : prev));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, count]);

  if ((!screenshots || screenshots.length === 0) && !ytId) return null;
  const current = screenshots?.[activeIdx] ?? screenshots?.[0];

  return (
    <>
      {current && (
        <section
          aria-label={`Ảnh giao diện ${appName}`}
          className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90"
        >
          {/* Window-style preview bar */}
          <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/90 px-4 py-2.5 dark:border-white/8 dark:bg-white/[0.03]">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </span>
              <span className="ml-1 inline-flex items-center gap-1.5 truncate text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Monitor className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-sky-400" />
                <span className="truncate">
                  Ảnh giao diện thực tế{count > 1 ? ` (${activeIdx + 1}/${count})` : ""}
                </span>
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Ảnh trước"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Ảnh tiếp theo"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
              >
                <Maximize2 className="h-3 w-3" />
                Phóng to
              </button>
            </div>
          </div>

          {/* Main clickable screenshot (fixed 16:10 prevents CLS on thumbnail switch) */}
          <div className="bg-slate-100/80 p-3 sm:p-4 dark:bg-black/30">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="group relative block aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200/90 bg-slate-950/90 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-white/10"
              aria-label={`Phóng to ảnh: ${current.caption}`}
            >
              <img
                src={current.src}
                alt={`${appName} — ${current.caption}`}
                width={1400}
                height={875}
                loading="eager"
                decoding="async"
                className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.01]"
              />
            </button>
            <p className="mt-2.5 text-center text-xs text-slate-600 dark:text-slate-400">
              {current.caption}
            </p>

            {screenshots && screenshots.length > 1 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {screenshots.map((shot, idx) => (
                  <button
                    key={shot.src}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`overflow-hidden rounded-lg border-2 transition ${
                      idx === activeIdx
                        ? "border-blue-500 ring-2 ring-blue-500/20"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    aria-label={`Xem ảnh ${idx + 1}: ${shot.caption}`}
                  >
                    <img
                      src={shot.src}
                      alt={shot.caption}
                      width={120}
                      height={75}
                      loading="lazy"
                      className="h-14 w-24 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {ytId && (
        <section
          aria-label={`Video hướng dẫn ${appName}`}
          className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs dark:border-white/10 dark:bg-[#0E1525]/90"
        >
          <div className="flex items-center gap-2 border-b border-slate-200/80 bg-slate-50/90 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-white/8 dark:bg-white/[0.03] dark:text-slate-300">
            <Play className="h-3.5 w-3.5 text-rose-500" />
            <span>Video giới thiệu nhanh</span>
          </div>
          <div className="relative aspect-video w-full bg-slate-950">
            {playingVideo ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0`}
                title={`Video giới thiệu ${appName}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlayingVideo(true)}
                aria-label={`Phát video giới thiệu ${appName}`}
                className="group relative flex h-full w-full items-center justify-center"
              >
                <img
                  src={`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`}
                  alt={`Ảnh đại diện video ${appName}`}
                  width={480}
                  height={360}
                  loading="lazy"
                  className="h-full w-full object-cover opacity-85 transition group-hover:opacity-100"
                />
                <span className="absolute inline-flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 text-white shadow-xl transition group-hover:scale-110">
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {lightboxOpen && current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Xem phóng to ${appName}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-white/15 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <p className="truncate text-xs font-semibold text-slate-200">
                {appName} — {current.caption}
              </p>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-slate-200 transition hover:bg-white/20"
                aria-label="Đóng ảnh phóng to"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-black/50 p-2 sm:p-4">
              <img
                src={current.src}
                alt={`${appName} — ${current.caption}`}
                width={1400}
                height={875}
                className="mx-auto h-auto max-h-[76vh] w-auto rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
