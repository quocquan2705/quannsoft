import { ImageResponse } from "next/og";
import { SITE } from "@/config/site";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #0e7490 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: "linear-gradient(135deg, #4f46e5, #06b6d4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              fontWeight: 800,
            }}
          >
            QS
          </div>
          <span style={{ fontSize: 30, fontWeight: 700 }}>{SITE.name}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1.15 }}>
            {SITE.tagline}
          </div>
          <div style={{ fontSize: 26, color: "#cbd5e1" }}>
            ClassT • Bốc Thăm • Converter Studio Pro • Bộ Office Cá Nhân
          </div>
        </div>

        <div style={{ fontSize: 22, color: "#94a3b8" }}>
          {`Miễn phí tải về • An toàn • Phát triển bởi ${SITE.author}`}
        </div>
      </div>
    ),
    size,
  );
}
