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

let cachedModelName: string | null = null;

async function pickAvailableModel(apiKey: string): Promise<string[]> {
  if (cachedModelName) return [cachedModelName];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
      {
        headers: { "x-goog-api-key": apiKey },
        signal: controller.signal,
      },
    );
    if (!res.ok) return ["models/gemini-flash-latest"];
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const candidates = (data.models ?? [])
      .filter(
        (m) =>
          m.name &&
          m.supportedGenerationMethods?.includes("generateContent") &&
          /gemini/i.test(m.name) &&
          !/embedding|imagen|veo|tts|audio|image|robotics|computer-use|deep-research|omni/i.test(m.name),
      )
      .map((m) => m.name!);

    // Uu tien cac model flash moi nhat (sap xep giam dan theo ten)
    const flashModels = candidates
      .filter((n) => /flash/i.test(n) && !/lite/i.test(n))
      .sort()
      .reverse();
    const otherFlash = candidates
      .filter((n) => /flash/i.test(n) && /lite/i.test(n))
      .sort()
      .reverse();

    const ordered = Array.from(
      new Set([
        "models/gemini-flash-latest",
        "models/gemini-flash-lite-latest",
        ...flashModels,
        ...otherFlash,
        ...candidates,
      ]),
    ).slice(0, 5);

    return ordered.length > 0 ? ordered : ["models/gemini-flash-latest"];
  } catch {
    return ["models/gemini-flash-latest"];
  } finally {
    clearTimeout(timer);
  }
}

async function askGemini(
  message: string,
  history: HistoryTurn[],
): Promise<{ text: string | null; reason: string; model?: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { text: null, reason: "missing_key" };

  const contents = [
    ...history.slice(-6).map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.text.slice(0, 600) }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const models = await pickAvailableModel(apiKey);
  const errors: string[] = [];

  for (const modelName of models) {
    const cleanModel = modelName.startsWith("models/") ? modelName : `models/${modelName}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/${cleanModel}:generateContent`;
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
            maxOutputTokens: 800,
          },
        }),
      });
      if (!res.ok) {
        let msg = "";
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          msg = (errJson.error?.message || "").slice(0, 100);
        } catch {
          // ignore parse error
        }
        errors.push(`${cleanModel}:${res.status}:${msg}`);
        if (cachedModelName === cleanModel) cachedModelName = null;
        continue;
      }
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      if (text) {
        cachedModelName = cleanModel;
        return { text, reason: "ok", model: cleanModel };
      }
      errors.push(`${cleanModel}:empty`);
    } catch {
      errors.push(`${cleanModel}:timeout`);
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
