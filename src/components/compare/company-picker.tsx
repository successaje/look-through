"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import type { CompanyRow } from "@/lib/types";
import { usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Monogram, ReserveChip } from "@/components/ui/bits";

/** Choose one company from the board. Searchable, keyboard-friendly, and it shows which have a live market. */
export function CompanyPicker({ rows, value, onChange, exclude, label }: { rows: CompanyRow[]; value: CompanyRow | null; onChange: (ticker: string) => void; exclude?: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const options = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => r.ticker !== exclude && (!needle || `${r.name} ${r.ticker}`.toLowerCase().includes(needle)));
  }, [rows, q, exclude]);
  const active = Math.min(cursor, Math.max(options.length - 1, 0));

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (ticker: string) => {
    onChange(ticker);
    setOpen(false);
    setQ("");
    setCursor(0);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-raised px-3.5 py-3 text-left transition-colors hover:border-line-strong"
      >
        {value ? (
          <>
            <Monogram ticker={value.ticker} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium text-fg">{value.name}</span>
              <span className="mt-0.5 flex items-center gap-2.5 text-xs text-faint">
                <span className="num">{value.ticker}</span>
                {value.reserves.slice(0, 2).map((r) => (
                  <ReserveChip key={r.coinId} symbol={r.symbol} />
                ))}
              </span>
            </span>
          </>
        ) : (
          <span className="flex-1 py-1.5 text-[15px] text-muted">Choose a company</span>
        )}
        <ChevronsUpDown className="size-4 shrink-0 text-faint" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="card absolute inset-x-0 top-[calc(100%+6px)] z-40 origin-top overflow-hidden"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor(Math.min(active + 1, options.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor(Math.max(active - 1, 0));
              } else if (e.key === "Enter" && options[active]) {
                e.preventDefault();
                choose(options[active].ticker);
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
          >
            <div className="flex items-center gap-2.5 border-b border-line px-3.5">
              <Search className="size-3.5 text-faint" />
              <input
                autoFocus
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setCursor(0);
                }}
                placeholder="Search"
                className="h-10 w-full bg-transparent text-sm text-fg !outline-none placeholder:text-faint"
              />
            </div>
            <ul role="listbox" aria-label={label} className="max-h-72 overflow-y-auto p-1.5">
              {options.length === 0 && <li className="px-3 py-5 text-center text-sm text-muted">No company matches.</li>}
              {options.map((r, i) => {
                const selected = r.ticker === value?.ticker;
                return (
                  <li key={r.entityId} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => choose(r.ticker)}
                      onPointerMove={() => setCursor(i)}
                      className={cn("flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left", i === active && "bg-fg/[0.07]", r.primaryToken < 0 && "opacity-60")}
                    >
                      <Monogram ticker={r.ticker} className="size-7 rounded-lg text-[8px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-fg">{r.name}</span>
                        <span className="num block text-[11px] text-faint">
                          {r.ticker} · {usdCompact(r.cryptoValueUsd)} held{r.primaryToken < 0 ? " · no live market" : ""}
                        </span>
                      </span>
                      {selected && <Check className="size-3.5 text-lens" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
