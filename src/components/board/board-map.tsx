"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import type { CompanyRow } from "@/lib/types";
import { pickLens } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { perDollar, usdCompact } from "@/lib/format";

const W = 1000;
const H = 480;
const PAD = { t: 28, r: 28, b: 46, l: 64 };
const X_MIN = 0.25;
const X_MAX = 4;
const Y_MIN = 1_000;
const Y_MAX = 5_000_000;
const THIN = 25_000;

const lx = (v: number) => PAD.l + ((Math.log(Math.min(Math.max(v, X_MIN), X_MAX)) - Math.log(X_MIN)) / (Math.log(X_MAX) - Math.log(X_MIN))) * (W - PAD.l - PAD.r);
const ly = (v: number) => PAD.t + (1 - (Math.log(Math.min(Math.max(v, Y_MIN), Y_MAX)) - Math.log(Y_MIN)) / (Math.log(Y_MAX) - Math.log(Y_MIN))) * (H - PAD.t - PAD.b);

interface Dot {
  row: CompanyRow;
  x: number;
  y: number;
  r: number;
  multiple: number | null;
  empty: boolean;
  liquidity: number;
  symbol: string;
  off: boolean;
}

/**
 * The whole market in one picture. Left of the centre line you pay less than
 * the backing; right of it, more. The lower a company sits, the harder it is
 * to get out. The useful corner is top-left, and it is usually empty.
 */
