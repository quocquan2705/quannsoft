import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteFeedback, updateFeedbackStatus } from "@/lib/store";
import type { FeedbackStatus } from "@/lib/types";

const ALLOWED_STATUS = new Set<FeedbackStatus>(["new", "in_progress", "done"]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await req.json()) as { status?: FeedbackStatus };
  if (!body.status || !ALLOWED_STATUS.has(body.status)) {
    return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
  }

  const updated = await updateFeedbackStatus(id, body.status);
  if (!updated) {
    return NextResponse.json({ error: "Không tìm thấy phản hồi." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, feedback: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const ok = await deleteFeedback(id);
  if (!ok) {
    return NextResponse.json({ error: "Không tìm thấy phản hồi." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
