"use client";

import Link from "next/link";
import { useBoard } from "@/lib/hooks";
import { featured } from "@/lib/featured";
import { amount, perDollar, shortDate, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { Reveal } from "@/components/ui/reveal";
import { SourceLink } from "@/components/ui/bits";
import type { Lens } from "@/lib/lookthrough";

const STEPS: { lens: Lens; title: string; body: string }[] = [
  { lens: "basic", title: "Basic", body: "Take the crypto the company holds and divide it by the shares that exist today. This is the number most trackers publish, and the most flattering." },
  { lens: "diluted", title: "Fully diluted", body: "Now count every share that can still be issued: warrants, options, convertible notes. Same crypto, more shares to split it between." },
  { lens: "net", title: "After debt", body: "Finally, pay back everyone who ranks ahead of you. Lenders and preferred holders are paid before common shareholders see anything." },
];

/** The argument of the product, made with one company's live numbers. */
export function ThreeLenses() {
  const { data } = useBoard();
  const f = featured(data);
  const lenses = f?.token.lenses ?? null;
  const cap = f?.row.capital ?? null;
  const lead = f?.row.reserves[0];

  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">One share, three answers</p>
          <h2 className="display mt-3 text-[2.05rem] sm:text-[2.7rem]">A discount is only as real as the lens you measure it with.</h2>
          <p className="mt-5 text-[16px] leading-relaxed text-muted">
            {f && lead ? (
              <>
                {f.row.name} holds <span className="num text-fg">{amount(lead.amount)} {lead.symbol}</span>, worth <span className="num text-fg">{usdCompact(f.row.cryptoValueUsd)}</span>. Its tokenized share trades at <span className="num text-fg">{usd(f.token.price)}</span>. How much {lead.symbol} does a dollar buy you? It depends who you ask.
              </>
            ) : (
              "The same share can look like a bargain or look fully priced. It depends on what you count."
            )}
          </p>
        </Reveal>

        <div className="mt-14 grid gap-4 lg:grid-cols-3">
          {STEPS.map((s, i) => {
            const v = lenses?.[s.lens] ?? null;
            const available = !!v && (v.complete || s.lens === "basic");
            const multiple = available ? v!.multiple : null;
            const empty = available && v!.backingPerShare <= 0;
            return (
              <Reveal key={s.lens} delay={i * 0.1}>
                <article className="card flex h-full flex-col p-7">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[15px] font-medium text-fg">
                      <span className="num mr-2.5 text-faint">0{i + 1}</span>
                      {s.title}
                    </h3>
                    <span className="eyebrow">per $1.00 of {lead?.symbol ?? "crypto"}</span>
                  </div>
                  <p className={cn("num mt-7 text-[3.4rem] leading-none", multiple == null ? "text-faint" : multiple < 1 ? "text-discount" : "text-premium")}>
                    {empty ? "$0.00" : perDollar(multiple)}
                  </p>
                  <DollarMeter multiple={empty ? null : multiple} size="lg" className="mt-6" animateKey={`${s.lens}-${multiple?.toFixed(3)}`} />
                  <div className="mt-2 flex justify-between text-[10px] text-faint">
                    <span className="num">$0</span>
                    <span className="num">$1.00</span>
                    <span className="num">$2.00</span>
                  </div>
                  <p className="mt-6 text-sm leading-relaxed text-muted">{s.body}</p>
                  <p className="mt-auto pt-5 text-xs text-faint">
                    {!lenses
                      ? "Loading live figures"
                      : empty
                        ? "Debt and preferred stock exceed the crypto. Nothing is left for common shareholders on this lens."
                        : available
                          ? `${usd(v!.backingPerShare, { precise: true })} of backing behind each of ${amount(v!.shares)} shares`
                          : "No reviewed filing data for this lens yet"}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>

        {f && cap && (
          <Reveal delay={0.2}>
            <p className="mt-6 text-xs leading-relaxed text-faint">
              Capital structure for {f.row.name} as of {shortDate(cap.asOf)}, from <SourceLink href={cap.sourceUrl}>{cap.sourceLabel}</SourceLink>. Holdings and prices from CoinGecko API.{" "}
              <Link href={`/c/${f.row.ticker.toLowerCase()}`} className="text-lens hover:underline">
                See the full breakdown
              </Link>
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}
