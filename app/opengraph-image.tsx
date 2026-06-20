import { ImageResponse } from "next/og";

// Social share card (iMessage, WhatsApp, Facebook, LinkedIn, X/Twitter).
// Generated at build time — no static og-image.png needed.
export const alt = "Nimbus TV — Premium IPTV Streaming";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0f",
          backgroundImage:
            "radial-gradient(60% 60% at 50% 0%, rgba(30,144,200,0.40), rgba(10,10,15,0))",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline" }}>
          <div style={{ fontSize: 120, fontWeight: 800, color: "#ffffff", letterSpacing: -3 }}>
            Nimbus
          </div>
          <div style={{ fontSize: 120, fontWeight: 800, color: "#6cc4ec", letterSpacing: -3, marginLeft: 26 }}>
            TV
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 46, fontWeight: 600, color: "#e8e8f0", marginTop: 22 }}>
          Premium IPTV Streaming
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#9ca3af", marginTop: 16 }}>
          15,000+ live channels · 42,000+ movies · No contracts
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 44,
            height: 8,
            width: 220,
            background: "linear-gradient(90deg, #1e90c8, #6cc4ec)",
            borderRadius: 9999,
          }}
        />
      </div>
    ),
    { ...size }
  );
}
