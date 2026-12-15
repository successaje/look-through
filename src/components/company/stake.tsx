"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { CompanyRow, LensView, TokenView } from "@/lib/types";
import type { Lens } from "@/lib/lookthrough";
import { useDebounced, useQuote } from "@/lib/hooks";
import { LENS_COPY } from "@/lib/lens-context";
import { amount, usd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Num } from "@/components/ui/num";

const PRESETS = [100, 1_000, 10_000];
const money = (v: number) => usd(v);

/**
 * The whole product in one walk-through: put a sum in, see what you hold, what
 * stands behind it, and what you would get back if you changed your mind.
 */
export function Stake({ row, token, view, lens, price }: { row: CompanyRow; token: TokenView | undefined; view: LensView | null; lens: Lens; price: number | null }) {
  const [stake, setStake] = useState(1_000);
  const debounced = useDebounced(stake, 450);
  const lead = row.reserves[0];
  const single = row.reserves.length === 1 || row.reserves[1].valueUsd < 0.05 * row.cryptoValueUsd;
  const asset = single ? lead.symbol : "crypto";
  const symbol = token?.symbol ?? row.ticker;

  const shares = price && price > 0 ? stake / price : null;
  const perShare = view ? Math.max(view.backingPerShare, 0) : null;
  const backing = shares !== null && perShare !== null ? shares * perShare : null;
  const coins = backing !== null && single && lead.spotUsd > 0 ? backing / lead.spotUsd : null;

  const quoteTokens = price && price > 0 ? debounced / price : 0;
  const params = token?.tradable && quoteTokens > 0 ? { mint: token.mint, side: "sell" as const, amount: Number(quoteTokens.toPrecision(6)), decimals: token.decimals } : null;
  const { data: quote, isFetching } = useQuote(params);
  const settled = debounced === stake;
  const back = settled && quote?.ok ? quote.usd : null;
  const lost = back !== null ? stake - back : null;

  if (shares === null || backing === null) return null;

  // The bar is drawn on one dollar scale: what you pay against what stands behind it.
  const scale = Math.max(stake, backing, 1);
  const covered = Math.min(stake, backing);
  const extra = Math.max(backing - stake, 0);
  const above = Math.max(stake - backing, 0);
  const aboveLabel = row.kind === "treasury" ? "Paid above backing" : "Paid for the business";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="block">
          <span className="text-[13px] text-muted">If you put in</span>
          <span className="field mt-1.5 h-12 w-44">
            <span className="num text-muted">$</span>
            <input
              inputMode="decimal"
              value={stake || ""}
              onChange={(e) => setStake(Math.min(Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0), 10_000_000))}
              className="num text-lg"
              aria-label="Amount to put in, in US dollars"
            />
          </span>
        </label>
        <div className="seg" role="group" aria-label="Preset amounts">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setStake(p)} aria-pressed={stake === p} className="seg-item num">
              {usd(p).replace(".00", "")}
            </button>
          ))}
        </div>
      </div>

      <ol className="mt-6 grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <Step n={1} label="You would hold">
          <Num value={shares} format={(v) => amount(v, v < 100 ? 2 : 0)} /> <span className="text-base font-medium text-muted">{symbol}</span>
          <Note>at {usd(price, { precise: true })} each</Note>
        </Step>
        <Arrow />
        <Step n={2} label={`Standing behind it, ${LENS_COPY[lens].label.toLowerCase()}`}>
          <span className={cn(backing <= 0 ? "text-premium" : backing >= stake ? "text-discount" : "text-fg")}>
            <Num value={backing} format={money} />
          </span>
          <Note>{backing <= 0 ? "nothing is left after debt" : coins !== null ? `about ${coins < 0.001 ? coins.toPrecision(2) : amount(coins, coins < 10 ? 3 : 1)} ${asset}` : `of ${asset}`}</Note>
        </Step>
        <Arrow />
        <Step n={3} label="If you sold straight back">
          {!token?.tradable ? (
            <>
              <span className="text-faint">—</span>
              <Note>no live market on Solana</Note>
            </>
          ) : back !== null ? (
            <>
              <Num value={back} format={money} />
              <Note tone={lost !== null && lost / stake > 0.03 ? "bad" : undefined}>
                {lost !== null && lost > 0.005 ? `the round trip costs ${usd(lost)} (${((lost / stake) * 100).toFixed(1)}%)` : "no cost to the round trip right now"}
              </Note>
            </>
          ) : quote && !quote.ok && settled ? (
            <>
              <span className="text-premium">No route</span>
              <Note tone="bad">the market cannot fill this size</Note>
            </>
          ) : (
            <>
              <span className="skeleton block h-7 w-28" />
              <Note>{isFetching || !settled ? "asking Jupiter for a live quote" : "waiting for a quote"}</Note>
            </>
          )}
        </Step>
      </ol>

      {/* One bar, one scale: the money in against what stands behind it. */}
      <div className="mt-6">
        <div className="flex h-3.5 w-full gap-0.5 overflow-hidden rounded-full">
          <Seg width={covered / scale} color="var(--lens)" />
          <Seg width={extra / scale} color="var(--discount)" />
          <Seg width={above / scale} hatched />
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px] text-muted">
          {covered > 0 && <Key color="var(--lens)">Backed by {asset} <b className="num font-medium text-fg">{usd(covered)}</b></Key>}
          {extra > 0.005 && <Key color="var(--discount)">Extra backing you do not pay for <b className="num font-medium text-discount">{usd(extra)}</b></Key>}
          {above > 0.005 && <Key hatched>{aboveLabel} <b className="num font-medium text-fg">{usd(above)}</b></Key>}
        </ul>
      </div>

      <p className="mt-5 text-xs leading-relaxed text-faint">
        Shares are counted at the current token price, before any price impact from buying. A share cannot be exchanged for the company&apos;s {asset}; the backing shows what stands behind it, not what you can withdraw. The sale figure is a live routed quote from Jupiter.
      </p>
    </div>
  );
}

