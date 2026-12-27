import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { upvoteFeedback } from "@/lib/store";

export async function POST(req: Request) {
  const rl = checkRateLimit("roadmap-vote", req, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Thao tác quá nhanh. Vui lòng thử lại sau ít phút." },
      { status: 429 },
    );
  }
  try {
    const body = (await req.json()) as { id?: string };
    const id = String(body.id ?? "").trim();
    if (!id || id.length > 80) {
      return NextResponse.json({ error: "Mã mục bình chọn không hợp lệ." }, { status: 400 });
    }

    const votes = await upvoteFeedback(id);
    if (votes === null) {
      return NextResponse.json({ error: "Không tìm thấy mục công khai." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, votes });
  } catch {
    return NextResponse.json({ error: "Không thể ghi nhận bình chọn." }, { status: 500 });
  }
}
