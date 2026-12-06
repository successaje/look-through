"use client";

import { useBoard } from "@/lib/hooks";
import { pctPoints, usd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Tooltip } from "@/components/ui/tooltip";

const ORDER: [string, string][] = [
  ["solana", "SOL"],
  ["bitcoin", "BTC"],
  ["ethereum", "ETH"],
];

/** Live reserve-asset prices. These are the inputs every look-through number moves with. */
export function SpotTicker({ className }: { className?: string }) {
  const { data } = useBoard();
  return (
    <div className={cn("flex items-center gap-4 text-xs", className)} aria-label="Reserve asset prices">
      {ORDER.map(([id, sym]) => {
        const s = data?.spot[id];
        const up = (s?.change24h ?? 0) >= 0;
        return (
          <span key={id} className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-faint">{sym}</span>
            {s ? (
              <>
                <span className="num text-fg">{usd(s.usd)}</span>
                <span className={cn("num", up ? "text-discount" : "text-premium")}>{pctPoints(s.change24h)}</span>
              </>
            ) : (
              <span className="skeleton inline-block h-3 w-16 translate-y-0.5" />
            )}
          </span>
        );
      })}
    </div>
  );
}

export function MarketClockPill({ className }: { className?: string }) {
  const { data } = useBoard();
  if (!data) return <span className={cn("skeleton inline-block h-6 w-40 rounded-full", className)} />;
  const { open, label } = data.clock;
  return (
    <Tooltip content={open ? "Listed shares are trading now, so token and share prices can be compared directly." : "Listed shares are not trading. Share prices shown are the last close; the tokens keep trading around the clock."}>
      <span className={cn("inline-flex items-center gap-2 rounded-full border border-line px-2.5 py-1 text-[11px] text-muted", className)}>
        <span className={cn("size-1.5 rounded-full", open ? "animate-pulse-dot bg-discount text-discount" : "bg-caution")} />
        {label}
      </span>
    </Tooltip>
  );
}
