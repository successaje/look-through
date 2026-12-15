"use client";

import type { CompanyRow, LensSet } from "@/lib/types";
import { LENSES } from "@/lib/lookthrough";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { resolveLens } from "@/lib/hooks";
import { amount, perDollar, usd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { multipleTone } from "@/lib/tone";

/** All three lenses side by side, so the reader sees how much each assumption costs. */
export function LensLadder({ row, lenses }: { row: CompanyRow; lenses: LensSet | null }) {
  const { lens: choice, setLens } = useLens();
  const active = resolveLens(choice, row);
  return (
    <div className="divide-y divide-line border-y border-line">
      {LENSES.map((l) => {
        const v = lenses?.[l] ?? null;
        const available = !!v && (v.complete || l === "basic");
        const empty = available && v!.backingPerShare <= 0;
        const on = active === l;
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLens(l)}
            aria-pressed={on}
            className={cn("grid w-full grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 px-1 py-4 text-left transition-colors sm:grid-cols-[150px_1fr_110px_84px]", on ? "bg-lens-soft/40" : "hover:bg-fg/[0.03]")}
          >
            <div>
              <p className={cn("flex items-center gap-2 text-sm font-medium", on ? "text-fg" : "text-muted")}>
                <span className={cn("size-1.5 rounded-full", on ? "bg-lens" : "bg-line-strong")} />
                {LENS_COPY[l].label}
              </p>
              <p className="num mt-1 pl-3.5 text-xs text-faint">{available ? `${amount(v!.shares)} shares` : "No filing data"}</p>
            </div>
            <DollarMeter multiple={available && !empty ? v!.multiple : null} size="md" className="order-last col-span-2 sm:order-none sm:col-span-1" />
            <p className="num hidden text-right text-sm text-muted sm:block" title="Backing per share">
              {available ? (empty ? "$0.00" : usd(v!.backingPerShare, { precise: true })) : "—"}
            </p>
            <p className={cn("num text-right text-lg", !available ? "text-faint" : multipleTone(v!.multiple, empty))}>
              {!available ? "—" : empty ? "n/a" : perDollar(v!.multiple)}
            </p>
          </button>
        );
      })}
    </div>
  );
}
