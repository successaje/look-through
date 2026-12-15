"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useBoard } from "@/lib/hooks";
import { featured } from "@/lib/featured";
import { perDollar, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/ui/reveal";
import { Monogram } from "@/components/ui/bits";

/** Four things you can do, each shown with a small piece of the real interface. */
export function Tour() {
  const { data } = useBoard();
  const f = featured(data);
  const live = (data?.rows ?? []).filter((r) => r.primaryToken >= 0).slice(0, 4);
  const lenses = f?.token.lenses;

  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-20 sm:px-6 lg:py-28">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">What you can do</p>
          <h2 className="display mt-3 text-[2.05rem] sm:text-[2.7rem]">Four checks before you buy a single share.</h2>
        </Reveal>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Card href="/board" title="Scan the whole market" body="Every treasury company with a tokenized share on Solana, as a sortable table or a map of price against liquidity." delay={0}>
            <ul className="space-y-2">
              {(live.length ? live : Array.from({ length: 4 }).map(() => null)).map((r, i) =>
                r ? (
                  <li key={r.entityId} className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2">
                    <Monogram ticker={r.ticker} className="size-7 rounded-lg text-[8px]" />
                    <span className="flex-1 truncate text-sm text-fg">{r.name}</span>
                    <span className="num text-xs text-muted">{usdCompact(r.cryptoValueUsd)}</span>
                  </li>
                ) : (
                  <li key={i} className="skeleton h-[46px] rounded-xl" />
                ),
              )}
            </ul>
          </Card>

          <Card href={f ? `/c/${f.row.ticker.toLowerCase()}` : "/board"} title="See through one company" body="What it holds, what is paid out first, and what is left per share, on three lenses from flattering to strict." delay={0.06}>
            <div className="space-y-3">
              {(["basic", "diluted", "net"] as const).map((l, i) => {
                const v = lenses?.[l];
                const ok = !!v && (v.complete || l === "basic") && v.backingPerShare > 0;
                const w = ok ? Math.min((v!.multiple ?? 0) / 2, 1) * 100 : 0;
                return (
                  <div key={l} className="flex items-center gap-3">
                    <span className="w-20 text-xs text-muted">{["Basic", "Diluted", "After debt"][i]}</span>
                    <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-fg/[0.07]">
                      <span className={cn("absolute inset-y-0 left-0 rounded-full transition-[width] duration-700", (v?.multiple ?? 2) < 1 ? "bg-discount" : "bg-premium")} style={{ width: `${w}%` }} />
                    </span>
                    <span className="num w-12 text-right text-sm text-fg">{ok ? perDollar(v!.multiple) : "—"}</span>
                  </div>
                );
              })}
              <p className="pt-1 text-xs text-faint">{f ? `${f.row.name}, live` : "Loading a live example"}</p>
            </div>
          </Card>

          <Card href="/exit" title="Check your exit" body="A real routed quote for your size across every Solana venue, so you know what a sale would fetch before you buy." delay={0.12}>
            <div className="space-y-2.5">
              {[
                ["Sell 25%", 96],
                ["Sell 50%", 88],
                ["Sell everything", 74],
              ].map(([label, w]) => (
                <div key={label} className="flex items-center gap-3">
                  <span className="w-28 text-xs text-muted">{label}</span>
                  <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-fg/[0.07]">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-lens" style={{ width: `${w}%` }} />
                  </span>
                </div>
              ))}
              <p className="pt-1 text-xs text-faint">Illustration: the more you sell at once, the less of the quoted price you keep.</p>
            </div>
          </Card>

          <Card href="/compare" title="Compare two side by side" body="Same lens, same exit size, live prices. One shared scale shows which backing is cheaper and which is easier to leave." delay={0.18}>
            <div className="pt-5">
              <div className="relative h-2 rounded-full bg-fg/[0.07]">
                <span className="absolute left-1/2 top-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 bg-fg/50" />
                <span className="absolute left-[38%] top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-raised bg-lens" />
                <span className="absolute left-[61%] top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-raised bg-caution" />
              </div>
              <div className="mt-4 flex justify-between text-[11px] text-faint">
                <span className="num">$0</span>
                <span className="num">$1.00</span>
                <span className="num">$2.00</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

function Card({ href, title, body, delay, children }: { href: string; title: string; body: string; delay: number; children: React.ReactNode }) {
  return (
    <Reveal delay={delay} className="h-full">
      <Link href={href} className="card group flex h-full flex-col p-6 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-line-strong sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-fg">{title}</h3>
          <ArrowUpRight className="size-4 shrink-0 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
        </div>
        <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{body}</p>
        <div className="mt-auto rounded-2xl border border-line bg-sunken/70 p-4 pt-4 [margin-top:1.75rem]">{children}</div>
      </Link>
    </Reveal>
  );
}
