"use client";

import Link from "next/link";
import { useBoard } from "@/lib/hooks";
import { featured } from "@/lib/featured";
import { multipleTone } from "@/lib/tone";
import { amount, perDollar, shortDate, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { Reveal } from "@/components/ui/reveal";
import { SourceLink } from "@/components/ui/bits";
import type { Lens } from "@/lib/lookthrough";

const STEPS: { lens: Lens; title: string; body: string }[] = [
  { lens: "basic", title: "Basic", body: "Crypto held, divided by the shares that exist today. The number most trackers publish, and the most flattering." },
  { lens: "diluted", title: "Fully diluted", body: "Count every share that can still be issued: warrants, options, convertible notes. Same crypto, more shares." },
  { lens: "net", title: "After debt", body: "Pay back everyone who ranks ahead of you. Lenders and preferred holders are paid before common shareholders." },
];

/** The argument of the product, made with one company's live numbers. */
export function ThreeLenses() {
  const { data } = useBoard();
  const f = featured(data);
  const lenses = f?.token.lenses ?? null;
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
                {f.row.name} holds <span className="num font-medium text-fg">{amount(lead.amount)} {lead.symbol}</span>, worth <span className="num font-medium text-fg">{usdCompact(f.row.cryptoValueUsd)}</span>. Its tokenized share trades at <span className="num font-medium text-fg">{usd(f.token.price)}</span>. What does a dollar of {lead.symbol} cost you through it?
              </>
            ) : (
              "The same share can look like a bargain or look fully priced. It depends on what you count."
            )}
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {STEPS.map((s, i) => {
            const v = lenses?.[s.lens] ?? null;
            const available = !!v && (v.complete || s.lens === "basic");
            const multiple = available ? v!.multiple : null;
            const empty = available && v!.backingPerShare <= 0;
            return (
              <Reveal key={s.lens} delay={i * 0.08} className="h-full">
                <article className="card flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-center gap-3">
                    <span className="grid size-7 place-items-center rounded-full bg-sunken text-[13px] font-semibold text-muted">{i + 1}</span>
                    <h3 className="text-[17px] font-semibold text-fg">{s.title}</h3>
                  </div>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.body}</p>
                  <div className="mt-auto pt-8">
                    <p className="text-sm text-muted">You pay, per $1.00 of {lead?.symbol ?? "crypto"}</p>
                    <p className={cn("num mt-1 text-[2.75rem] font-semibold leading-none tracking-[-0.04em]", multipleTone(multiple, empty))}>{empty ? "$0.00" : perDollar(multiple)}</p>
                    <DollarMeter multiple={empty ? null : multiple} size="lg" className="mt-5" animateKey={`${s.lens}-${multiple?.toFixed(3)}`} />
                    <div className="mt-2 flex justify-between text-xs text-faint">
                      <span className="num">$0</span>
                      <span className="num">$1.00</span>
                      <span className="num">$2.00</span>
                    </div>
                    <p className="mt-4 text-[13px] text-faint">
                      {!lenses
                        ? "Loading live figures"
                        : empty
                          ? "Debt and preferred stock exceed the crypto. Nothing is left for common shareholders."
                          : available
                            ? `${usd(v!.backingPerShare, { precise: true })} behind each of ${amount(v!.shares)} shares`
                            : "No reviewed filing data for this lens yet"}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        {f && cap && (
          <p className="mt-6 text-center text-[13px] leading-relaxed text-faint">
            Capital structure for {f.row.name} as of {shortDate(cap.asOf)}, from <SourceLink href={cap.sourceUrl}>{cap.sourceLabel}</SourceLink>. Holdings and prices from CoinGecko API.{" "}
            <Link href={`/c/${f.row.ticker.toLowerCase()}`} className="font-medium text-lens hover:underline">
              See the full breakdown
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
