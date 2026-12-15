"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import type { Board, CompanyRow } from "@/lib/types";
import { pickLens } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { amount, pct, perDollar, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { IssuerBadge, Monogram, Pill, ReserveChip } from "@/components/ui/bits";
import { Num } from "@/components/ui/num";
import { Sparkline } from "@/components/ui/sparkline";
import { Hint } from "@/components/ui/tooltip";
import { GLOSSARY } from "@/lib/glossary";

type SortKey = "treasury" | "multiple" | "liquidity" | "price" | "vsShare";

const KIND_LABEL = { treasury: null, hybrid: "Part business", operating: "Operating business" } as const;

export function BoardTable({ board, rows, limit }: { board: Board; rows: CompanyRow[]; limit?: number }) {
  const { lens } = useLens();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "treasury", dir: -1 });

  const sorted = useMemo(() => {
    const val = (r: CompanyRow): number | null => {
      const t = r.tokens[r.primaryToken];
      switch (sort.key) {
        case "treasury":
          return r.cryptoValueUsd;
        case "multiple":
          return pickLens(lens, r, t).view?.multiple ?? null;
        case "liquidity":
          return t?.liquidityUsd ?? null;
        case "price":
          return t?.price ?? null;
        case "vsShare":
          return t?.vsShare ?? null;
      }
    };
    const live = rows.filter((r) => r.primaryToken >= 0);
    const dead = rows.filter((r) => r.primaryToken < 0);
    live.sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      if (va === null && vb === null) return 0;
      if (va === null) return 1;
      if (vb === null) return -1;
      return (va - vb) * sort.dir;
    });
    const all = [...live, ...dead];
    return limit ? all.slice(0, limit) : all;
  }, [rows, sort, lens, limit]);

  const head = (key: SortKey, label: string, className?: string, hint?: React.ReactNode) => {
    const active = sort.key === key;
    return (
      <th scope="col" className={cn("px-3 py-3 font-normal", className)} aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
        <button
          type="button"
          onClick={() => setSort((s) => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === "multiple" ? 1 : -1 }))}
          className={cn("inline-flex items-center gap-1 transition-colors hover:text-fg", active && "text-fg")}
        >
          {label}
          {active && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
        </button>
        {hint && <Hint className="ml-1.5 translate-y-0.5">{hint}</Hint>}
      </th>
    );
  };

  return (
    <>
      {/* Desktop: a dense table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1000px] border-collapse text-sm [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <thead>
            <tr className="border-b border-line text-left text-xs text-faint">
              <th scope="col" className="py-3 pl-4 pr-3 font-normal">Company</th>
              {head("treasury", "Crypto held", "text-right", GLOSSARY.cryptoHeld)}
              <th scope="col" className="px-2.5 py-3 font-normal">Token</th>
              {head("price", "Token price", "text-right")}
              <th scope="col" className="px-2.5 py-3 text-right font-normal">
                Backing
                <Hint className="ml-1.5 translate-y-0.5">{GLOSSARY.backing}</Hint>
              </th>
              {head("multiple", "You pay per $1.00", "w-[196px]", GLOSSARY.youPay)}
              {head("vsShare", "vs share", "text-right", GLOSSARY.vsShare)}
              {head("liquidity", "Liquidity", "text-right", GLOSSARY.liquidity)}
              <th scope="col" className="py-3 pl-3 pr-4 text-right font-normal">7 days</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <Row key={r.entityId} r={r} i={i} marketOpen={board.clock.open} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: one card per company */}
      <ul className="space-y-3 md:hidden">
        {sorted.map((r) => (
          <MobileCard key={r.entityId} r={r} />
        ))}
      </ul>
    </>
  );
}

