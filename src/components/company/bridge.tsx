"use client";

import { motion } from "motion/react";
import type { CompanyRow } from "@/lib/types";
import { amount, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";

interface Step {
  label: string;
  note?: string;
  delta: number;
  kind: "start" | "add" | "subtract" | "total";
}

/**
 * The walk from "crypto the company holds" to "what is left for one share".
 * Each bar is drawn to the same dollar scale, so the size of the debt next to
 * the size of the treasury is something you see, not something you read.
 */
export function Bridge({ row, price }: { row: CompanyRow; price: number | null }) {
  const cap = row.capital;
  const crypto = row.cryptoValueUsd;
  const assets = (cap?.cashUsd ?? 0) + (cap?.otherAssetsUsd ?? 0);
  const debt = cap?.debtUsd ?? 0;
  const pref = cap?.preferredUsd ?? 0;
  const net = crypto + assets - debt - pref;
  const shares = cap?.dilutedShares ?? cap?.commonShares ?? null;

  const steps: Step[] = [{ label: "Crypto held", note: row.reserves.map((r) => `${amount(r.amount)} ${r.symbol}`).join(" + "), delta: crypto, kind: "start" }];
  if (assets > 0) steps.push({ label: "Cash and other assets", delta: assets, kind: "add" });
  if (debt > 0) steps.push({ label: "Debt", note: "Paid before shareholders", delta: -debt, kind: "subtract" });
  if (pref > 0) steps.push({ label: "Preferred stock", note: "Paid before common shareholders", delta: -pref, kind: "subtract" });
  steps.push({ label: "Left for common shareholders", delta: net, kind: "total" });

  const scale = Math.max(crypto + assets, 1);
  let running = 0;

  return (
    <div>
      <ol className="space-y-3.5">
        {steps.map((s, i) => {
          const isTotal = s.kind === "total";
          const start = isTotal ? 0 : s.delta >= 0 ? running : running + s.delta;
          const width = Math.abs(isTotal ? Math.max(net, 0) : s.delta);
          if (!isTotal) running += s.delta;
          const color = s.kind === "subtract" ? "var(--premium)" : isTotal ? "var(--lens)" : s.kind === "add" ? "var(--discount)" : "var(--fg)";
          return (
            <li key={s.label} className={cn("grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1.5", isTotal && "border-t border-line pt-4")}>
              <div className="min-w-0">
                <p className={cn("text-sm", isTotal ? "font-medium text-fg" : "text-fg")}>{s.label}</p>
                {s.note && <p className="mt-0.5 truncate text-xs text-faint">{s.note}</p>}
              </div>
              <p className={cn("num text-sm", s.kind === "subtract" ? "text-premium" : isTotal && net <= 0 ? "text-premium" : "text-fg")}>
                {s.kind === "subtract" ? "−" : s.kind === "add" ? "+" : ""}
                {usdCompact(Math.abs(s.delta))}
              </p>
              <div className="relative col-span-2 h-2.5 overflow-hidden rounded-full bg-fg/[0.06]">
                <motion.div
                  className="absolute inset-y-0 rounded-full"
                  style={{ background: color, opacity: s.kind === "start" ? 0.55 : 1 }}
                  initial={{ left: `${(Math.max(start, 0) / scale) * 100}%`, width: 0 }}
                  whileInView={{ left: `${(Math.max(start, 0) / scale) * 100}%`, width: `${(width / scale) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </li>
          );
        })}
      </ol>

      {shares && (
        <dl className="mt-6 grid grid-cols-3 gap-4 rounded-xl border border-line bg-sunken/60 p-4 text-sm">
          <div>
            <dt className="text-xs text-faint">Split between</dt>
            <dd className="num mt-1 text-fg">{amount(shares)} shares</dd>
            <dd className="mt-0.5 text-xs text-faint">{cap?.dilutedShares ? "fully diluted" : "common, today"}</dd>
          </div>
          <div>
            <dt className="text-xs text-faint">Backing per share</dt>
            <dd className={cn("num mt-1", net > 0 ? "text-fg" : "text-premium")}>{net > 0 ? usd(net / shares, { precise: true }) : "$0.00"}</dd>
          </div>
          <div>
            <dt className="text-xs text-faint">Token price</dt>
            <dd className="num mt-1 text-fg">{usd(price, { precise: true })}</dd>
          </div>
        </dl>
      )}
      {!cap && (
        <p className="mt-5 rounded-xl border border-dashed border-line-strong p-4 text-[13px] leading-relaxed text-muted">
          We have not yet reviewed this company&apos;s filings, so debt, preferred stock and future dilution are not shown here. Treat the basic figure as an upper bound on what backs each share.
        </p>
      )}
    </div>
  );
}
