import { ImageResponse } from "next/og";
import { SITE } from "@/config/site";
import { getAppBySlug } from "@/lib/store";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function AppOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const app = await getAppBySlug(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg, #0f172a 0%, #312e81 60%, #0f766e 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: "#a5b4fc" }}>
            {SITE.name}
          </span>
          {app && (
            <span
              style={{
                fontSize: 22,
                padding: "8px 18px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.14)",
              }}
            >
              {`v${app.version} • ${app.platform}`}
            </span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800 }}>
            {app ? app.name : SITE.name}
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", lineHeight: 1.35 }}>
            {app ? app.tagline : SITE.tagline}
          </div>
        </div>

        <div style={{ fontSize: 22, color: "#94a3b8" }}>
          {`Tải miễn phí chính chủ tại ${SITE.name} • ${SITE.author}`}
        </div>
      </div>
    ),
    size,
  );
}
