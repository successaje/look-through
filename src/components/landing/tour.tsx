"use client";

import Link from "next/link";
import { ArrowLeftRight, ArrowRight, LayoutList, LogOut, ScanSearch } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const FEATURES = [
  { href: "/board", icon: LayoutList, title: "Scan the whole market", body: "Every treasury company with a tokenized share on Solana, as a sortable table or a map of price against liquidity." },
  { href: "/board", icon: ScanSearch, title: "See through one company", body: "What it holds, what is paid out first, and what is left per share, on three lenses from flattering to strict." },
  { href: "/exit", icon: LogOut, title: "Check your exit", body: "A real routed quote for your size across every Solana venue, so you know what a sale would fetch before you buy." },
  { href: "/compare", icon: ArrowLeftRight, title: "Compare two side by side", body: "Same lens, same exit size, live prices. See which backing is cheaper and which is easier to leave." },
];

/** What you can do, in four plain statements. */
export function Tour() {
  return (
    <section className="border-t border-line bg-sunken">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">What you can do</p>
          <h2 className="display mt-3 text-[2rem] sm:text-[2.5rem]">Four checks before you buy a single share.</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06} className="h-full">
              <Link href={f.href} className="card group flex h-full flex-col p-6 transition-shadow duration-200 hover:shadow-pop">
                <span className="grid size-10 place-items-center rounded-lg bg-lens-soft text-lens">
                  <f.icon className="size-5" strokeWidth={1.8} />
                </span>
                <h3 className="mt-5 text-[17px] font-semibold text-fg">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.body}</p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-medium text-lens">
                  Open
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
