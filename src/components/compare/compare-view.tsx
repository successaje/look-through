"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import { ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { pickLens, useBoard, useQuote } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { GLOSSARY } from "@/lib/glossary";
import type { CompanyRow, LensView, TokenView } from "@/lib/types";
import { amount, pct, perDollar, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { LensSwitch } from "@/components/lens/lens-switch";
import { DataNotice } from "@/components/ui/data-notice";
import { Hint } from "@/components/ui/tooltip";
import { CompanyPicker } from "./company-picker";

const EXIT_USD = 5_000;
const A_COLOR = "var(--lens)";
const B_COLOR = "var(--caution)";

interface Side {
  row: CompanyRow;
  token: TokenView | undefined;
  view: LensView | null;
  empty: boolean;
  multiple: number | null;
  liabilities: number | null;
  dilution: number | null;
}

function build(row: CompanyRow | null, choice: Parameters<typeof pickLens>[0]): Side | null {
  if (!row) return null;
  const token = row.primaryToken >= 0 ? row.tokens[row.primaryToken] : undefined;
  const { view } = pickLens(choice, row, token);
  const empty = !!view && view.backingPerShare <= 0;
  const c = row.capital;
  return {
    row,
    token,
    view,
    empty,
    multiple: empty ? null : (view?.multiple ?? null),
    liabilities: c ? ((c.debtUsd ?? 0) + (c.preferredUsd ?? 0)) / row.cryptoValueUsd : null,
    dilution: c?.dilutedShares && c.commonShares ? c.dilutedShares / c.commonShares - 1 : null,
  };
}

export function CompareView() {
  const { data: board, error, isLoading } = useBoard();
  const { lens } = useLens();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const rows = useMemo(() => board?.rows ?? [], [board]);
  const find = useCallback((t: string | null) => (t ? (rows.find((r) => r.ticker.toLowerCase() === t.toLowerCase()) ?? null) : null), [rows]);

  // Default to the two largest pure treasuries with a live market, so the page opens on a meaningful pair.
  const defaults = useMemo(() => {
    const live = rows.filter((r) => r.primaryToken >= 0 && r.kind === "treasury");
    const reviewed = live.filter((r) => r.capital);
    const pool = reviewed.length >= 2 ? reviewed : live.length >= 2 ? live : rows;
    return [pool[0] ?? null, pool[1] ?? null] as const;
  }, [rows]);

  const rowA = find(params.get("a")) ?? defaults[0];
  const rowB = find(params.get("b")) ?? (defaults[1]?.ticker === rowA?.ticker ? defaults[0] : defaults[1]);

  const setPair = useCallback(
    (a: string | undefined, b: string | undefined) => {
      const next = new URLSearchParams();
      if (a) next.set("a", a.toLowerCase());
      if (b) next.set("b", b.toLowerCase());
      router.replace(`${pathname}?${next}`, { scroll: false });
    },
    [router, pathname],
  );

  const a = build(rowA, lens);
  const b = build(rowB, lens);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Compare</p>
        <h1 className="display mt-3 text-[2.2rem] sm:text-[2.85rem]">
          Two shares, <em className="text-lens">one lens.</em>
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">Put any two treasury companies side by side. Same lens, same exit size, live prices. The link in your address bar always opens this exact pair.</p>
      </header>

      {error ? (
        <DataNotice className="mt-10" title="The comparison could not load" body={error.message} />
      ) : isLoading || !board || !a || !b ? (
        <div className="mt-10 space-y-4" aria-busy="true">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <span className="skeleton h-[66px] rounded-2xl" />
            <span className="hidden size-10 sm:block" />
            <span className="skeleton h-[66px] rounded-2xl" />
          </div>
          <span className="skeleton block h-64 rounded-2xl" />
          <span className="skeleton block h-96 rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="mt-10 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <CompanyPicker rows={rows} value={a.row} exclude={b.row.ticker} label="First company" onChange={(t) => setPair(t, b.row.ticker)} />
            <button
              type="button"
              onClick={() => setPair(b.row.ticker, a.row.ticker)}
              aria-label="Swap the two companies"
              className="mx-auto grid size-10 place-items-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-fg"
            >
              <ArrowLeftRight className="size-4" />
            </button>
            <CompanyPicker rows={rows} value={b.row} exclude={a.row.ticker} label="Second company" onChange={(t) => setPair(a.row.ticker, t)} />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <LensSwitch />
            <p className="text-xs text-faint">Each company falls back to its strictest available lens when the selected one has no reviewed data.</p>
          </div>

          <HeadToHead a={a} b={b} />
          <Verdict a={a} b={b} />
          <Table a={a} b={b} />
        </>
      )}
    </div>
  );
}

