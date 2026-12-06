/**
 * Shared layout for link-preview images. Rendered by next/og, which supports a
 * subset of CSS: every container needs an explicit display, and colours are
 * plain values rather than theme variables.
 */
export const OG_SIZE = { width: 1200, height: 630 } as const;

const INK = "#0d0f13";
const FG = "#eceef1";
const MUTED = "#9299a3";
const LENS = "#7fe0f0";

export function OgCard({ eyebrow, title, accent, lines }: { eyebrow: string; title: string; accent?: string; lines: string[] }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: INK, color: FG, padding: "64px 72px", position: "relative" }}>
      {/* The lens, cropped by the right edge */}
      <div style={{ position: "absolute", right: -150, top: 85, width: 460, height: 460, borderRadius: 460, border: `3px solid ${LENS}`, display: "flex", background: "rgba(127,224,240,0.06)" }} />
      <div style={{ position: "absolute", right: -70, top: 165, width: 300, height: 300, borderRadius: 300, display: "flex", background: "rgba(127,224,240,0.10)" }} />

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 44, height: 44, borderRadius: 44, border: `3px solid ${FG}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 20, height: 20, borderRadius: 20, background: LENS, display: "flex", marginLeft: 6, marginTop: -6 }} />
        </div>
        <div style={{ display: "flex", fontSize: 34, letterSpacing: -0.5 }}>Look-Through</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}>
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: MUTED }}>{eyebrow}</div>
        <div style={{ display: "flex", flexWrap: "wrap", fontSize: 84, lineHeight: 1.02, letterSpacing: -2.5, marginTop: 18 }}>
          {title}
          {accent ? <span style={{ color: LENS, marginLeft: 20 }}>{accent}</span> : null}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {lines.map((l) => (
          <div key={l} style={{ display: "flex", fontSize: 28, color: MUTED }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
