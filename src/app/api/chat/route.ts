import { NextResponse } from "next/server";
import { buildLocalReply, buildSystemPrompt } from "@/lib/assistant";

// shortcut: in-memory rate-limit theo IP (20 tin nhan / 10 phut) de bao ve quota Gemini mien phi
const WINDOW_MS = 10 * 60 * 1000;
const MAX_MESSAGES = 20;
const bucket = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

interface HistoryTurn {
  role: "user" | "assistant";
  text: string;
}

async function askGemini(
  message: string,
  history: HistoryTurn[],
): Promise<{ text: string | null; reason: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { text: null, reason: "missing_key" };

  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.text.slice(0, 600) }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  // Luon thu Google AI Studio (generativelanguage.googleapis.com) truoc —
  // Google AI Studio 2026 cap ca key AIza... lan AQ.... cho free tier.
  const endpoints = [
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    ...(apiKey.startsWith("AQ.")
      ? [
          "https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent",
        ]
      : []),
  ];

  const errors: string[] = [];
  for (const url of endpoints) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600,
            ...(url.includes("gemini-2.5") ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
        }),
      });
      if (!res.ok) {
        let msg = "";
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          msg = (errJson.error?.message || "").slice(0, 120);
        } catch {
          // ignore parse error
        }
        const host = url.includes("aiplatform") ? "vertex" : "aistudio";
        errors.push(`${host}:${res.status}:${msg}`);
        continue;
      }
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim();
      if (text) return { text, reason: "ok" };
      errors.push("empty_response");
    } catch {
      errors.push("network_or_timeout");
    } finally {
      clearTimeout(timer);
    }
  }
  return { text: null, reason: errors.join(" | ") || "unknown" };
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const now = Date.now();
  const rec = bucket.get(ip);

  if (rec && rec.resetAt > now && rec.count >= MAX_MESSAGES) {
    return NextResponse.json(
      { error: "Bạn đang hỏi quá nhanh, vui lòng đợi vài phút rồi thử lại nhé." },
      { status: 429 },
    );
  }
  bucket.set(ip, {
    count: rec && rec.resetAt > now ? rec.count + 1 : 1,
    resetAt: rec && rec.resetAt > now ? rec.resetAt : now + WINDOW_MS,
  });

  try {
    const body = (await req.json()) as {
      message?: unknown;
      history?: unknown;
    };
    const message = String(body.message ?? "").trim();
    if (message.length < 2 || message.length > 600) {
      return NextResponse.json(
        { error: "Vui lòng nhập câu hỏi từ 2 đến 600 ký tự." },
        { status: 400 },
      );
    }

    const history: HistoryTurn[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (x): x is HistoryTurn =>
              Boolean(x) &&
              typeof (x as HistoryTurn).text === "string" &&
              ((x as HistoryTurn).role === "user" || (x as HistoryTurn).role === "assistant"),
          )
          .slice(-6)
      : [];

    const fallback = buildLocalReply(message);
    const ai = await askGemini(message, history);

    return NextResponse.json({
      reply: ai.text || fallback.reply,
      actions: fallback.actions,
      mode: ai.text ? "ai" : "smart",
      ...(ai.text ? {} : { aiReason: ai.reason }),
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể xử lý câu hỏi lúc này." },
      { status: 400 },
    );
  }
}
