import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { addFeedback } from "@/lib/store";
import type { FeedbackKind } from "@/lib/types";

const ALLOWED_KINDS = new Set<FeedbackKind>(["bug", "feature", "question"]);

export async function POST(req: Request) {
  const rl = checkRateLimit("feedback", req, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Bạn gửi quá nhiều phản hồi liên tiếp. Vui lòng thử lại sau ít phút." },
      { status: 429 },
    );
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const senderName = String(body.senderName ?? "").trim();
    const contact = String(body.contact ?? "").trim();
    const appSlug = String(body.appSlug ?? "general").trim().slice(0, 64);
    const kind = String(body.kind ?? "question") as FeedbackKind;
    const message = String(body.message ?? "").trim();

    if (senderName.length < 2 || senderName.length > 80) {
      return NextResponse.json(
        { error: "Vui lòng nhập tên (2–80 ký tự)." },
        { status: 400 },
      );
    }
    if (!ALLOWED_KINDS.has(kind)) {
      return NextResponse.json({ error: "Loại phản hồi không hợp lệ." }, { status: 400 });
    }
    if (message.length < 8 || message.length > 1500) {
      return NextResponse.json(
        { error: "Nội dung cần từ 8 đến 1500 ký tự." },
        { status: 400 },
      );
    }

    const created = await addFeedback({
      appSlug,
      senderName,
      contact: contact.slice(0, 120),
      kind,
      message,
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Không thể gửi phản hồi lúc này." },
      { status: 400 },
    );
  }
}