function Step({ n, label, children }: { n: number; label: string; children: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-line bg-sunken/50 p-4 sm:p-5">
      <p className="flex items-center gap-2 text-[13px] text-muted">
        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-fg text-[11px] font-semibold text-bg">{n}</span>
        {label}
      </p>
      <div className="mt-3 text-[1.6rem] font-semibold leading-none tracking-[-0.03em] text-fg">{children}</div>
    </li>
  );
}

function Note({ children, tone }: { children: React.ReactNode; tone?: "bad" }) {
  return <span className={cn("mt-2 block text-[13px] font-normal leading-snug tracking-normal", tone === "bad" ? "text-premium" : "text-faint")}>{children}</span>;
}

function Arrow() {
  return (
    <li aria-hidden className="hidden items-center text-faint lg:flex">
      <ArrowRight className="size-4" />
    </li>
  );
}

function Seg({ width, color, hatched }: { width: number; color?: string; hatched?: boolean }) {
  return (
    <motion.div
      className="h-full rounded-[3px]"
      style={hatched ? { background: "repeating-linear-gradient(135deg, var(--line-strong) 0 5px, var(--bg-sunken) 5px 9px)" } : { background: color }}
      initial={false}
      animate={{ flexGrow: Math.max(width, 0), flexBasis: 0, opacity: width > 0.001 ? 1 : 0 }}
      transition={{ type: "spring", stiffness: 120, damping: 22 }}
    />
  );
}

function Key({ children, color, hatched }: { children: React.ReactNode; color?: string; hatched?: boolean }) {
  return (
    <li className="flex items-center gap-2">
      <span className="size-2.5 shrink-0 rounded-[3px]" style={hatched ? { background: "repeating-linear-gradient(135deg, var(--line-strong) 0 2px, var(--bg-sunken) 2px 4px)" } : { background: color }} />
      <span>{children}</span>
    </li>
  );
}
