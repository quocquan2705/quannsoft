"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Send, Sparkles, X } from "lucide-react";
import type { ChatAction } from "@/lib/assistant";
import { SITE } from "@/config/site";

interface ChatMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: ChatAction[];
}

const ZALO_URL = `https://zalo.me/${SITE.zaloContact.replace(/\s+/g, "")}`;

const QUICK_PROMPTS = [
  "Hướng dẫn cài đặt & vượt cảnh báo Windows",
  "Cách kích hoạt key phần mềm",
  "Tư vấn chọn phần mềm cho giáo viên",
  "Liên hệ Zalo hỗ trợ",
];

const INITIAL_MESSAGE: ChatMsg = {
  id: "welcome",
  role: "assistant",
  text:
    `Chào thầy/cô! Mình là **QuannBot** — trợ lý nhỏ của ${SITE.name}.\n` +
    `Mình có thể giải thích tính năng từng phần mềm, hướng dẫn cài đặt hoặc kết nối Zalo **${SITE.zaloContact}** để kích hoạt key nhanh nhé!`,
  actions: [
    { label: `Zalo kích hoạt key (${SITE.zaloContact})`, href: ZALO_URL, external: true },
  ],
};

function renderFormattedText(text: string) {
  return text.split("\n").map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className={i > 0 ? "mt-1.5" : ""}>
        {parts.map((part, j) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={j} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={j}>{part}</span>
          ),
        )}
      </p>
    );
  });
}

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  if (pathname.startsWith("/admin") || pathname.startsWith("/edugame/play")) {
    return null;
  }

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory
            .filter((m) => m.id !== "welcome")
            .slice(-6)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        actions?: ChatAction[];
        error?: string;
      };
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text:
            json.reply ||
            json.error ||
            `Hiện chưa kết nối được. Thầy/cô nhắn trực tiếp Zalo **${SITE.zaloContact}** để được hỗ trợ ngay nhé.`,
          actions: json.actions,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: `Mạng đang gián đoạn. Thầy/cô có thể nhắn trực tiếp Zalo **${SITE.zaloContact}** để được hỗ trợ ngay.`,
          actions: [{ label: `Nhắn Zalo ${SITE.zaloContact}`, href: ZALO_URL, external: true }],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Trợ lý ${SITE.name}`}
          className="flex h-[530px] max-h-[82vh] w-[calc(100vw-2rem)] max-w-[384px] flex-col overflow-hidden rounded-[28px] border border-sky-200/80 bg-white shadow-2xl shadow-blue-900/20 dark:border-sky-400/20 dark:bg-[#0B1220]"
        >
          {/* Cute Robot Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#0f172a] via-[#1d4ed8] to-[#0ea5e9] px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  src="/logos/quannbot.svg"
                  alt="QuannBot"
                  width={42}
                  height={42}
                  className="h-[42px] w-[42px] rounded-full shadow-md ring-2 ring-white/40"
                />
                <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#1d4ed8]" />
              </div>
              <div className="leading-tight">
                <div className="flex items-center gap-1.5 text-sm font-bold">
                  <span>QuannBot</span>
                  <Sparkles className="h-3.5 w-3.5 text-yellow-200" />
                </div>
                <span className="text-[11px] text-sky-100">
                  Trợ lý cài đặt &amp; kích hoạt key
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1.5 text-sky-100 transition hover:bg-white/15 hover:text-white"
              aria-label="Đóng hộp chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="flex-1 space-y-3.5 overflow-y-auto bg-gradient-to-b from-sky-50/50 to-slate-50 p-4 text-xs leading-relaxed dark:from-[#09101E] dark:to-[#070C17]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <img
                    src="/logos/quannbot.svg"
                    alt=""
                    aria-hidden="true"
                    width={28}
                    height={28}
                    className="h-7 w-7 shrink-0 rounded-full shadow-xs ring-1 ring-sky-200 dark:ring-white/15"
                  />
                )}

                <div
                  className={`flex max-w-[82%] flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 ${
                      msg.role === "user"
                        ? "rounded-br-sm bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-sm"
                        : "rounded-bl-sm border border-slate-200/90 bg-white text-slate-800 shadow-2xs dark:border-white/10 dark:bg-[#111B2E] dark:text-slate-100"
                    }`}
                  >
                    {renderFormattedText(msg.text)}
                  </div>

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.actions.map((act) =>
                        act.external ? (
                          <a
                            key={act.href + act.label}
                            href={act.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-sky-100 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25"
                          >
                            {act.label}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <Link
                            key={act.href + act.label}
                            href={act.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-sky-300 hover:text-blue-700 dark:border-white/12 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                          >
                            {act.label}
                          </Link>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2">
                <img
                  src="/logos/quannbot.svg"
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-full"
                />
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-[#111B2E]">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-400" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-pink-400 [animation-delay:240ms]" />
                </div>
              </div>
            )}

            {messages.length <= 1 && (
              <div className="pt-1 pl-9">
                <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Hỏi nhanh QuannBot:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-full border border-sky-200/80 bg-white px-3 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-blue-400 hover:bg-sky-50 hover:text-blue-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0B1220]"
          >
            <input
              type="text"
              aria-label="Nhập câu hỏi cho QuannBot"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhắn hỏi QuannBot nhé..."
              className="h-10 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white dark:border-white/12 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-sm transition hover:brightness-110 disabled:opacity-50"
              aria-label="Gửi câu hỏi"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở QuannBot trợ lý QuannSoft"
          className="group flex items-center gap-2.5 rounded-full border border-sky-300/60 bg-white/95 py-1.5 pr-4 pl-1.5 text-left shadow-xl shadow-blue-600/20 backdrop-blur-md transition duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-sky-500/30 active:scale-[0.98] dark:border-sky-400/35 dark:bg-[#0E172A]/95"
        >
          <span className="relative shrink-0">
            <img
              src="/logos/quannbot.svg"
              alt="QuannBot"
              width={46}
              height={46}
              className="h-[46px] w-[46px] rounded-full shadow-md transition duration-300 group-hover:rotate-6 group-hover:scale-105"
            />
            <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0E172A]" />
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-xs font-bold text-slate-900 dark:text-white">
              QuannBot
            </span>
            <span className="block text-[10.5px] font-medium text-blue-600 dark:text-sky-300">
              Cần hỗ trợ? Hỏi mình nhé!
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
