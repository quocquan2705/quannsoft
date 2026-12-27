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
  const highlights = (app?.features ?? []).slice(0, 2);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          background:
            "linear-gradient(135deg, #070B14 0%, #0F172A 48%, #1E1B4B 82%, #0F766E 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Bar: Brand + Badges */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: "linear-gradient(135deg, #38bdf8, #2563eb)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontWeight: 800,
              }}
            >
              QS
            </div>
            <span style={{ fontSize: 28, fontWeight: 800, color: "#f8fafc" }}>
              {SITE.name}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                padding: "8px 18px",
                borderRadius: 999,
                background: "rgba(16, 185, 129, 0.22)",
                color: "#6ee7b7",
                border: "1px solid rgba(52, 211, 153, 0.45)",
              }}
            >
              MIỄN PHÍ 100%
            </span>
            {app && (
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  padding: "8px 18px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.12)",
                  color: "#e2e8f0",
                }}
              >
                {`v${app.version} • ${app.platform}`}
              </span>
            )}
          </div>
        </div>

        {/* Center: App Name + Tagline + Highlights */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.08 }}>
            {app ? app.name : SITE.name}
          </div>
          <div style={{ fontSize: 28, color: "#cbd5e1", lineHeight: 1.35 }}>
            {app ? app.tagline : SITE.tagline}
          </div>

          {highlights.length > 0 && (
            <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
              {highlights.map((feat) => (
                <div
                  key={feat}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    padding: "14px 18px",
                    borderRadius: 16,
                    background: "rgba(255,255,255,0.07)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    fontSize: 19,
                    color: "#e2e8f0",
                    lineHeight: 1.35,
                  }}
                >
                  <span style={{ color: "#38bdf8", fontWeight: 800 }}>✓</span>
                  <span>{feat.length > 82 ? `${feat.slice(0, 80)}…` : feat}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 20,
            color: "#94a3b8",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 18,
          }}
        >
          <span>{`Chính chủ bởi ${SITE.author} • Kiểm chứng SHA-256`}</span>
          <span style={{ color: "#7dd3fc", fontWeight: 700 }}>
            quannsoft.vercel.app
          </span>
        </div>
      </div>
    ),
    size,
  );
}
