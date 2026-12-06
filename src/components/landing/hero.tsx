"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useBoard } from "@/lib/hooks";
import { featured } from "@/lib/featured";
import { usdCompact } from "@/lib/format";
import { LensCard } from "@/components/hero/lens-card";
import { MarketClockPill } from "@/components/site/spot-ticker";
import { Num } from "@/components/ui/num";

/** Stagger index for the CSS entrance animation. */
const rise = (i: number) => ({ className: "rise", style: { "--i": i } as React.CSSProperties });

export function Hero() {
  const { data } = useBoard();
  const f = featured(data);
  const total = data?.rows.reduce((s, r) => s + r.cryptoValueUsd, 0) ?? null;
  const live = data ? data.rows.filter((r) => r.primaryToken >= 0).length : null;
  const tokens = data ? data.rows.reduce((s, r) => s + r.tokens.length, 0) : null;

  return (
    <section className="relative overflow-hidden">
      <div className="ruled pointer-events-none absolute inset-x-0 top-0 h-[720px]" aria-hidden />
      <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-24">
        <div>
          <div {...rise(0)}>
            <MarketClockPill />
          </div>
          <h1 className="rise display mt-6 text-[3.25rem] sm:text-[4.5rem] lg:text-[5.25rem]" style={rise(1).style}>
            See what&apos;s <em className="text-lens">inside</em>
            <br />
            the share.
          </h1>
          <p className="rise mt-6 max-w-xl text-[17px] leading-relaxed text-muted" style={rise(2).style}>
            Public companies hold millions of SOL, BTC and ETH, and their shares now trade on Solana as tokens, around the clock. Look-Through shows what each share is backed by, what ranks ahead of you, and what you could actually sell it for.
          </p>
          <div className="rise mt-9 flex flex-wrap items-center gap-3" style={rise(3).style}>
            <Link href="/board" className="group inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-[15px] font-medium text-bg transition-transform hover:scale-[1.02] active:scale-[0.99]">
              Open the board
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/methodology" className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 text-[15px] text-fg transition-colors hover:bg-fg/5">
              How it&apos;s calculated
            </Link>
          </div>

          <dl className="rise mt-14 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-6" style={rise(4).style}>
            <Stat label="Crypto behind these shares" value={total} format={usdCompact} />
            <Stat label="Companies tracked" value={data?.rows.length ?? null} format={(v) => v.toFixed(0)} />
            <Stat label="Tokens · live markets" value={tokens} format={(v) => v.toFixed(0)} suffix={live !== null ? ` · ${live}` : ""} />
          </dl>
        </div>

        <div {...rise(2)}>
          <LensCard row={f?.row ?? null} token={f?.token ?? null} />
          <p className="mt-4 text-center text-xs text-faint">
            A live example{f ? `: ${f.token.symbol}, the tokenized share of ${f.row.name}` : ""}. Figures update every few seconds.
          </p>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, format, suffix = "" }: { label: string; value: number | null; format: (v: number) => string; suffix?: string }) {
  return (
    <div>
      <dd className="text-[1.6rem] leading-none text-fg sm:text-[2rem]">
        <Num value={value} format={format} />
        {value !== null && suffix && <span className="num text-faint">{suffix}</span>}
      </dd>
      <dt className="mt-2 text-xs leading-snug text-faint">{label}</dt>
    </div>
  );
}
