"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useBoard } from "@/lib/hooks";
import { featured } from "@/lib/featured";
import { multipleTone } from "@/lib/tone";
import { amount, perDollar, shortDate, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { Reveal } from "@/components/ui/reveal";
import { Monogram, SourceLink } from "@/components/ui/bits";
import { Num } from "@/components/ui/num";
import type { Lens } from "@/lib/lookthrough";
import type { CompanyRow, LensSet, TokenView } from "@/lib/types";

const STEPS: { lens: Lens; title: string; question: string; body: string }[] = [
  {
    lens: "basic",
    title: "Basic",
    question: "Start with the number everyone quotes.",
    body: "Take the crypto the company holds and divide it by the shares that exist today. This is the figure most trackers publish, and it is the most flattering one.",
  },
  {
    lens: "diluted",
    title: "Fully diluted",
    question: "Now count the shares that are still coming.",
    body: "Warrants, options and convertible notes all turn into shares. The crypto stays the same, but it is split between more people, so each share is backed by less.",
  },
  {
    lens: "net",
    title: "After debt",
    question: "Then pay back everyone who ranks ahead of you.",
    body: "Lenders and preferred holders are paid before common shareholders see anything. Take their claims off the pile, and what remains is what really stands behind your share.",
  },
];

/** The argument of the product, walked through with one company's live numbers. */
export function ThreeLenses() {
  const { data } = useBoard();
  const f = featured(data);
  const [active, setActive] = useState(0);
  const cap = f?.row.capital ?? null;
  const lead = f?.row.reserves[0];

  return (
    <section>
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">One share, three answers</p>
          <h2 className="display mt-3 text-[2rem] sm:text-[2.5rem]">A discount is only as real as the lens you measure it with.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-muted">
            {f && lead ? (
              <>
                {f.row.name} holds <span className="num font-medium text-fg">{amount(lead.amount)} {lead.symbol}</span>, worth <span className="num font-medium text-fg">{usdCompact(f.row.cryptoValueUsd)}</span>. Its tokenized share trades at <span className="num font-medium text-fg">{usd(f.token.price)}</span>. Scroll to see what a dollar of {lead.symbol} really costs through it.
              </>
            ) : (
              "The same share can look like a bargain or look fully priced. It depends on what you count."
            )}
          </p>
        </Reveal>

        {/* Wide screens: the figure stays put while the three steps scroll past it. */}
        <div className="mt-6 hidden gap-16 lg:grid lg:grid-cols-[1fr_1.05fr]">
          <ol className="pb-[18vh]">
            {STEPS.map((s, i) => (
              <motion.li key={s.lens} onViewportEnter={() => setActive(i)} viewport={{ margin: "-45% 0px -45% 0px" }} className="flex min-h-[62vh] flex-col justify-center">
                <div className={cn("transition-opacity duration-500", active === i ? "opacity-100" : "opacity-35")}>
                  <p className="flex items-center gap-3 text-sm font-medium text-lens">
                    <span className={cn("grid size-7 place-items-center rounded-full text-[13px] font-semibold transition-colors duration-300", active === i ? "bg-lens text-lens-fg" : "bg-sunken text-muted")}>{i + 1}</span>
                    {s.title} lens
                  </p>
                  <h3 className="display mt-4 text-[1.75rem]">{s.question}</h3>
                  <p className="mt-3 max-w-md text-[17px] leading-relaxed text-muted">{s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
          <div className="sticky top-24 flex h-[calc(100dvh-8rem)] items-center self-start">
            <Stage row={f?.row ?? null} token={f?.token ?? null} step={active} onStep={setActive} />
          </div>
        </div>

        {/* Narrow screens: the same three steps, one card each. */}
        <div className="mt-12 grid gap-5 lg:hidden">
          {STEPS.map((s, i) => (
            <Reveal key={s.lens} delay={i * 0.06}>
              <article className="card p-6">
                <p className="flex items-center gap-3 text-sm font-medium text-lens">
                  <span className="grid size-7 place-items-center rounded-full bg-lens text-[13px] font-semibold text-lens-fg">{i + 1}</span>
                  {s.title} lens
                </p>
                <h3 className="mt-3 text-lg font-semibold text-fg">{s.question}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.body}</p>
                <Figure lenses={f?.token.lenses ?? null} lens={s.lens} symbol={lead?.symbol ?? "crypto"} className="mt-6" />
              </article>
            </Reveal>
          ))}
        </div>

        {f && cap && (
          <p className="mt-8 text-center text-[13px] leading-relaxed text-faint">
            Capital structure for {f.row.name} as of {shortDate(cap.asOf)}, from <SourceLink href={cap.sourceUrl}>{cap.sourceLabel}</SourceLink>. Holdings and prices from CoinGecko API.
          </p>
        )}
      </div>
    </section>
  );
}

/** The headline figure for one lens. */
function Figure({ lenses, lens, symbol, className }: { lenses: LensSet | null; lens: Lens; symbol: string; className?: string }) {
  const v = lenses?.[lens] ?? null;
  const available = !!v && (v.complete || lens === "basic");
  const empty = available && v!.backingPerShare <= 0;
  const multiple = available && !empty ? v!.multiple : null;
  return (
    <div className={className}>
      <p className="text-sm text-muted">You pay, per $1.00 of {symbol}</p>
      <p className={cn("mt-1 text-[3.5rem] font-semibold leading-none tracking-[-0.04em]", multipleTone(multiple, empty))}>
        {empty ? <span className="num">$0.00</span> : <Num value={multiple} format={perDollar} />}
      </p>
      <DollarMeter multiple={multiple} size="lg" className="mt-5" />
      <div className="mt-2 flex justify-between text-xs text-faint">
        <span className="num">$0</span>
        <span className="num">$1.00 · price equals backing</span>
        <span className="num">$2.00</span>
      </div>
      {lenses && !available && <p className="mt-3 text-[13px] text-faint">No reviewed filing data for this lens yet.</p>}
      {empty && <p className="mt-3 text-[13px] text-premium">Debt and preferred stock exceed the crypto. Nothing is left for common shareholders.</p>}
    </div>
  );
}

/** The pinned panel: one company's sums, recalculated as each lens comes into view. */
function Stage({ row, token, step, onStep }: { row: CompanyRow | null; token: TokenView | null; step: number; onStep: (i: number) => void }) {
  const lens = STEPS[step].lens;
  const lenses = token?.lenses ?? null;
  const cap = row?.capital ?? null;
  const v = lenses?.[lens] ?? null;
  const lead = row?.reserves[0];
  const claims = (cap?.debtUsd ?? 0) + (cap?.preferredUsd ?? 0);
  const cash = (cap?.cashUsd ?? 0) + (cap?.otherAssetsUsd ?? 0);
  const extraShares = cap?.dilutedShares && cap.commonShares ? cap.dilutedShares - cap.commonShares : null;

  return (
    <div className="card w-full overflow-hidden shadow-frame">
      <div className="flex items-center gap-3 border-b border-line bg-sunken px-5 py-3.5">
        {row && <Monogram ticker={row.ticker} className="size-8 text-[10px]" />}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">{row?.name ?? "Loading a live example"}</p>
          {token && <p className="num text-xs text-faint">{token.symbol} · {usd(token.price, { precise: true })}</p>}
        </div>
        <div className="seg ml-auto" role="tablist" aria-label="Lens">
          {STEPS.map((s, i) => (
            <button key={s.lens} role="tab" aria-selected={i === step} onClick={() => onStep(i)} className="seg-item">
              {s.title}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 sm:p-7">
        <Figure lenses={lenses} lens={lens} symbol={lead?.symbol ?? "crypto"} />

        <dl className="mt-7 divide-y divide-line border-y border-line text-sm">
          <Line label="Crypto held" on>
            <span className="num text-fg">{usdCompact(row?.cryptoValueUsd)}</span>
          </Line>
          <Line label="Cash and other assets" on={step >= 2} off="not counted yet">
            <span className="num text-fg">+{usdCompact(cash)}</span>
          </Line>
          <Line label="Debt and preferred, paid first" on={step >= 2} off="not counted yet">
            <span className="num text-premium">−{usdCompact(claims)}</span>
          </Line>
          <Line label="Split between" on>
            <span className="num text-fg">
              <Num value={v?.shares} format={(x) => amount(x)} /> shares
            </span>
            {step >= 1 && extraShares !== null && extraShares > 0 && <span className="num ml-2 text-xs text-caution">+{amount(extraShares)} to come</span>}
          </Line>
          <Line label="Backing per share" on strong>
            <span className={cn("num font-semibold", v && v.backingPerShare <= 0 ? "text-premium" : "text-fg")}>
              <Num value={v ? Math.max(v.backingPerShare, 0) : null} format={(x) => usd(x, { precise: true })} />
            </span>
          </Line>
        </dl>

        {row && (
          <Link href={`/c/${row.ticker.toLowerCase()}`} className="group mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-lens hover:underline">
            Open the full breakdown
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
    </div>
  );
}

function Line({ label, on, off, strong, children }: { label: string; on: boolean; off?: string; strong?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className={cn("transition-colors duration-300", on ? (strong ? "font-medium text-fg" : "text-muted") : "text-faint")}>{label}</dt>
      <dd className="text-right">
        <motion.span key={on ? "on" : "off"} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="inline-block">
          {on ? children : <span className="text-xs text-faint">{off}</span>}
        </motion.span>
      </dd>
    </div>
  );
}