export function BoardMap({ rows }: { rows: CompanyRow[] }) {
  const { lens } = useLens();
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);

  const dots = useMemo<Dot[]>(() => {
    const max = Math.max(...rows.map((r) => r.cryptoValueUsd), 1);
    const all = rows
      .filter((r) => r.primaryToken >= 0)
      .map((row) => {
        const t = row.tokens[row.primaryToken];
        const { view } = pickLens(lens, row, t);
        const empty = !!view && view.backingPerShare <= 0;
        const multiple = empty ? null : (view?.multiple ?? null);
        const liquidity = t.liquidityUsd ?? Y_MIN;
        return {
          row,
          multiple,
          empty,
          liquidity,
          symbol: t.symbol,
          x: lx(multiple ?? X_MAX),
          y: ly(liquidity),
          r: 7 + 27 * Math.sqrt(row.cryptoValueUsd / max),
          off: empty || (multiple ?? 0) > X_MAX,
        };
      })
      .sort((a, b) => b.r - a.r);

    // Companies pinned to the right edge would stack on top of each other.
    // Walk them top to bottom and step each one left of any neighbour it would touch.
    const pinned = all.filter((d) => d.off).sort((a, b) => a.y - b.y);
    for (let i = 0; i < pinned.length; i++) {
      const d = pinned[i];
      let x = d.x;
      for (let guard = 0; guard < pinned.length; guard++) {
        const clash = pinned.slice(0, i).some((p) => Math.abs(p.y - d.y) < 30 && Math.abs(p.x - x) < 44);
        if (!clash) break;
        x -= 46;
      }
      d.x = x;
    }
    return all;
  }, [rows, lens]);

  const active = dots.find((d) => d.row.entityId === hover) ?? null;
  const parX = lx(1);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" role="img" aria-label="Each company plotted by what you pay per dollar of backing against the on-chain liquidity of its token">
        <defs>
          <pattern id="thin-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--caution)" strokeWidth="1" opacity="0.28" />
          </pattern>
          <linearGradient id="disc-side" x1="0" x2="1">
            <stop offset="0" stopColor="var(--discount)" stopOpacity="0.09" />
            <stop offset="1" stopColor="var(--discount)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="prem-side" x1="0" x2="1">
            <stop offset="0" stopColor="var(--premium)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--premium)" stopOpacity="0.09" />
          </linearGradient>
        </defs>

        <rect x={PAD.l} y={PAD.t} width={parX - PAD.l} height={H - PAD.t - PAD.b} fill="url(#disc-side)" />
        <rect x={parX} y={PAD.t} width={W - PAD.r - parX} height={H - PAD.t - PAD.b} fill="url(#prem-side)" />
        <rect x={PAD.l} y={ly(THIN)} width={W - PAD.l - PAD.r} height={H - PAD.b - ly(THIN)} fill="url(#thin-hatch)" />
        <text x={W - PAD.r - 8} y={H - PAD.b - 9} textAnchor="end" fontSize="11" fill="var(--caution)">
          Thin market: under $25K of liquidity
        </text>

        {[1_000, 10_000, 100_000, 1_000_000].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={ly(v)} y2={ly(v)} stroke="var(--line)" />
            <text x={PAD.l - 10} y={ly(v) + 4} textAnchor="end" fontSize="11" fill="var(--fg-faint)" className="num">
              {usdCompact(v)}
            </text>
          </g>
        ))}
        {[0.25, 0.5, 1, 2, 4].map((v) => (
          <text key={v} x={lx(v)} y={H - PAD.b + 20} textAnchor="middle" fontSize="11" fill={v === 1 ? "var(--fg)" : "var(--fg-faint)"} className="num">
            ${v.toFixed(2)}
            {v === 4 ? "+" : ""}
          </text>
        ))}
        <line x1={parX} x2={parX} y1={PAD.t - 6} y2={H - PAD.b} stroke="var(--fg-muted)" strokeDasharray="3 4" />
        <text x={parX - 10} y={PAD.t + 8} textAnchor="end" fontSize="11" fill="var(--discount)">
          ← Discount
        </text>
        <text x={parX + 10} y={PAD.t + 8} fontSize="11" fill="var(--premium)">
          Premium →
        </text>
        <text x={PAD.l} y={H - 6} fontSize="11" fill="var(--fg-faint)">
          You pay per $1.00 of backing · {LENS_COPY[lens].short.toLowerCase()} lens
        </text>
        <text x={16} y={PAD.t + (H - PAD.t - PAD.b) / 2} fontSize="11" fill="var(--fg-faint)" textAnchor="middle" transform={`rotate(-90 16 ${PAD.t + (H - PAD.t - PAD.b) / 2})`}>
          On-chain liquidity
        </text>

        {dots.map((d, i) => {
          const color = d.empty || (d.multiple ?? 2) >= 1 ? "var(--premium)" : "var(--discount)";
          const on = hover === d.row.entityId;
          const dim = hover !== null && !on;
          return (
            <motion.g
              key={d.row.entityId}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: dim ? 0.35 : 1, scale: 1, x: d.x, y: d.y }}
              transition={{ type: "spring", stiffness: 120, damping: 18, delay: hover === null ? Math.min(i * 0.025, 0.4) : 0 }}
              style={{ cursor: "pointer", transformBox: "fill-box", transformOrigin: "center" }}
              onPointerEnter={() => setHover(d.row.entityId)}
              onPointerLeave={() => setHover(null)}
              onClick={() => router.push(`/c/${d.row.ticker.toLowerCase()}`)}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/c/${d.row.ticker.toLowerCase()}`)}
              onFocus={() => setHover(d.row.entityId)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              role="link"
              aria-label={`${d.row.name}: ${d.empty ? "nothing left after debt" : `${perDollar(d.multiple)} per dollar`}, ${usdCompact(d.liquidity)} liquidity`}
            >
              <circle r={d.r} fill={color} fillOpacity={on ? 0.34 : 0.16} stroke={color} strokeWidth={on ? 2 : 1.25} strokeDasharray={d.off ? "3 3" : undefined} />
              <text
                y={d.r >= 16 ? 4 : -d.r - 6}
                textAnchor="middle"
                fontSize={d.r >= 16 ? 11.5 : 10.5}
                fontWeight="600"
                fill="var(--fg)"
                style={{ pointerEvents: "none", fontFamily: "var(--font-sans)" }}
              >
                {d.row.ticker}
              </text>
            </motion.g>
          );
        })}
      </svg>

      {active && (
        <div
          className="card pointer-events-none absolute z-10 w-56 p-3.5 text-xs"
          style={{
            left: `${Math.min(Math.max((active.x / W) * 100, 14), 86)}%`,
            top: `${(active.y / H) * 100}%`,
            transform: `translate(-50%, ${active.y < H * 0.45 ? `${active.r + 14}px` : `calc(-100% - ${active.r + 14}px)`})`,
          }}
        >
          <p className="text-sm font-medium text-fg">{active.row.name}</p>
          <p className="num mt-0.5 text-faint">{active.symbol}</p>
          <dl className="mt-2.5 space-y-1.5">
            <div className="flex justify-between">
              <dt className="text-muted">You pay per $1.00</dt>
              <dd className={`num ${active.empty || (active.multiple ?? 2) >= 1 ? "text-premium" : "text-discount"}`}>{active.empty ? "nothing left" : perDollar(active.multiple)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Liquidity</dt>
              <dd className={`num ${active.liquidity < THIN ? "text-caution" : "text-fg"}`}>{usdCompact(active.liquidity)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Crypto held</dt>
              <dd className="num text-fg">{usdCompact(active.row.cryptoValueUsd)}</dd>
            </div>
          </dl>
          {active.row.kind !== "treasury" && <p className="mt-2 text-[11px] leading-snug text-faint">Mostly an operating business; the multiple is not a discount or premium in the usual sense.</p>}
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-faint">
        Circle size is the value of crypto held. A dashed outline means the company sits off the right edge: it costs more than $4.00 per $1.00, or has nothing left after debt. Select a circle to open the company.
      </p>
    </div>
  );
}
