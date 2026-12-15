"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CompanyRow } from "@/lib/types";
import { pickLens } from "@/lib/hooks";
import { LENS_COPY } from "@/lib/lens-context";
import { perDollar, usdCompact } from "@/lib/format";
import { Monogram } from "@/components/ui/bits";

interface Insight {
  label: string;
  row: CompanyRow;
  value: string;
  tone?: "discount";
  body: string;
}

/**
 * Three things worth noticing on the board right now, each worked out from the
 * live rows. They are observations, not recommendations.
 */
export function BoardInsights({ rows }: { rows: CompanyRow[] }) {
  const live = rows.filter((r) => r.primaryToken >= 0 && r.kind === "treasury");
  const strict = live
    .map((r) => ({ r, ...pickLens("auto", r, r.tokens[r.primaryToken]) }))
    .filter((x) => x.view && x.view.multiple != null && x.view.backingPerShare > 0);

  const insights: Insight[] = [];

  const cheapest = [...strict].sort((a, b) => a.view!.multiple! - b.view!.multiple!)[0];
  if (cheapest) {
    const m = cheapest.view!.multiple!;
    insights.push({
      label: "Lowest price per $1.00 of backing",
      row: cheapest.r,
      value: perDollar(m),
      tone: m < 1 ? "discount" : undefined,
      body: cheapest.r.capital
        ? `On the ${LENS_COPY[cheapest.lens].label.toLowerCase()} lens, the strictest one with reviewed data.`
        : "On the basic lens only. Debt and future shares have not been reviewed, so treat it as a best case.",
    });
  }

  const gap = strict
    .filter((x) => x.lens !== "basic" && x.r.tokens[x.r.primaryToken].lenses?.basic.multiple != null)
    .map((x) => ({ ...x, basic: x.r.tokens[x.r.primaryToken].lenses!.basic.multiple! }))
    .sort((a, b) => b.view!.multiple! / b.basic - a.view!.multiple! / a.basic)[0];
  if (gap) {
    insights.push({
      label: "Biggest gap between headline and reality",
      row: gap.r,
      value: `${perDollar(gap.basic)} → ${perDollar(gap.view!.multiple)}`,
      body: `What you pay per $1.00 on the basic lens, and once ${gap.lens === "net" ? "debt and future shares are" : "future shares are"} counted.`,
    });
  }

  const deepest = [...live].sort((a, b) => (b.tokens[b.primaryToken].liquidityUsd ?? 0) - (a.tokens[a.primaryToken].liquidityUsd ?? 0))[0];
  if (deepest) {
    insights.push({
      label: "Easiest to get out of",
      row: deepest,
      value: usdCompact(deepest.tokens[deepest.primaryToken].liquidityUsd),
      body: `On-chain liquidity for ${deepest.tokens[deepest.primaryToken].symbol}, the deepest market among pure treasury companies.`,
    });
  }

  if (insights.length === 0) return null;

  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {insights.map((it) => (
        <li key={it.label}>
          <Link href={`/c/${it.row.ticker.toLowerCase()}`} className="card card-hover group flex h-full flex-col p-5">
            <p className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted">
              {it.label}
              <ArrowUpRight className="size-4 shrink-0 text-faint transition-colors group-hover:text-fg" />
            </p>
            <p className={`num mt-3 text-[1.75rem] font-semibold leading-none tracking-[-0.03em] ${it.tone === "discount" ? "text-discount" : "text-fg"}`}>{it.value}</p>
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-fg">
              <Monogram ticker={it.row.ticker} className="size-6 rounded-md text-[8px]" />
              <span className="truncate">{it.row.name}</span>
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-faint">{it.body}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** How to read the "You pay per $1.00" column, drawn with the same marks the table uses. */
export function BoardLegend() {
  return (
    <div className="rounded-xl border border-line bg-sunken/60 px-4 py-3.5 sm:px-5">
      <ul className="flex flex-col gap-x-8 gap-y-2.5 text-[13px] text-muted lg:flex-row lg:items-center [&>li]:whitespace-nowrap">
        <li className="font-medium text-fg">How to read it</li>
        <li className="flex items-center gap-2.5">
          <Mark fill={0.3} color="var(--discount)" />
          <span><b className="num font-medium text-discount">$0.60</b> below backing</span>
        </li>
        <li className="flex items-center gap-2.5">
          <Mark fill={0.5} color="var(--over)" />
          <span><b className="num font-medium text-fg">$1.00</b> price equals backing</span>
        </li>
        <li className="flex items-center gap-2.5">
          <Mark fill={0.75} color="var(--over)" />
          <span><b className="num font-medium text-fg">$1.50</b> above backing</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="w-12 text-center text-faint">—</span>
          <span>operating business, crypto is a small part</span>
        </li>
      </ul>
    </div>
  );
}

function Mark({ fill, color }: { fill: number; color: string }) {
  return (
    <span className="relative block h-1.5 w-12 shrink-0" aria-hidden>
      <span className="absolute inset-0 overflow-hidden rounded-full bg-fg/[0.08]">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${fill * 100}%`, background: color }} />
      </span>
      <span className="absolute left-1/2 top-1/2 h-[220%] w-px -translate-x-1/2 -translate-y-1/2 bg-fg/50" />
    </span>
  );
}
