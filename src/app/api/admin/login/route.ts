import { NextResponse } from "next/server";
import { setAdminSessionCookie, verifyPassword } from "@/lib/auth";

// shortcut: in-memory rate-limit theo IP (du cho serverless instance / 1 nguoi dung; nang cap len Upstash Redis neu luu luong cao)
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const now = Date.now();
  const record = attempts.get(ip);

  if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
    const waitMin = Math.ceil((record.resetAt - now) / 60000);
    return NextResponse.json(
      {
        error: `Thử sai quá nhiều lần. Vui lòng thử lại sau ${waitMin} phút.`,
      },
      { status: 429 },
    );
  }

  try {
    const body = (await req.json()) as { password?: string };
    const password = String(body.password ?? "");

    if (!verifyPassword(password)) {
      const nextCount = record && record.resetAt > now ? record.count + 1 : 1;
      attempts.set(ip, {
        count: nextCount,
        resetAt: record && record.resetAt > now ? record.resetAt : now + WINDOW_MS,
      });
      return NextResponse.json(
        { error: "Mật khẩu quản trị không đúng." },
        { status: 401 },
      );
    }

    attempts.delete(ip);
    await setAdminSessionCookie();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
}
