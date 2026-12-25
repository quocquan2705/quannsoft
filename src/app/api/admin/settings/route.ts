import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { updateSiteSettings } from "@/lib/store";

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      announcement?: string;
      announcementActive?: boolean;
    };
    const settings = await updateSiteSettings({
      announcement: String(body.announcement ?? "").slice(0, 240),
      announcementActive: Boolean(body.announcementActive),
    });
    return NextResponse.json({ ok: true, settings });
  } catch {
    return NextResponse.json({ error: "Không thể lưu cấu hình." }, { status: 400 });
  }
}
