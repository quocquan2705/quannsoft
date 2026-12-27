"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareAppButton({
  title,
  text,
  path,
}: {
  title: string;
  text: string;
  path: string;
}) {
  const [copied, setCopied] = useState(false);

  const onShare = async () => {
    const url = `${window.location.origin}${path}`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore user-cancelled share sheet or clipboard denial
    }
  };

  return (
    <button
      type="button"
      onClick={() => void onShare()}
      aria-label={`Chia sẻ ${title}`}
      className="inline-flex h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          Đã chép link
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          Chia sẻ
        </>
      )}
    </button>
  );
}
