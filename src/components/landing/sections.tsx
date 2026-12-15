"use client";

import Link from "next/link";
import { ArrowRight, Ban, Droplets, Globe2, Landmark, Layers } from "lucide-react";
import { useBoard } from "@/lib/hooks";
import { Reveal } from "@/components/ui/reveal";
import { BoardSkeleton, BoardTable } from "@/components/board/board-table";
import { LensSwitch } from "@/components/lens/lens-switch";

const RISKS = [
  { icon: Ban, title: "You cannot redeem for the crypto", body: "A share is a claim on the company, not on its wallet. No one is obliged to hand you SOL for it, so a discount can last, or widen." },
  { icon: Landmark, title: "Lenders are paid first", body: "Convertible notes, credit lines and preferred stock rank ahead of common shares. For some companies they are larger than the crypto itself." },
  { icon: Layers, title: "More shares are coming", body: "Warrants struck near zero and at-the-market offerings add shares without adding crypto. The pile is split more ways over time." },
  { icon: Droplets, title: "The token market is thin", body: "Many tokenized shares have tens of thousands of dollars of liquidity. A price you can see is not a price you can sell at in size." },
  { icon: Globe2, title: "Not everyone may buy", body: "Most issuers exclude US persons and several other jurisdictions, and some require verified wallets. Check before you trade." },
];

export function RiskColumn() {
  return (
    <section className="border-t border-line bg-sunken/60">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
        <Reveal className="lg:sticky lg:top-24 lg:self-start">
          <p className="eyebrow">The risk column</p>
          <h2 className="display mt-3 text-[2.05rem] sm:text-[2.7rem]">Why a discount is not free money.</h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">
            Every figure in Look-Through sits beside the reasons it might deserve to be what it is. These five are shown on every company page, with that company&apos;s own numbers.
          </p>
        </Reveal>
        <ol className="divide-y divide-line border-y border-line">
          {RISKS.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.06}>
              <li className="grid grid-cols-[auto_1fr] gap-x-5 py-6">
                <span className="grid size-10 place-items-center rounded-full border border-line text-muted">
                  <r.icon className="size-[18px]" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="text-[17px] font-medium text-fg">{r.title}</h3>
                  <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-muted">{r.body}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function BoardPreview() {
  const { data } = useBoard();
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow">Live now</p>
            <h2 className="display mt-3 text-[2.05rem] sm:text-[2.7rem]">The largest treasuries you can hold on Solana.</h2>
          </div>
          <LensSwitch />
        </Reveal>
        <Reveal delay={0.1} className="mt-10">
          {data ? <BoardTable board={data} rows={data.rows} limit={7} /> : <BoardSkeleton rows={7} />}
        </Reveal>
        <Reveal delay={0.15} className="mt-8">
          <Link href="/board" className="group inline-flex items-center gap-2 text-[15px] text-fg">
            <span className="border-b border-line-strong pb-0.5 transition-colors group-hover:border-fg">See all {data?.rows.length ?? ""} companies</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

const PIPELINE = [
  { n: "01", title: "What they hold", body: "CoinGecko's public treasury data: every disclosed purchase, the running balance, and the crypto behind each share.", source: "CoinGecko API · treasury endpoints" },
  { n: "02", title: "What the token costs", body: "Live prices, volume and seven-day history for every tokenized share across five issuers, matched to their companies by ticker.", source: "CoinGecko API · market data" },
  { n: "03", title: "What ranks ahead", body: "Debt, preferred stock and fully diluted share counts read from company filings, each with its date and a link to the source.", source: "Company disclosures" },
  { n: "04", title: "What you could sell for", body: "A real routed quote for your size across every Solana venue, so the discount you see is the discount you would get.", source: "Jupiter" },
];

export function HowItWorks() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-3 text-[2.05rem] sm:text-[2.7rem]">Four questions, answered in order.</h2>
        </Reveal>
        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE.map((p, i) => (
            <Reveal key={p.n} delay={i * 0.08} className="h-full">
              <div className="flex h-full flex-col bg-bg p-7">
                <span className="num text-sm text-lens">{p.n}</span>
                <h3 className="mt-6 text-[19px] font-medium text-fg">{p.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{p.body}</p>
                <p className="eyebrow mt-auto pt-8">{p.source}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-24 text-center sm:px-6 lg:py-32">
        <Reveal>
          <h2 className="display mx-auto max-w-3xl text-[2.4rem] sm:text-[3.3rem]">
            Look before you <em className="text-lens">leap through.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-muted">Pick a company, choose your lens, and check your exit before you sign anything.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/board" className="inline-flex h-12 items-center gap-2 rounded-full bg-fg px-6 text-[15px] font-medium text-bg transition-transform hover:scale-[1.02]">
              Open the board <ArrowRight className="size-4" />
            </Link>
            <Link href="/exit" className="inline-flex h-12 items-center rounded-full border border-line-strong px-6 text-[15px] text-fg transition-colors hover:bg-fg/5">
              Check an exit
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
