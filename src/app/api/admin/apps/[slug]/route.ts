import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminAuthenticated } from "@/lib/auth";
import { updateApp } from "@/lib/store";

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  return url.startsWith("https://") || url.startsWith("http://") || url.startsWith("/");
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { slug } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;

    const downloadUrl =
      typeof body.downloadUrl === "string" ? body.downloadUrl.trim() : undefined;
    const liveUrl =
      typeof body.liveUrl === "string" ? body.liveUrl.trim() : undefined;
    const virustotalUrl =
      typeof body.virustotalUrl === "string" ? body.virustotalUrl.trim() : undefined;
    const demoVideoUrl =
      typeof body.demoVideoUrl === "string" ? body.demoVideoUrl.trim() : undefined;

    if (
      (downloadUrl !== undefined && !isSafeUrl(downloadUrl)) ||
      (liveUrl !== undefined && !isSafeUrl(liveUrl)) ||
      (virustotalUrl !== undefined && !isSafeUrl(virustotalUrl)) ||
      (demoVideoUrl !== undefined && !isSafeUrl(demoVideoUrl))
    ) {
      return NextResponse.json(
        { error: "URL phải bắt đầu bằng https://, http:// hoặc /." },
        { status: 400 },
      );
    }

    const features = Array.isArray(body.features)
      ? body.features
          .map((x) => String(x).trim())
          .filter(Boolean)
          .slice(0, 12)
      : undefined;

    const faq = Array.isArray(body.faq)
      ? body.faq
          .map((item) => {
            const rec = item as { q?: unknown; a?: unknown };
            return {
              q: String(rec?.q ?? "").trim(),
              a: String(rec?.a ?? "").trim(),
            };
          })
          .filter((item) => item.q.length > 0 && item.a.length > 0)
          .slice(0, 10)
      : undefined;

    const updated = await updateApp(slug, {
      ...(typeof body.version === "string" ? { version: body.version.trim() } : {}),
      ...(typeof body.fileSize === "string" ? { fileSize: body.fileSize.trim() } : {}),
      ...(typeof body.badge === "string" ? { badge: body.badge.trim() } : {}),
      ...(typeof body.tagline === "string" ? { tagline: body.tagline.trim() } : {}),
      ...(typeof body.githubRepo === "string"
        ? { githubRepo: body.githubRepo.trim() }
        : {}),
      ...(typeof body.sha256 === "string" ? { sha256: body.sha256.trim() } : {}),
      ...(typeof body.published === "boolean" ? { published: body.published } : {}),
      ...(downloadUrl !== undefined ? { downloadUrl } : {}),
      ...(liveUrl !== undefined ? { liveUrl } : {}),
      ...(virustotalUrl !== undefined ? { virustotalUrl } : {}),
      ...(demoVideoUrl !== undefined ? { demoVideoUrl } : {}),
      ...(features !== undefined ? { features } : {}),
      ...(faq !== undefined ? { faq } : {}),
    });

    if (!updated) {
      return NextResponse.json({ error: "Không tìm thấy ứng dụng." }, { status: 404 });
    }
    revalidatePath("/");
    revalidatePath(`/apps/${slug}`);
    return NextResponse.json({ ok: true, app: updated });
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Không thể cập nhật.";
    return NextResponse.json(
      { error: `Lưu thất bại: ${detail}` },
      { status: 500 },
    );
  }
}
