"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import type { CompanyRow, LensView, TokenView } from "@/lib/types";
import { useDebounced, useQuote } from "@/lib/hooks";
import { amount, pct, perDollar, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";

const PRESETS = [1_000, 5_000, 25_000, 100_000];
const FRACTIONS = [0.25, 0.5, 1] as const;

/**
 * The exit check. A discount quoted at the mid price assumes you can sell at
 * the mid price. This asks Jupiter what a position of your size would actually
 * fetch, across every pool, and restates the look-through at that price.
 */
export function ExitCheck({ row, token, view, initialTokens }: { row: CompanyRow; token: TokenView; view: LensView | null; initialTokens?: number }) {
  const price = token.price ?? 0;
  const [usdSize, setUsdSize] = useState<number>(initialTokens && price ? Math.round(initialTokens * price) : 5_000);
  const debounced = useDebounced(usdSize, 450);
  const tokens = price > 0 ? debounced / price : 0;
  const backing = view && view.backingPerShare > 0 ? view.backingPerShare : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label className="block">
          <span className="text-xs text-faint">Position to sell</span>
          <span className="mt-1.5 flex items-center rounded-xl border border-line bg-sunken px-3.5 focus-within:border-lens">
            <span className="num text-muted">$</span>
            <input
              inputMode="decimal"
              value={Number.isFinite(usdSize) ? usdSize : ""}
              onChange={(e) => setUsdSize(Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0))}
              className="num h-11 w-36 bg-transparent px-2 text-lg text-fg !outline-none"
              aria-label="Position size in US dollars"
            />
            <span className="num text-xs text-faint">≈ {amount(tokens, tokens < 100 ? 2 : 0)} {token.symbol}</span>
          </span>
        </label>
        <div className="flex gap-1.5" role="group" aria-label="Preset sizes">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setUsdSize(p)}
              className={cn("num rounded-full border px-3 py-1.5 text-xs transition-colors", usdSize === p ? "border-lens bg-lens-soft text-fg" : "border-line text-muted hover:text-fg")}
            >
              {usdCompact(p)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-line">
        <div className="eyebrow grid grid-cols-[1.1fr_1fr_1fr_1fr] gap-3 border-b border-line bg-sunken/60 px-4 py-2.5">
          <span>If you sell</span>
          <span className="text-right">You receive</span>
          <span className="text-right">Against mid</span>
          <span className="text-right">Per $1.00 backing</span>
        </div>
        {FRACTIONS.map((f) => (
          <ExitRow key={f} fraction={f} tokens={tokens * f} token={token} price={price} backing={backing} />
        ))}
      </div>

      <p className="mt-4 text-xs leading-relaxed text-faint">
        Live routed quotes from Jupiter across every Solana venue for {token.symbol}, selling into USDC right now. {row.name} has {usdCompact(token.liquidityUsd)} of on-chain liquidity in this token. Quotes exclude network fees and can change before you trade.
      </p>
    </div>
  );
}

function ExitRow({ fraction, tokens, token, price, backing }: { fraction: number; tokens: number; token: TokenView; price: number; backing: number | null }) {
  const params = useMemo(
    () => (tokens > 0 ? { mint: token.mint, side: "sell" as const, amount: Number(tokens.toPrecision(6)), decimals: token.decimals } : null),
    [tokens, token.mint, token.decimals],
  );
  const { data, isFetching, error } = useQuote(params);
  const ok = data?.ok;
  const slip = ok && price > 0 ? data.price / price - 1 : null;
  const exitMultiple = ok && backing ? data.price / backing : null;
  const paper = tokens * price;
  const severity = slip === null ? "none" : slip > -0.02 ? "fine" : slip > -0.08 ? "warn" : "bad";

  return (
    <div className="grid grid-cols-[1.1fr_1fr_1fr_1fr] items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0">
      <div>
        <p className="text-sm text-fg">{fraction === 1 ? "Everything" : `${fraction * 100}%`}</p>
        <p className="num mt-0.5 text-xs text-faint">{usdCompact(paper)} at mid</p>
      </div>
      <div className="text-right">
        {isFetching && !data ? (
          <span className="skeleton ml-auto block h-4 w-20" />
        ) : ok ? (
          <motion.p key={data.usd} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="num text-sm text-fg">
            {usd(data.usd)}
          </motion.p>
        ) : (
          <p className="text-xs text-premium">{error ? "Quote unavailable" : (data?.error ?? "No route")}</p>
        )}
        {ok && data.route.length > 0 && <p className="mt-0.5 truncate text-[11px] text-faint">{data.route.map((r) => r.label).join(" · ")}</p>}
      </div>
      <p className={cn("num text-right text-sm", severity === "fine" ? "text-muted" : severity === "warn" ? "text-caution" : severity === "bad" ? "text-premium" : "text-faint")}>
        {ok ? pct(slip) : "—"}
      </p>
      <p className={cn("num text-right text-sm", exitMultiple === null ? "text-faint" : exitMultiple < 1 ? "text-discount" : "text-premium")}>{ok ? perDollar(exitMultiple) : "—"}</p>
    </div>
  );
}
