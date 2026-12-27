import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppBySlug, incrementAppDownload } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const app = await getAppBySlug(slug);
  if (!app || !app.published) {
    return NextResponse.json(
      { error: "Không tìm thấy phần mềm." },
      { status: 404 },
    );
  }

  // Chong spam F5: 60s moi tinh 1 luot tai/slug/trinh duyet
  const cookieStore = await cookies();
  const cooldownKey = `qs_dl_${slug}`;
  const alreadyCounted = cookieStore.has(cooldownKey);

  if (!alreadyCounted) {
    await incrementAppDownload(slug);
  }

  const cookieOpts = {
    maxAge: 60,
    path: "/",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };

  const targetUrl = (app.downloadUrl || app.liveUrl).trim();
  const isSafeTarget =
    targetUrl.startsWith("https://") ||
    targetUrl.startsWith("http://") ||
    (targetUrl.startsWith("/") && !targetUrl.startsWith("//"));

  if (!targetUrl || !isSafeTarget) {
    const res = NextResponse.json(
      {
        message:
          "Bản cài đặt đang được cập nhật lên GitHub Releases. Vui lòng dán link tải trong trang /admin.",
        app: app.name,
        version: app.version,
      },
      { status: 200 },
    );
    if (!alreadyCounted) {
      res.cookies.set(cooldownKey, "1", cookieOpts);
    }
    return res;
  }

  const destination = targetUrl.startsWith("http")
    ? targetUrl
    : new URL(targetUrl, _req.url).toString();

  const res = NextResponse.redirect(destination, { status: 302 });
  if (!alreadyCounted) {
    res.cookies.set(cooldownKey, "1", cookieOpts);
  }
  return res;
}
