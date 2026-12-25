"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyHashButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-500" />
          Đã chép
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          Chép
        </>
      )}
    </button>
  );
}
