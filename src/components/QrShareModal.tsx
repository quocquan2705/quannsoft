"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, QrCode, X } from "lucide-react";
import type { AppItem } from "@/lib/types";
import { AppLogo } from "@/components/AppLogo";

export function QrShareModal({
  app,
  onClose,
}: {
  app: AppItem | null;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"download" | "page">("download");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://quannsoft.vercel.app";

  const targetUrl = app
    ? mode === "download"
      ? `${origin}/api/download/${app.slug}`
      : `${origin}/apps/${app.slug}`
    : "";

  useEffect(() => {
    if (!app || !targetUrl) return;
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 2,
      color: { dark: "#090D16", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [app, targetUrl]);

  useEffect(() => {
    if (!app) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app, onClose]);

  if (!app) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/12 dark:bg-[#0C1222]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <AppLogo slug={app.slug} name={app.name} size="sm" />
            <div>
              <h2
                id="qr-modal-title"
                className="font-display text-sm font-bold text-slate-950 dark:text-white"
              >
                Chia sẻ {app.name}
              </h2>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                v{app.version} • {app.platform}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Đóng mã QR"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {/* Switch: Direct Download vs App Page */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold dark:border-white/10 dark:bg-white/5">
            <button
              type="button"
              onClick={() => setMode("download")}
              className={`h-8 rounded-lg transition ${
                mode === "download"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Link tải trực tiếp
            </button>
            <button
              type="button"
              onClick={() => setMode("page")}
              className={`h-8 rounded-lg transition ${
                mode === "page"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-sky-500 dark:text-slate-950"
                  : "text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Link trang chi tiết
            </button>
          </div>

          {/* High-contrast scannable QR card */}
          <div className="mt-4 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Mã QR tải ${app.name}`}
                width={208}
                height={208}
                className="h-52 w-52 rounded-xl bg-white p-2 shadow-sm"
              />
            ) : (
              <div className="flex h-52 w-52 items-center justify-center rounded-xl bg-white/10">
                <QrCode className="h-10 w-10 animate-pulse text-slate-400" />
              </div>
            )}
            <p className="mt-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
              Quét bằng camera điện thoại hoặc Zalo để{" "}
              {mode === "download" ? "tải ngay" : "mở trang phần mềm"}
            </p>
          </div>

          <div className="mt-3 truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-600 dark:border-white/10 dark:bg-black/30 dark:text-slate-300">
            {targetUrl}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-white/12 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Đã chép link
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Sao chép link
                </>
              )}
            </button>

            <a
              href={qrDataUrl || "#"}
              download={`QR-${app.slug}.png`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-sky-500 to-blue-600 text-xs font-semibold text-white shadow-sm shadow-blue-600/30 transition hover:from-sky-400 hover:to-blue-500"
            >
              <Download className="h-3.5 w-3.5" />
              Tải ảnh QR
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
