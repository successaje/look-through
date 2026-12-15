"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Wallet } from "lucide-react";
import { pickLens, useBoard } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { useWallet } from "@/lib/wallet/context";
import type { CompanyRow, TokenView } from "@/lib/types";
import { amount, perDollar, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ExitCheck } from "@/components/company/exit-check";
import { LensSwitch } from "@/components/lens/lens-switch";
import { IssuerBadge, Monogram } from "@/components/ui/bits";
import { DataNotice } from "@/components/ui/data-notice";

interface Holding {
  row: CompanyRow;
  token: TokenView;
  amount: number | null;
}

export function ExitView() {
  const { data: board, isLoading } = useBoard();
  const { address, wallets, connect, connecting } = useWallet();
  const { lens } = useLens();
  const [selected, setSelected] = useState<string | null>(null);

  const balances = useQuery({
    queryKey: ["balances", address],
    enabled: !!address,
    queryFn: async () => {
      const res = await fetch(`/api/balances?owner=${address}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not read your balances");
      return body.balances as { mint: string; amount: number }[];
    },
    refetchInterval: 60_000,
  });

  const tradable = useMemo<Holding[]>(() => {
    if (!board) return [];
    return board.rows.flatMap((row) => row.tokens.filter((t) => t.tradable).map((token) => ({ row, token, amount: null })));
  }, [board]);

  const held = useMemo<Holding[]>(() => {
    if (!board || !balances.data) return [];
    const out: Holding[] = [];
    for (const b of balances.data) {
      for (const row of board.rows) {
        const token = row.tokens.find((t) => t.mint === b.mint);
        if (token) out.push({ row, token, amount: b.amount });
      }
    }
    return out.sort((a, b) => (b.amount ?? 0) * (b.token.price ?? 0) - (a.amount ?? 0) * (a.token.price ?? 0));
  }, [board, balances.data]);

  const list = held.length > 0 ? held : tradable;
  const active = list.find((h) => h.token.mint === selected) ?? list[0];
  const heldValue = held.reduce((s, h) => s + (h.amount ?? 0) * (h.token.price ?? 0), 0);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Exit check</p>
        <h1 className="display mt-3 text-[2.2rem] sm:text-[2.85rem]">
          The price you see is not the price you <em className="text-lens">get.</em>
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Tokenized treasury shares trade in small pools. Pick a token, or connect a wallet to check what you already hold, and see what a real sale would fetch right now across every Solana venue.
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <LensSwitch />
        {!address ? (
          wallets.length > 0 ? (
            <button type="button" disabled={connecting} onClick={() => connect(wallets[0])} className="inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-fg transition-colors hover:bg-fg/5">
              <Wallet className="size-4" />
              {connecting ? "Connecting…" : "Check my wallet"}
            </button>
          ) : (
            <p className="text-xs text-faint">Install a Solana wallet to check your own holdings. Read-only; only your public address is used.</p>
          )
        ) : balances.isLoading ? (
          <span className="skeleton h-5 w-48" />
        ) : balances.error ? (
          <p className="text-xs text-premium">{balances.error.message}</p>
        ) : held.length > 0 ? (
          <p className="text-sm text-muted">
            Your wallet holds <span className="num text-fg">{held.length}</span> tokenized treasury {held.length === 1 ? "share" : "shares"}, <span className="num text-fg">{usd(heldValue)}</span> at mid prices.
          </p>
        ) : (
          <p className="text-sm text-muted">Your wallet holds none of the tokens we track. Showing every live market instead.</p>
        )}
      </div>

      {isLoading || !board ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="skeleton block h-16 rounded-xl" />
            ))}
          </div>
          <span className="skeleton block h-96 rounded-2xl" />
        </div>
      ) : !active ? (
        <DataNotice className="mt-8" title="No live markets right now" body="None of the tracked tokens has enough on-chain liquidity to quote. Try again shortly." />
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[340px_1fr]">
          <ul className="max-h-[620px] space-y-1.5 overflow-y-auto pr-1" aria-label={held.length > 0 ? "Your holdings" : "Live markets"}>
            {list.map((h) => {
              const on = h.token.mint === active.token.mint;
              const { view } = pickLens(lens, h.row, h.token);
              return (
                <li key={h.token.mint}>
                  <button
                    type="button"
                    onClick={() => setSelected(h.token.mint)}
                    aria-pressed={on}
                    className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors", on ? "border-lens bg-lens-soft" : "border-line hover:bg-fg/[0.03]")}
                  >
                    <Monogram ticker={h.row.ticker} className="size-8 text-[9px]" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="num text-sm text-fg">{h.token.symbol}</span>
                        <IssuerBadge issuer={h.token.issuer} />
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-faint">
                        {h.amount !== null ? `${amount(h.amount, 2)} held · ${usd(h.amount * (h.token.price ?? 0))}` : `${usdCompact(h.token.liquidityUsd)} liquidity`}
                      </span>
                    </span>
                    <span className={cn("num text-sm", view?.multiple == null ? "text-faint" : view.multiple < 1 ? "text-discount" : "text-premium")}>
                      {view && view.backingPerShare <= 0 ? "n/a" : perDollar(view?.multiple)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <ActivePanel key={active.token.mint} holding={active} />
        </div>
      )}
    </div>
  );
}

function ActivePanel({ holding }: { holding: Holding }) {
  const { lens: choice } = useLens();
  const { row, token } = holding;
  const { lens, view } = pickLens(choice, row, token);
  const empty = !!view && view.backingPerShare <= 0;
  return (
    <section className="card p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{row.name}</p>
          <h2 className="display mt-2 text-[1.7rem]">
            {token.symbol} at <span className="num text-[1.7rem]">{usd(token.price, { precise: true })}</span>
          </h2>
        </div>
        <div className="text-right">
          <p className="eyebrow">Headline · {LENS_COPY[lens].short}</p>
          <p className={cn("num mt-2 text-[1.7rem] leading-none", empty || (view?.multiple ?? 2) >= 1 ? "text-premium" : "text-discount")}>{empty ? "n/a" : perDollar(view?.multiple)}</p>
          <p className="mt-1 text-xs text-faint">per $1.00 of backing, at mid</p>
        </div>
      </div>
      <div className="mt-7">
        <ExitCheck row={row} token={token} view={view} initialTokens={holding.amount ?? undefined} />
      </div>
      <Link href={`/c/${row.ticker.toLowerCase()}`} className="mt-6 inline-flex items-center gap-1.5 text-sm text-fg">
        <span className="border-b border-line-strong pb-0.5">Full breakdown for {row.name}</span>
        <ArrowUpRight className="size-3.5" />
      </Link>
    </section>
  );
}
