import Link from "next/link";
import { ArrowRight, Ban, Droplets, Globe2, Landmark, Layers } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const RISKS = [
  { icon: Ban, title: "You cannot redeem for the crypto", body: "A share is a claim on the company, not on its wallet. No one is obliged to hand you SOL for it, so a discount can last, or widen." },
  { icon: Landmark, title: "Lenders are paid first", body: "Convertible notes, credit lines and preferred stock rank ahead of common shares. For some companies they are larger than the crypto itself." },
  { icon: Layers, title: "More shares are coming", body: "Warrants struck near zero and at-the-market offerings add shares without adding crypto. The pile is split more ways over time." },
  { icon: Droplets, title: "The token market is thin", body: "Many tokenized shares have tens of thousands of dollars of liquidity. A price you can see is not a price you can sell at in size." },
  { icon: Globe2, title: "Not everyone may buy", body: "Most issuers exclude US persons and several other jurisdictions, and some require verified wallets. Check before you trade." },
];

export function RiskColumn() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16 lg:py-24">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">The risk column</p>
          <h2 className="display mt-3 text-[2rem] sm:text-[2.5rem]">Why a discount is not free money.</h2>
          <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted">
            Every figure in Look-Through sits beside the reasons it might deserve to be what it is. These five appear on every company page, with that company&apos;s own numbers.
          </p>
          <Link href="/methodology#risks" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-lens hover:underline">
            Read the methodology <ArrowRight className="size-3.5" />
          </Link>
        </Reveal>
        <ol className="space-y-3">
          {RISKS.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.05}>
              <li className="card flex gap-4 p-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sunken text-muted">
                  <r.icon className="size-5" strokeWidth={1.7} />
                </span>
                <div>
                  <h3 className="text-base font-semibold text-fg">{r.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{r.body}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PIPELINE = [
  { title: "What they hold", body: "CoinGecko's public treasury data: every disclosed purchase, the running balance, and the crypto behind each share.", source: "CoinGecko API · treasury" },
  { title: "What the token costs", body: "Live prices, volume and seven-day history for every tokenized share, matched to its company by ticker.", source: "CoinGecko API · markets" },
  { title: "What ranks ahead", body: "Debt, preferred stock and fully diluted share counts read from company filings, each with its date and source.", source: "Company filings" },
  { title: "What you could sell for", body: "A real routed quote for your size across every Solana venue, so the discount you see is the one you would get.", source: "Jupiter" },
];

export function HowItWorks() {
  return (
    <section className="border-t border-line bg-sunken">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">How it works</p>
          <h2 className="display mt-3 text-[2rem] sm:text-[2.5rem]">Four questions, answered in order.</h2>
        </Reveal>
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06} className="h-full">
              <li className="card flex h-full flex-col p-6">
                <span className="grid size-7 place-items-center rounded-full bg-fg text-[13px] font-semibold text-bg">{i + 1}</span>
                <h3 className="mt-5 text-[17px] font-semibold text-fg">{p.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{p.body}</p>
                <p className="mt-auto pt-6 text-[13px] font-medium text-faint">{p.source}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function ClosingCta() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1200px] px-4 py-20 text-center sm:px-6 lg:py-28">
        <Reveal>
          <h2 className="display mx-auto max-w-2xl text-[2.25rem] sm:text-[3rem]">Look before you buy.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[17px] leading-relaxed text-muted">Pick a company, choose your lens, and check your exit before you sign anything.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/board" className="btn btn-lg btn-primary">
              Open the board <ArrowRight className="size-4" />
            </Link>
            <Link href="/exit" className="btn btn-lg btn-secondary">
              Check an exit
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
