"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { CompanyRow, TokenView } from "@/lib/types";
import { amount, multipleX, perDollar, usd } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * The idea of the product in one object: a share certificate, and a lens you
 * drag across it. Outside the lens you see what the market shows you, a price.
 * Inside it you see what the share is actually made of.
 */
export function LensCard({ row, token, className }: { row: CompanyRow | null; token: TokenView | null; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [engaged, setEngaged] = useState(false);

  const x = useMotionValue(300);
  const y = useMotionValue(150);
  const sx = useSpring(x, { stiffness: 220, damping: 26, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 220, damping: 26, mass: 0.5 });
  const R = 118;
  const clip = useMotionTemplate`circle(${R}px at ${sx}px ${sy}px)`;

  // Until the reader takes over, the lens drifts on its own so the effect is discoverable.
  useEffect(() => {
    if (engaged || reduce) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const el = ref.current;
      if (el) {
        const w = el.clientWidth;
        const h = el.clientHeight;
        const p = (t - start) / 1000;
        x.set(w * (0.5 + 0.27 * Math.sin(p * 0.55)));
        y.set(h * (0.52 + 0.2 * Math.sin(p * 0.83 + 1.2)));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engaged, reduce, x, y]);

  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setEngaged(true);
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  const lead = row?.reserves[0];
  const lenses = token?.lenses ?? row?.shareLenses ?? null;
  const price = token?.price ?? row?.share.price ?? null;
  const strict = row && lenses ? lenses[row.bestLens] : null;
  const basic = lenses?.basic ?? null;
  const cap = row?.capital;
  const liabilitiesPerShare =
    cap && strict ? ((cap.debtUsd ?? 0) + (cap.preferredUsd ?? 0) - (cap.cashUsd ?? 0) - (cap.otherAssetsUsd ?? 0)) / strict.shares : null;

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={() => setEngaged(false)}
      className={cn("relative aspect-[5/3.4] w-full touch-none select-none overflow-hidden rounded-[20px] border border-line-strong shadow-card", className)}
      role="img"
      aria-label={
        row && price && strict
          ? `${row.name}: token price ${usd(price)}. Behind each share: ${lead?.perShare ? amount(lead.perShare, 4) : ""} ${lead?.symbol}. You pay ${perDollar(strict.multiple)} per dollar of backing.`
          : "A share certificate with a lens revealing the crypto behind it"
      }
    >
      {/* Layer 1: the certificate. What the market shows you. */}
      <div className="absolute inset-0 bg-raised">
        <div className="absolute inset-3 rounded-[12px] border border-line-strong" />
        <div className="absolute inset-[18px] rounded-[8px] border border-line" />
        <div className="relative flex h-full flex-col justify-between p-9 sm:p-11">
          <div className="flex items-start justify-between">
            <div>
              <p className="eyebrow">Share certificate · Tokenized on Solana</p>
              <p className="display mt-3 text-[2.6rem] sm:text-[3.4rem]">{row?.ticker ?? "····"}</p>
              <p className="mt-1 text-sm text-muted">{row ? `One share of ${row.name}` : "Loading a live example"}</p>
            </div>
            <Seal />
          </div>
          <div>
            <p className="eyebrow">Price</p>
            <p className="num mt-1 text-[2rem] leading-none sm:text-[2.6rem]">{price ? usd(price) : "$—.——"}</p>
          </div>
        </div>
      </div>

      {/* Layer 2: the look-through. Only visible inside the lens. */}
      <motion.div className="absolute inset-0 bg-sunken" style={{ clipPath: clip }}>
        <div className="absolute inset-0 opacity-70" style={{ background: "radial-gradient(120% 90% at 50% 40%, var(--lens-soft), transparent 70%)" }} />
        <div className="absolute inset-0 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] bg-[size:22px_22px] opacity-60" />
        <div className="relative flex h-full flex-col justify-between p-9 sm:p-11">
          <div>
            <p className="eyebrow !text-lens">Inside one share</p>
            <p className="num mt-3 text-[2.1rem] leading-none text-fg sm:text-[2.7rem]">
              {lead?.perShare ? amount(lead.perShare, lead.perShare < 0.01 ? 6 : 4) : "0.0000"}
              <span className="ml-2 text-base text-lens sm:text-xl">{lead?.symbol ?? "SOL"}</span>
            </p>
            <p className="num mt-1.5 text-sm text-muted">worth {basic ? usd(basic.backingPerShare) : "—"} at today&apos;s price</p>
          </div>
          <dl className="space-y-1.5 text-[13px]">
            {liabilitiesPerShare !== null && liabilitiesPerShare > 0 && (
              <Line label="Debt ranking ahead of you" value={`−${usd(liabilitiesPerShare)}`} />
            )}
            {cap?.dilutedShares && cap.commonShares && (
              <Line label="Shares still to be issued" value={`+${(((cap.dilutedShares - cap.commonShares) / cap.commonShares) * 100).toFixed(0)}%`} />
            )}
            <div className="flex items-baseline justify-between border-t border-line-strong pt-2">
              <dt className="text-muted">You pay, per $1.00 of backing</dt>
              <dd className={cn("num text-xl", strict?.multiple && strict.multiple < 1 ? "text-discount" : "text-premium")}>{perDollar(strict?.multiple ?? null)}</dd>
            </div>
          </dl>
        </div>
      </motion.div>

      {/* The lens rim */}
      <motion.div
        className="pointer-events-none absolute left-0 top-0 rounded-full"
        style={{
          width: R * 2,
          height: R * 2,
          x: sx,
          y: sy,
          translateX: "-50%",
          translateY: "-50%",
          boxShadow: "0 0 0 1.5px var(--lens), 0 0 0 7px var(--lens-soft), 0 18px 40px -12px oklch(0 0 0 / 0.45), inset 0 0 28px var(--lens-soft)",
        }}
      />

      {!engaged && (
        <p className="pointer-events-none absolute bottom-3 right-4 text-[11px] text-faint">
          Move across the certificate
        </p>
      )}
      <span className="sr-only">Basic multiple {multipleX(basic?.multiple ?? null)}</span>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="num text-fg">{value}</dd>
    </div>
  );
}

function Seal() {
  return (
    <svg viewBox="0 0 64 64" className="size-14 text-fg/25 sm:size-16" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      <circle cx="32" cy="32" r="23" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M32 16l4.5 9.6 10.5 1.3-7.7 7.2 2 10.4L32 39.4l-9.3 5.1 2-10.4-7.7-7.2 10.5-1.3z" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