/** Both multiples on one shared dollar scale, so the gap between them is a distance you can see. */
function HeadToHead({ a, b }: { a: Side; b: Side }) {
  const { lens } = useLens();
  const DOMAIN = 2;
  const pos = (m: number | null) => (m === null ? null : (Math.min(Math.max(m, 0), DOMAIN) / DOMAIN) * 100);
  const sides = [
    { s: a, color: A_COLOR, up: true },
    { s: b, color: B_COLOR, up: false },
  ];
  return (
    <section className="card mt-6 p-6 sm:p-8" aria-label="Head to head">
      <div className="grid gap-6 sm:grid-cols-2">
        {sides.map(({ s, color }) => (
          <div key={s.row.entityId}>
            <p className="flex items-center gap-2 text-sm text-muted">
              <span className="size-2 rounded-full" style={{ background: color }} />
              {s.row.name}
            </p>
            <p className={cn("num mt-2 text-[3.2rem] leading-none sm:text-[4rem]", s.empty || (s.multiple ?? 2) >= 1 ? "text-premium" : "text-discount")}>{s.empty ? "$0.00" : perDollar(s.multiple)}</p>
            <p className="mt-2 text-xs text-faint">
              {s.empty ? "Nothing left for shareholders after debt" : `per $1.00 of backing · ${LENS_COPY[pickLens(lens, s.row, s.token).lens].short.toLowerCase()} lens`}
            </p>
          </div>
        ))}
      </div>

      <div className="relative mt-12 h-2.5 rounded-full bg-fg/[0.07]">
        <div className="absolute left-1/2 top-1/2 h-7 w-px -translate-x-1/2 -translate-y-1/2 bg-fg/50" />
        {sides.map(({ s, color, up }) => {
          const p = pos(s.multiple);
          if (p === null) return null;
          return (
            <motion.div key={s.row.entityId} className="absolute top-1/2" initial={{ left: "0%" }} animate={{ left: `${p}%` }} transition={{ type: "spring", stiffness: 90, damping: 18 }}>
              <span className="absolute left-0 top-0 block size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg" style={{ background: color }} />
              <span className={cn("num absolute left-0 -translate-x-1/2 whitespace-nowrap text-[11px] text-fg", up ? "-top-8" : "top-4")}>{s.row.ticker}</span>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-8 flex justify-between text-[10px] text-faint">
        <span className="num">$0</span>
        <span className="num">$1.00 · price equals backing</span>
        <span className="num">$2.00+</span>
      </div>
    </section>
  );
}

/** One plain sentence per finding. Facts only: which is cheaper, which is easier to leave. */
function Verdict({ a, b }: { a: Side; b: Side }) {
  const lines: string[] = [];
  const name = (s: Side) => s.row.name;

  if (a.empty && b.empty) lines.push(`Both ${name(a)} and ${name(b)} have nothing left for common shareholders once debt is counted on this lens.`);
  else if (a.empty || b.empty) {
    const [gone, other] = a.empty ? [a, b] : [b, a];
    lines.push(`${name(gone)} has nothing left for common shareholders after debt. ${name(other)} costs ${perDollar(other.multiple)} per $1.00 of backing.`);
  } else if (a.multiple !== null && b.multiple !== null) {
    const [cheap, dear] = a.multiple <= b.multiple ? [a, b] : [b, a];
    const gap = dear.multiple! / cheap.multiple! - 1;
    lines.push(
      gap < 0.02
        ? `${name(a)} and ${name(b)} cost about the same: ${perDollar(a.multiple)} and ${perDollar(b.multiple)} per $1.00 of backing.`
        : `${name(cheap)} is the cheaper backing: ${perDollar(cheap.multiple)} per $1.00 against ${perDollar(dear.multiple)} for ${name(dear)}.`,
    );
  }

  const la = a.token?.liquidityUsd ?? 0;
  const lb = b.token?.liquidityUsd ?? 0;
  if (!a.token && !b.token) lines.push("Neither has a live token market on Solana right now.");
  else if (!a.token || !b.token) lines.push(`Only ${name(a.token ? a : b)} has a live token market on Solana right now.`);
  else if (la > 0 && lb > 0) {
    const [deep, thin] = la >= lb ? [a, b] : [b, a];
    lines.push(`${deep.token!.symbol} is easier to leave: ${usdCompact(deep.token!.liquidityUsd)} of on-chain liquidity against ${usdCompact(thin.token!.liquidityUsd)} for ${thin.token!.symbol}.`);
  }

  if ((a.row.kind !== "treasury") !== (b.row.kind !== "treasury")) {
    const op = a.row.kind !== "treasury" ? a : b;
    lines.push(`${name(op)} is mostly an operating business, so its figure measures how much treasury you get, not a discount or premium.`);
  }
  if (!a.row.capital || !b.row.capital) {
    const missing = [a, b].filter((s) => !s.row.capital).map(name);
    lines.push(`Debt and dilution have not been reviewed for ${missing.join(" or ")}, so ${missing.length > 1 ? "their figures are" : "its figure is"} an upper bound on what backs each share.`);
  }

  return (
    <section className="mt-5 rounded-2xl border border-line bg-sunken/60 p-5 sm:p-6" aria-label="What the comparison shows">
      <p className="eyebrow">What this shows</p>
      <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-muted">
        {lines.map((l) => (
          <li key={l} className="flex gap-2.5">
            <span className="mt-[0.6em] size-1 shrink-0 rounded-full bg-fg/40" />
            {l}
          </li>
        ))}
      </ul>
    </section>
  );
}

type Better = "low" | "high" | null;

function Table({ a, b }: { a: Side; b: Side }) {
  const tokensFor = (s: Side) => (s.token?.price ? Number((EXIT_USD / s.token.price).toPrecision(6)) : 0);
  const qa = useQuote(a.token ? { mint: a.token.mint, side: "sell", amount: tokensFor(a), decimals: a.token.decimals } : null);
  const qb = useQuote(b.token ? { mint: b.token.mint, side: "sell", amount: tokensFor(b), decimals: b.token.decimals } : null);
  const slip = (s: Side, q: typeof qa) => (q.data?.ok && s.token?.price ? q.data.price / s.token.price - 1 : null);
  const sa = slip(a, qa);
  const sb = slip(b, qb);
  const lead = (s: Side) => s.row.reserves[0];

  const rows: { label: string; hint?: React.ReactNode; va: number | null; vb: number | null; fmt: (v: number, s: Side) => string; better: Better; note?: (s: Side) => string | null; loading?: [boolean, boolean] }[] = [
    { label: "You pay per $1.00", hint: GLOSSARY.youPay, va: a.multiple, vb: b.multiple, fmt: (v) => perDollar(v), better: "low", note: (s) => (s.empty ? "Nothing left after debt" : null) },
    { label: "Backing per share", hint: GLOSSARY.backing, va: a.view && !a.empty ? a.view.backingPerShare : null, vb: b.view && !b.empty ? b.view.backingPerShare : null, fmt: (v) => usd(v, { precise: true }), better: null },
    { label: "Token price", va: a.token?.price ?? a.row.share.price, vb: b.token?.price ?? b.row.share.price, fmt: (v) => usd(v, { precise: true }), better: null, note: (s) => (s.token ? s.token.symbol : "Listed share, no token market") },
    { label: "Crypto held", hint: GLOSSARY.cryptoHeld, va: a.row.cryptoValueUsd, vb: b.row.cryptoValueUsd, fmt: (v) => usdCompact(v), better: null, note: (s) => `${amount(lead(s).amount)} ${lead(s).symbol}` },
    { label: "Crypto per share", va: lead(a).perShare, vb: lead(b).perShare, fmt: (v, s) => `${amount(v, v < 0.01 ? 6 : 4)} ${lead(s).symbol}`, better: null },
    { label: "Debt and preferred, as a share of crypto", va: a.liabilities, vb: b.liabilities, fmt: (v) => `${(v * 100).toFixed(0)}%`, better: "low", note: (s) => (s.row.capital ? null : "Not reviewed") },
    { label: "Shares still to come", va: a.dilution, vb: b.dilution, fmt: (v) => `+${(v * 100).toFixed(0)}%`, better: "low", note: (s) => (s.dilution === null ? (s.row.capital ? "Not disclosed" : "Not reviewed") : null) },
    { label: "On-chain liquidity", hint: GLOSSARY.liquidity, va: a.token?.liquidityUsd ?? null, vb: b.token?.liquidityUsd ?? null, fmt: (v) => usdCompact(v), better: "high" },
    { label: `Cost to sell ${usdCompact(EXIT_USD)}`, hint: <>A live routed quote from Jupiter for selling {usdCompact(EXIT_USD)} of each token into USDC, measured against its mid price.</>, va: sa, vb: sb, fmt: (v) => pct(v), better: "high", loading: [qa.isFetching && !qa.data, qb.isFetching && !qb.data], note: (s) => (s.token ? null : "No market") },
    { label: "Token against listed share", hint: GLOSSARY.vsShare, va: a.token?.vsShare ?? null, vb: b.token?.vsShare ?? null, fmt: (v) => pct(v), better: null },
  ];

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-line" aria-label="Side by side">
      <div className="grid grid-cols-[1.1fr_1fr_1fr] items-end gap-3 border-b border-line bg-sunken/60 px-4 py-3 sm:px-6">
        <span className="eyebrow">Measure</span>
        {[
          [a, A_COLOR],
          [b, B_COLOR],
        ].map(([s, color]) => {
          const side = s as Side;
          return (
            <Link key={side.row.entityId} href={`/c/${side.row.ticker.toLowerCase()}`} className="group flex items-center justify-end gap-2 text-right text-sm font-medium text-fg">
              <span className="size-2 shrink-0 rounded-full" style={{ background: color as string }} />
              <span className="truncate">{side.row.ticker}</span>
              <ArrowUpRight className="size-3.5 shrink-0 text-faint transition-colors group-hover:text-fg" />
            </Link>
          );
        })}
      </div>
      {rows.map((r) => {
        const win: "a" | "b" | null = r.better && r.va !== null && r.vb !== null && r.va !== r.vb ? ((r.better === "low" ? r.va < r.vb : r.va > r.vb) ? "a" : "b") : null;
        return (
          <div key={r.label} className="grid grid-cols-[1.1fr_1fr_1fr] items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0 sm:px-6">
            <p className="flex items-center gap-1.5 text-sm text-muted">
              {r.label}
              {r.hint && <Hint>{r.hint}</Hint>}
            </p>
            {(
              [
                ["a", a, r.va, r.loading?.[0]],
                ["b", b, r.vb, r.loading?.[1]],
              ] as const
            ).map(([key, s, v, loading]) => {
              const note = r.note?.(s);
              return (
                <div key={key} className="text-right">
                  {loading ? (
                    <span className="skeleton ml-auto block h-4 w-16" />
                  ) : (
                    <p className={cn("num text-[15px]", v === null ? "text-faint" : win === key ? "text-fg" : win ? "text-muted" : "text-fg")}>
                      {win === key && <span className="mr-2 inline-block size-1.5 -translate-y-0.5 rounded-full bg-discount" title={r.better === "low" ? "Lower" : "Higher"} />}
                      {v === null ? "—" : r.fmt(v, s)}
                    </p>
                  )}
                  {note && <p className="mt-0.5 truncate text-[11px] text-faint">{note}</p>}
                </div>
              );
            })}
          </div>
        );
      })}
      <p className="border-t border-line bg-sunken/60 px-4 py-3 text-xs leading-relaxed text-faint sm:px-6">
        A green dot marks the lower cost or the deeper market on that measure. It is not a recommendation. Data by CoinGecko API; quotes by Jupiter.
      </p>
    </section>
  );
}
