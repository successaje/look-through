"use client";

import { useMemo, useState } from "react";
import { ChartScatter, Rows3, Search } from "lucide-react";
import { useBoard, useNow } from "@/lib/hooks";
import { timeAgo, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { LensSwitch } from "@/components/lens/lens-switch";
import { MarketClockPill } from "@/components/site/spot-ticker";
import { BoardSkeleton, BoardTable } from "./board-table";
import { BoardMap } from "./board-map";
import { DataNotice } from "@/components/ui/data-notice";

const RESERVES = [
  { id: "all", label: "All" },
  { id: "solana", label: "SOL" },
  { id: "bitcoin", label: "BTC" },
  { id: "ethereum", label: "ETH" },
] as const;

export function BoardView() {
  const { data, error, isLoading } = useBoard();
  const now = useNow();
  const [reserve, setReserve] = useState<(typeof RESERVES)[number]["id"]>("all");
  const [pureOnly, setPureOnly] = useState(false);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"table" | "map">("table");

  const rows = useMemo(() => {
    if (!data) return [];
    const needle = q.trim().toLowerCase();
    return data.rows.filter((r) => {
      if (reserve !== "all" && r.reserves[0]?.coinId !== reserve) return false;
      if (pureOnly && r.kind !== "treasury") return false;
      if (needle && !`${r.name} ${r.ticker} ${r.tokens.map((t) => t.symbol).join(" ")}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [data, reserve, pureOnly, q]);

  const liveCount = data?.rows.filter((r) => r.primaryToken >= 0).length ?? 0;
  const total = data?.rows.reduce((s, r) => s + r.cryptoValueUsd, 0) ?? 0;

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">The board</p>
          <h1 className="display mt-3 text-[2.2rem] sm:text-[2.85rem]">
            Every treasury share on Solana, <em className="text-lens">seen through.</em>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            {data ? (
              <>
                {data.rows.length} public companies hold <span className="num text-fg">{usdCompact(total)}</span> of crypto and have shares trading on Solana as tokens. {liveCount} have a live market right now.
              </>
            ) : (
              "Public companies that hold crypto and have shares trading on Solana as tokens."
            )}
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          <MarketClockPill />
          {data && now > 0 && (
            <p className="text-xs text-faint">
              Prices <span className="num">{timeAgo(data.freshness.prices, now)}</span> · Holdings checked <span className="num">{timeAgo(data.freshness.holdings, now)}</span>
            </p>
          )}
        </div>
      </header>

      <div className="mt-9 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <LensSwitch showBlurb />
        <div className="flex flex-wrap items-center gap-2.5">
          <div role="tablist" aria-label="View" className="inline-flex rounded-full border border-line p-1">
            {(
              [
                ["table", "Table", Rows3],
                ["map", "Map", ChartScatter],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                role="tab"
                aria-selected={view === id}
                onClick={() => setView(id)}
                className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] transition-colors", view === id ? "bg-fg text-bg" : "text-muted hover:text-fg")}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>
          <div role="tablist" aria-label="Reserve asset" className="inline-flex rounded-full border border-line p-1">
            {RESERVES.map((r) => (
              <button
                key={r.id}
                role="tab"
                aria-selected={reserve === r.id}
                onClick={() => setReserve(r.id)}
                className={cn("rounded-full px-3 py-1 text-[13px] transition-colors", reserve === r.id ? "bg-fg text-bg" : "text-muted hover:text-fg")}
              >
                {r.label}
              </button>
            ))}
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line px-3 py-1.5 text-[13px] text-muted transition-colors hover:text-fg has-[:checked]:border-lens has-[:checked]:text-fg">
            <input type="checkbox" className="size-3.5 accent-[var(--lens)]" checked={pureOnly} onChange={(e) => setPureOnly(e.target.checked)} />
            Pure treasuries
          </label>
          <label className="relative">
            <span className="sr-only">Search companies and tokens</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search"
              className="h-[34px] w-40 rounded-full border border-line bg-transparent pl-8 pr-3 text-[13px] text-fg placeholder:text-faint !outline-none focus:border-lens"
            />
          </label>
        </div>
      </div>

      <section className="mt-6" aria-label="Board">
        {error ? (
          <DataNotice title="The board could not load" body={error.message} />
        ) : isLoading || !data ? (
          <BoardSkeleton rows={10} />
        ) : rows.length === 0 ? (
          <DataNotice title="Nothing matches those filters" body="Clear the search or switch the reserve asset back to All." />
        ) : view === "map" ? (
          <div className="card p-4 sm:p-6">
            <BoardMap rows={rows} />
          </div>
        ) : (
          <BoardTable board={data} rows={rows} />
        )}
      </section>

      <p className="mt-6 max-w-3xl text-xs leading-relaxed text-faint">
        “You pay per $1.00” is the token price divided by the backing behind one share under the selected lens. A star marks a company where the selected lens has no data and the strictest available lens is shown instead. Treasury and price data by CoinGecko API; liquidity and share reference prices by Jupiter.
      </p>
    </div>
  );
}
