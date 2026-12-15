"use client";

import Link from "next/link";
import { pickLens, useBoard } from "@/lib/hooks";
import { useLens } from "@/lib/lens-context";
import { perDollar, usd } from "@/lib/format";
import { cn } from "@/lib/cn";

/** A live tape of every tokenized share with a market: its price and what you pay per $1.00. */
export function Tape() {
  const { data } = useBoard();
  const { lens } = useLens();
  const items = (data?.rows ?? [])
    .filter((r) => r.primaryToken >= 0)
    .map((r) => {
      const t = r.tokens[r.primaryToken];
      const { view } = pickLens(lens, r, t);
      return { r, t, empty: !!view && view.backingPerShare <= 0, multiple: view?.multiple ?? null };
    });

  if (items.length === 0) return <div className="h-[49px] border-y border-line" aria-hidden />;

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map(({ r, t, empty, multiple }) => (
        <li key={r.entityId} className="shrink-0">
          <Link href={`/c/${r.ticker.toLowerCase()}`} tabIndex={hidden ? -1 : undefined} className="flex items-center gap-2.5 px-6 py-3.5 text-[13px] transition-colors hover:bg-fg/[0.04]">
            <span className="font-medium text-fg">{t.symbol}</span>
            <span className="num text-muted">{usd(t.price, { precise: true })}</span>
            <span className={cn("num", empty || (multiple ?? 2) >= 1 ? "text-premium" : "text-discount")}>{empty ? "nothing left after debt" : `${perDollar(multiple)} per $1`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="tape-wrap fade-x overflow-hidden border-y border-line" aria-label="Live prices">
      <div className="tape flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
