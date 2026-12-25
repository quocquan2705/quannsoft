import { NextResponse } from "next/server";
import { getAppBySlug } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const app = await getAppBySlug(slug);
  if (!app || !app.published) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      slug: app.slug,
      name: app.name,
      version: app.version,
      downloadUrl: app.downloadUrl || null,
      sha256: app.sha256 || null,
      fileSize: app.fileSize,
      requirements: app.requirements,
      changelog: app.changelog[0] ?? null,
      updatedAt: app.updatedAt,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
