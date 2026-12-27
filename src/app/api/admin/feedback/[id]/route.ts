import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { deleteFeedback, updateFeedback } from "@/lib/store";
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
  const body = (await req.json()) as {
    status?: FeedbackStatus;
    isPublic?: boolean;
  };

  const patch: { status?: FeedbackStatus; isPublic?: boolean } = {};
  if (body.status !== undefined) {
    if (!ALLOWED_STATUS.has(body.status)) {
      return NextResponse.json({ error: "Trạng thái không hợp lệ." }, { status: 400 });
    }
    patch.status = body.status;
  }
  if (typeof body.isPublic === "boolean") {
    patch.isPublic = body.isPublic;
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Không có dữ liệu cập nhật." }, { status: 400 });
  }

  const updated = await updateFeedback(id, patch);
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
