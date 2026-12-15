"use client";

import { useMemo, useRef, useState } from "react";
import type { HistoryPoint } from "@/lib/types";
import { multipleX, perDollar, shortDate, usd } from "@/lib/format";
import { multipleTone } from "@/lib/tone";

const W = 820;
const H = 280;
const PAD = { t: 16, r: 56, b: 28, l: 8 };

/** How the basic look-through multiple has moved. The $1.00 line is where price equals backing. */
export function HistoryChart({ points, symbol }: { points: HistoryPoint[]; symbol: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const g = useMemo(() => {
    const pts = points.filter((p) => p.multiple !== null) as (HistoryPoint & { multiple: number })[];
    const ys = pts.map((p) => p.multiple);
    const lo = Math.min(...ys, 1);
    const hi = Math.max(...ys, 1);
    const pad = (hi - lo) * 0.12 || 0.1;
    const y0 = Math.max(0, lo - pad);
    const y1 = hi + pad;
    const t0 = pts[0].t;
    const t1 = pts[pts.length - 1].t;
    const x = (t: number) => PAD.l + ((t - t0) / (t1 - t0 || 1)) * (W - PAD.l - PAD.r);
    const y = (v: number) => PAD.t + (1 - (v - y0) / (y1 - y0)) * (H - PAD.t - PAD.b);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.multiple).toFixed(1)}`).join(" ");
    const ticks = niceTicks(y0, y1, 4);
    return { pts, x, y, line, ticks, parY: y(1), t0, t1 };
  }, [points]);

  const onMove = (e: React.PointerEvent) => {
    const svg = ref.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    let bestD = Infinity;
    g.pts.forEach((p, i) => {
      const d = Math.abs(g.x(p.t) - px);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    setHover(best);
  };

  const h = hover !== null ? g.pts[hover] : g.pts[g.pts.length - 1];
  const hx = g.x(h.t);
  const hy = g.y(h.multiple);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="num text-sm text-muted">
          {shortDate(h.t)}
          <span className="mx-2 text-faint">·</span>
          <span className={multipleTone(h.multiple)}>{perDollar(h.multiple)}</span>
          <span className="text-faint"> per $1.00</span>
        </p>
        <p className="num text-xs text-faint">
          {symbol} {usd(h.tokenPrice, { precise: true })} · spot {usd(h.spot)}
        </p>
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-3 w-full touch-none select-none"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Look-through multiple over time, from ${multipleX(g.pts[0].multiple)} on ${shortDate(g.t0)} to ${multipleX(g.pts[g.pts.length - 1].multiple)} on ${shortDate(g.t1)}`}
      >
        <defs>
          <linearGradient id="hist-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--lens)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--lens)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {g.ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.l} x2={W - PAD.r} y1={g.y(t)} y2={g.y(t)} stroke="var(--line)" />
            <text x={W - PAD.r + 8} y={g.y(t) + 4} fontSize="11" fill="var(--fg-faint)" className="num">
              ${t.toFixed(2)}
            </text>
          </g>
        ))}
        {/* Par: where the token price equals the crypto behind it */}
        <line x1={PAD.l} x2={W - PAD.r} y1={g.parY} y2={g.parY} stroke="var(--fg-muted)" strokeDasharray="3 4" />
        <text x={PAD.l + 4} y={g.parY - 6} fontSize="10.5" fill="var(--fg-muted)">
          $1.00 · price equals backing
        </text>
        <path d={`${g.line} L${g.x(g.t1)} ${H - PAD.b} L${g.x(g.t0)} ${H - PAD.b} Z`} fill="url(#hist-fill)" />
        <path d={g.line} fill="none" stroke="var(--lens)" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
        <line x1={hx} x2={hx} y1={PAD.t} y2={H - PAD.b} stroke="var(--line-strong)" />
        <circle cx={hx} cy={hy} r="4.5" fill="var(--bg)" stroke="var(--lens)" strokeWidth="2" />
        <text x={PAD.l} y={H - 8} fontSize="11" fill="var(--fg-faint)">
          {shortDate(g.t0)}
        </text>
        <text x={W - PAD.r} y={H - 8} fontSize="11" fill="var(--fg-faint)" textAnchor="end">
          {shortDate(g.t1)}
        </text>
      </svg>
    </div>
  );
}

function niceTicks(lo: number, hi: number, n: number): number[] {
  const span = hi - lo;
  const step0 = span / n;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(Number(v.toFixed(6)));
  return out.filter((v) => Math.abs(v - 1) > step * 0.25);
}