function Row({ r, i, marketOpen }: { r: CompanyRow; i: number; marketOpen: boolean }) {
  const { lens } = useLens();
  const t = r.tokens[r.primaryToken];
  const { lens: used, view, fellBack } = pickLens(lens, r, t);
  const live = !!t;
  const href = `/c/${r.ticker.toLowerCase()}`;
  const kind = KIND_LABEL[r.kind];

  return (
    <motion.tr
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(i * 0.018, 0.4), ease: [0.22, 1, 0.36, 1] }}
      className={cn("group relative border-b border-line transition-colors hover:bg-fg/[0.03]", !live && "opacity-55")}
    >
      <td className="py-3 pl-4 pr-3">
        <Link href={href} className="flex items-center gap-3 after:absolute after:inset-0">
          <Monogram ticker={r.ticker} />
          <span className="min-w-0">
            <span className="flex items-center gap-2">
              <span className="max-w-[170px] truncate font-medium text-fg" title={r.name}>{r.name}</span>
              <ArrowUpRight className="size-3.5 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
            </span>
            <span className="mt-0.5 flex items-center gap-2.5">
              <span className="num text-xs text-faint">{r.ticker}</span>
              {r.reserves.slice(0, 3).map((x) => (
                <ReserveChip key={x.coinId} symbol={x.symbol} />
              ))}
            </span>
          </span>
        </Link>
      </td>
      <td className="px-2.5 py-3 text-right">
        <Num value={r.cryptoValueUsd} format={usdCompact} className="text-fg" />
        <div className="num mt-0.5 text-xs text-faint">
          {amount(r.reserves[0].amount)} {r.reserves[0].symbol}
        </div>
      </td>
      <td className="px-2.5 py-3">
        {t ? (
          <span className="flex items-center gap-2">
            <span className="num text-fg">{t.symbol}</span>
            <IssuerBadge issuer={t.issuer} />
            {r.tokens.length > 1 && <span className="text-xs text-faint">+{r.tokens.length - 1}</span>}
          </span>
        ) : (
          <span className="text-xs text-faint">No live market</span>
        )}
      </td>
      <td className="px-2.5 py-3 text-right">
        <Num value={t?.price} format={(v) => usd(v, { precise: true })} className="text-fg" flash />
        {t?.change24h != null && <div className={cn("num mt-0.5 text-xs", t.change24h >= 0 ? "text-discount" : "text-premium")}>{pct(t.change24h / 100)}</div>}
      </td>
      <td className="px-2.5 py-3 text-right">
        <Num value={view && view.backingPerShare > 0 ? view.backingPerShare : null} format={(v) => usd(v, { precise: true })} className="text-fg" />
        <div className="mt-0.5 text-xs text-faint" title={fellBack ? "The selected lens has no data for this company; showing the strictest available." : LENS_COPY[used].blurb}>
          {LENS_COPY[used].short}
          {fellBack && " *"}
        </div>
      </td>
      <td className="px-2.5 py-3">
        {view && view.backingPerShare <= 0 ? (
          <Pill tone="premium" title="Debt and preferred stock exceed the value of the crypto. Nothing is left for common shareholders on this lens.">
            Nothing left after debt
          </Pill>
        ) : (
          <div className="flex items-center gap-3">
            <Num
              value={view?.multiple}
              format={perDollar}
              className={cn("w-[62px] shrink-0 text-right text-[15px]", view?.multiple == null ? "" : view.multiple < 1 ? "text-discount" : "text-premium")}
            />
            {kind ? <Pill title="Most of this company's value is its business, not its crypto. The multiple is not a discount or premium in the usual sense.">{kind}</Pill> : <DollarMeter multiple={view?.multiple ?? null} size="sm" className="max-w-[84px]" />}
          </div>
        )}
      </td>
      <td className="px-2.5 py-3 text-right">
        <span className={cn("num", t?.vsShare == null ? "text-faint" : Math.abs(t.vsShare) < 0.005 ? "text-muted" : t.vsShare < 0 ? "text-discount" : "text-premium")}>{pct(t?.vsShare)}</span>
        {!marketOpen && t?.vsShare != null && <div className="mt-0.5 text-xs text-faint">vs last close</div>}
      </td>
      <td className="px-2.5 py-3 text-right">
        <span className={cn("num", (t?.liquidityUsd ?? 0) < 25_000 ? "text-caution" : "text-fg")}>{usdCompact(t?.liquidityUsd)}</span>
        {t && (t.liquidityUsd ?? 0) < 25_000 && <div className="mt-0.5 text-xs text-faint">thin</div>}
      </td>
      <td className="py-3 pl-3 pr-4">
        <Sparkline points={t?.sparkline ?? null} width={76} className="ml-auto" />
      </td>
    </motion.tr>
  );
}

function MobileCard({ r }: { r: CompanyRow }) {
  const { lens } = useLens();
  const t = r.tokens[r.primaryToken];
  const { lens: used, view } = pickLens(lens, r, t);
  const kind = KIND_LABEL[r.kind];
  return (
    <li>
      <Link href={`/c/${r.ticker.toLowerCase()}`} className={cn("card block p-4 transition-colors active:bg-fg/[0.03]", !t && "opacity-60")}>
        <div className="flex items-center gap-3">
          <Monogram ticker={r.ticker} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-fg">{r.name}</p>
            <p className="mt-0.5 flex items-center gap-2.5 text-xs text-faint">
              <span className="num">{t?.symbol ?? r.ticker}</span>
              {r.reserves.slice(0, 2).map((x) => (
                <ReserveChip key={x.coinId} symbol={x.symbol} />
              ))}
            </p>
          </div>
          <div className="text-right">
            <p className="num text-fg">{usd(t?.price, { precise: true })}</p>
            <p className="num mt-0.5 text-xs text-faint">{usdCompact(r.cryptoValueUsd)} held</p>
          </div>
        </div>
        <div className="mt-4 flex items-end justify-between gap-4 border-t border-line pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-faint">You pay per $1.00 · {LENS_COPY[used].short}</p>
            {view && view.backingPerShare <= 0 ? (
              <p className="mt-1 text-sm text-premium">Nothing left after debt</p>
            ) : (
              <div className="mt-1.5 flex items-center gap-3">
                <span className={cn("num text-lg", view?.multiple == null ? "text-faint" : view.multiple < 1 ? "text-discount" : "text-premium")}>{perDollar(view?.multiple)}</span>
                {kind ? <Pill>{kind}</Pill> : <DollarMeter multiple={view?.multiple ?? null} size="sm" className="max-w-[120px]" />}
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs text-faint">Liquidity</p>
            <p className={cn("num mt-1", (t?.liquidityUsd ?? 0) < 25_000 ? "text-caution" : "text-fg")}>{t ? usdCompact(t.liquidityUsd) : "None"}</p>
          </div>
        </div>
      </Link>
    </li>
  );
}

export function BoardSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="divide-y divide-line border-y border-line" aria-busy="true" aria-label="Loading the board">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <span className="skeleton size-9 rounded-[10px]" />
          <span className="skeleton h-4 w-40" />
          <span className="skeleton ml-auto hidden h-4 w-20 sm:block" />
          <span className="skeleton hidden h-4 w-24 md:block" />
          <span className="skeleton h-4 w-28" />
          <span className="skeleton hidden h-4 w-16 lg:block" />
        </div>
      ))}
    </div>
  );
}
