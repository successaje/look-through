"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { useCompany, pickLens } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { impliedAssetPrice } from "@/lib/lookthrough";
import type { CompanyDetail, CompanyRow, TokenView } from "@/lib/types";
import { amount, pct, perDollar, shortAddress, shortDate, usd, usdCompact } from "@/lib/format";
import { cn } from "@/lib/cn";
import { DollarMeter } from "@/components/lens/dollar-meter";
import { LensSwitch } from "@/components/lens/lens-switch";
import { MarketClockPill } from "@/components/site/spot-ticker";
import { ISSUER, IssuerBadge, Monogram, Pill, ReserveChip, SourceLink } from "@/components/ui/bits";
import { DataNotice } from "@/components/ui/data-notice";
import { Num } from "@/components/ui/num";
import { Reveal } from "@/components/ui/reveal";
import { Bridge } from "./bridge";
import { ExitCheck } from "./exit-check";
import { HistoryChart } from "./history-chart";
import { LensLadder } from "./lens-ladder";
import { TradePanel } from "./trade-panel";
import { SectionNav, type SectionLink } from "./section-nav";

export function CompanyView({ id, fallbackName, ticker }: { id: string; fallbackName: string; ticker: string }) {
  const { data, error, isLoading } = useCompany(id);

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10">
      <Link href="/board" className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft className="size-3.5" /> Board
      </Link>
      {error ? (
        <DataNotice className="mt-8" title={`${fallbackName} could not load`} body={error.message} />
      ) : isLoading || !data ? (
        <CompanySkeleton name={fallbackName} ticker={ticker} />
      ) : (
        <Loaded key={data.row.entityId} detail={data} />
      )}
    </div>
  );
}

function Loaded({ detail }: { detail: CompanyDetail }) {
  const { row } = detail;
  const { lens: choice } = useLens();
  const [tokenIdx, setTokenIdx] = useState(Math.max(row.primaryToken, 0));

  const token: TokenView | undefined = row.tokens[tokenIdx];
  const hasMarket = !!token?.tradable;
  const { lens, view, fellBack } = pickLens(choice, row, hasMarket ? token : undefined);
  const lenses = (hasMarket ? token?.lenses : null) ?? row.shareLenses;
  const price = hasMarket ? token!.price : row.share.price;
  const lead = row.reserves[0];
  const single = row.reserves.length === 1 || row.reserves[1].valueUsd < 0.05 * row.cryptoValueUsd;
  const implied = single ? impliedAssetPrice(view?.multiple ?? null, lead.spotUsd) : null;
  const empty = !!view && view.backingPerShare <= 0;
  const discount = view?.multiple != null && view.multiple < 1;
  const sections: SectionLink[] = [
    { id: "bridge", label: "Bridge" },
    { id: "lenses", label: "Lenses" },
    ...(hasMarket ? [{ id: "exit", label: "Exit check" }] : []),
    ...(detail.history ? [{ id: "history", label: "Over time" }] : []),
    { id: "risks", label: "Risks" },
    ...(detail.transactions.length > 0 ? [{ id: "purchases", label: "Purchases" }] : []),
    { id: "markets", label: "Markets" },
  ];

  return (
    <>
      {/* Identity */}
      <header className="mt-6 flex flex-wrap items-start justify-between gap-5">
        <div className="flex items-center gap-4">
          <Monogram ticker={row.ticker} className="size-14 rounded-2xl text-xs" />
          <div>
            <h1 className="display text-[2.4rem] sm:text-[3rem]">{row.name}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span className="num">{row.ticker}</span>
              {row.reserves.slice(0, 3).map((r) => (
                <ReserveChip key={r.coinId} symbol={r.symbol} />
              ))}
              {row.kind !== "treasury" && (
                <Pill title="Most of what you pay for is the operating business, not the crypto it holds.">{row.kind === "hybrid" ? "Part business, part treasury" : "Operating business"}</Pill>
              )}
              {detail.website && (
                <a href={detail.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-fg">
                  Investor site <ArrowUpRight className="size-3" />
                </a>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={`/compare?a=${row.ticker.toLowerCase()}`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] text-muted transition-colors hover:border-line-strong hover:text-fg">
            <ArrowLeftRight className="size-3.5" />
            Compare
          </Link>
          <MarketClockPill />
        </div>
      </header>

      {/* The answer */}
      <section className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="card relative overflow-hidden p-7 sm:p-9">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-60 blur-3xl" style={{ background: "var(--lens-soft)" }} aria-hidden />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">
                You pay, per $1.00 of {single ? lead.symbol : "crypto"} · {LENS_COPY[lens].label}
              </p>
              <LensSwitch />
            </div>
            {empty ? (
              <>
                <p className="display mt-6 text-[2.6rem] text-premium sm:text-[3.4rem]">Nothing left after debt.</p>
                <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
                  On this lens, {row.name}&apos;s debt and preferred stock are larger than the crypto it holds. Common shareholders are paying for the chance that the crypto rises or the debt converts, not for crypto they already have a claim on.
                </p>
              </>
            ) : (
              <>
                <p className={cn("mt-5 text-[4.5rem] leading-none sm:text-[6.5rem]", view?.multiple == null ? "text-faint" : discount ? "text-discount" : "text-premium")}>
                  <Num value={view?.multiple} format={perDollar} />
                </p>
                <DollarMeter multiple={view?.multiple ?? null} size="lg" className="mt-7" />
                <div className="mt-2 flex justify-between text-[10px] text-faint">
                  <span className="num">$0</span>
                  <span className="num">$1.00 · price equals backing</span>
                  <span className="num">$2.00</span>
                </div>
                <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted">
                  {view?.multiple == null
                    ? "No price is available for this share right now."
                    : row.kind !== "treasury"
                      ? `Crypto explains only ${((1 / view.multiple) * 100).toFixed(view.multiple > 20 ? 1 : 0)}% of this price. The rest is the business. Read this as how much treasury you get, not as a premium.`
                      : discount
                        ? `Each ${hasMarket ? token!.symbol : "share"} costs ${usd(price, { precise: true })} and has ${usd(view.backingPerShare, { precise: true })} of backing behind it on this lens: a ${pct(view.premium).replace("−", "")} discount.`
                        : `Each ${hasMarket ? token!.symbol : "share"} costs ${usd(price, { precise: true })} against ${usd(view.backingPerShare, { precise: true })} of backing on this lens: a ${pct(view.premium).replace("+", "")} premium.`}
                  {fellBack && " The lens you selected has no reviewed data for this company, so the strictest available one is shown."}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <div className="card p-6">
            <p className="eyebrow">{hasMarket ? "Token price on Solana" : "Listed share, last price"}</p>
            <p className="mt-3 text-[2.2rem] leading-none text-fg">
              <Num value={price} format={(v) => usd(v, { precise: true })} flash />
            </p>
            {hasMarket && token!.change24h != null && <p className={cn("num mt-2 text-sm", token!.change24h >= 0 ? "text-discount" : "text-premium")}>{pct(token!.change24h / 100)} today</p>}
            {hasMarket && token!.vsShare != null && row.share.price && (
              <p className="mt-3 text-xs leading-relaxed text-faint">
                <span className={cn("num", token!.vsShare < 0 ? "text-discount" : "text-premium")}>{pct(token!.vsShare)}</span> against the listed share&apos;s last price of <span className="num">{usd(row.share.price)}</span>
              </p>
            )}
            {!hasMarket && <p className="mt-3 text-xs leading-relaxed text-caution">No tokenized share of this company has a live market on Solana right now.</p>}
          </div>
          <div className="card p-6">
            {implied !== null && !empty ? (
              <>
                <p className="eyebrow">{lead.symbol} price you are really paying</p>
                <p className="mt-3 text-[2.2rem] leading-none text-fg">
                  <Num value={implied} format={usd} />
                </p>
                <p className="mt-3 text-xs leading-relaxed text-faint">
                  against <span className="num">{usd(lead.spotUsd)}</span> on the open market. Buying {lead.symbol} through this share is like buying it at this price.
                </p>
              </>
            ) : (
              <>
                <p className="eyebrow">Crypto held</p>
                <p className="mt-3 text-[2.2rem] leading-none text-fg">
                  <Num value={row.cryptoValueUsd} format={usdCompact} />
                </p>
                <p className="num mt-3 text-xs leading-relaxed text-faint">{row.reserves.map((r) => `${amount(r.amount)} ${r.symbol}`).join(" · ")}</p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Token picker */}
      {row.tokens.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-faint">Tokenized as</span>
          {row.tokens.map((t, i) => (
            <button
              key={t.mint}
              type="button"
              onClick={() => setTokenIdx(i)}
              aria-pressed={i === tokenIdx}
              className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] transition-colors", i === tokenIdx ? "border-lens bg-lens-soft text-fg" : "border-line text-muted hover:text-fg", !t.tradable && "opacity-60")}
            >
              <span className="num">{t.symbol}</span>
              <span className="text-xs text-faint">{ISSUER[t.issuer].short}</span>
              {!t.tradable && <span className="text-[10px] text-faint">no market</span>}
            </button>
          ))}
        </div>
      )}

      <SectionNav sections={sections} />

      <div className="mt-12 grid gap-x-12 gap-y-14 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-16">
          <Block id="bridge" eyebrow="The bridge" title="From the crypto to your share">
            <Bridge row={row} price={price} />
          </Block>

          <Block id="lenses" eyebrow="Three lenses" title="How much each assumption costs" aside="Select a row to use that lens everywhere.">
            <LensLadder row={row} lenses={lenses} />
            {row.capital ? <CapitalSource row={row} /> : null}
          </Block>

          {hasMarket && (
            <Block id="exit" eyebrow="Exit check" title="What you could actually sell for">
              <ExitCheck row={row} token={token!} view={view} />
            </Block>
          )}

          {detail.history && (
            <Block id="history" eyebrow="Over time" title="How the multiple has moved" aside="Basic lens, 180 days">
              <HistoryChart points={detail.history} symbol={token?.symbol ?? row.ticker} />
              {detail.historyNote && <p className="mt-3 text-xs leading-relaxed text-faint">{detail.historyNote}</p>}
            </Block>
          )}

          <Block id="risks" eyebrow="The risk column" title="Why this number might deserve to be what it is">
            <Risks row={row} token={token} />
          </Block>

          {detail.transactions.length > 0 && (
            <Block id="purchases" eyebrow="Disclosed purchases" title={`Every change to the ${lead.symbol} balance`}>
              <Purchases detail={detail} />
            </Block>
          )}

          <Block id="markets" eyebrow="Markets" title="Where this share trades on Solana">
            <Venues detail={detail} />
          </Block>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          {hasMarket && <TradePanel row={row} token={token!} />}
          <div className="card p-5 text-[13px] leading-relaxed text-muted">
            <p className="eyebrow mb-2.5">Freshness</p>
            <p>
              Holdings last changed <span className="num text-fg">{shortDate(row.holdingsAsOf)}</span>.
            </p>
            {row.capital && (
              <p className="mt-1.5">
                Capital structure as of <span className="num text-fg">{shortDate(row.capital.asOf)}</span>.
              </p>
            )}
            <p className="mt-1.5">Prices refresh every few seconds.</p>
            <p className="mt-3 text-xs text-faint">Data by CoinGecko API. Quotes by Jupiter.</p>
          </div>
        </aside>
      </div>
    </>
  );
}

function Block({ id, eyebrow, title, aside, children }: { id: string; eyebrow: string; title: string; aside?: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section id={id} className="scroll-mt-32">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="display mt-2 text-[1.9rem] sm:text-[2.2rem]">{title}</h2>
          </div>
          {aside && <p className="text-xs text-faint">{aside}</p>}
        </div>
        {children}
      </section>
    </Reveal>
  );
}

function CapitalSource({ row }: { row: CompanyRow }) {
  const c = row.capital!;
  const tone = c.confidence === "filing" ? "discount" : c.confidence === "company" ? "lens" : "caution";
  const label = c.confidence === "filing" ? "From a regulatory filing" : c.confidence === "company" ? "From the company" : "Secondary source, unverified";
  return (
    <div className="mt-5 rounded-xl border border-line p-4 text-[13px] leading-relaxed text-muted">
      <p className="flex flex-wrap items-center gap-2">
        <Pill tone={tone}>{label}</Pill>
        <span>
          <SourceLink href={c.sourceUrl}>{c.sourceLabel}</SourceLink>, as of {shortDate(c.asOf)}
        </span>
      </p>
      <ul className="mt-3 space-y-1.5">
        {c.notes.map((n) => (
          <li key={n} className="flex gap-2">
            <span className="mt-2 size-1 shrink-0 rounded-full bg-fg/40" />
            {n}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Risks({ row, token }: { row: CompanyRow; token: TokenView | undefined }) {
  const c = row.capital;
  const liabilities = (c?.debtUsd ?? 0) + (c?.preferredUsd ?? 0);
  const dilution = c?.dilutedShares && c.commonShares ? c.dilutedShares / c.commonShares - 1 : null;
  const items: { title: string; body: React.ReactNode; tone: "premium" | "caution" | "neutral" }[] = [
    {
      title: "No redemption right",
      tone: "neutral",
      body: `Holding a share of ${row.name} gives you no right to its ${row.reserves[0].symbol}. Nothing forces the price toward the backing, so a discount can persist or widen.`,
    },
    {
      title: "What ranks ahead of you",
      tone: liabilities > row.cryptoValueUsd ? "premium" : liabilities > 0 ? "caution" : "neutral",
      body: c ? (
        liabilities > 0 ? (
          <>
            <span className="num text-fg">{usdCompact(liabilities)}</span> of debt and preferred stock is paid before common shareholders. That is <span className="num text-fg">{((liabilities / row.cryptoValueUsd) * 100).toFixed(0)}%</span> of the crypto held.
          </>
        ) : (
          "No debt or preferred stock is recorded in the reviewed disclosure."
        )
      ) : (
        "Not yet reviewed. Check the company's latest filing for convertible notes, credit lines and preferred stock before relying on the basic figure."
      ),
    },
    {
      title: "Shares still to come",
      tone: dilution !== null && dilution > 0.15 ? "caution" : "neutral",
      body:
        dilution !== null ? (
          <>
            Warrants, options and convertibles can lift the share count by <span className="num text-fg">{(dilution * 100).toFixed(0)}%</span>, to <span className="num text-fg">{amount(c!.dilutedShares!)}</span>. At-the-market offerings can add more.
          </>
        ) : (
          "No fully diluted share count is recorded. Companies in this sector often carry near-zero-strike warrants and open at-the-market programmes."
        ),
    },
    {
      title: "Thin token market",
      tone: !token?.tradable ? "premium" : (token.liquidityUsd ?? 0) < 25_000 ? "premium" : (token.liquidityUsd ?? 0) < 250_000 ? "caution" : "neutral",
      body: token?.tradable ? (
        <>
          {token.symbol} has <span className="num text-fg">{usdCompact(token.liquidityUsd)}</span> of on-chain liquidity{token.volume24hUsd ? (
            <>
              {" "}and traded <span className="num text-fg">{usdCompact(token.volume24hUsd)}</span> in the last day
            </>
          ) : null}. Use the exit check above before sizing a position.
        </>
      ) : (
        "There is no live market for a tokenized share of this company on Solana right now."
      ),
    },
    {
      title: "Who may hold it",
      tone: "caution",
      body: token ? `${ISSUER[token.issuer].kind} Issuers restrict access by jurisdiction; most exclude US persons. Confirm your eligibility with ${ISSUER[token.issuer].label} before you trade.` : "Issuers restrict access by jurisdiction; most exclude US persons.",
    },
  ];
  const dot = { premium: "bg-premium", caution: "bg-caution", neutral: "bg-line-strong" } as const;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((it) => (
        <li key={it.title} className="grid gap-x-8 gap-y-1.5 py-4 sm:grid-cols-[220px_1fr]">
          <p className="flex items-center gap-2.5 text-sm font-medium text-fg">
            <span className={cn("size-2 rounded-full", dot[it.tone])} />
            {it.title}
          </p>
          <p className="text-[14px] leading-relaxed text-muted">{it.body}</p>
        </li>
      ))}
    </ul>
  );
}

function Purchases({ detail }: { detail: CompanyDetail }) {
  const [all, setAll] = useState(false);
  const lead = detail.row.reserves[0];
  const txs = detail.transactions.filter((t) => t.coinId === lead.coinId);
  const shown = all ? txs : txs.slice(0, 6);
  const max = Math.max(...txs.map((t) => t.balance), 1);
  return (
    <div>
      <ol className="divide-y divide-line border-y border-line">
        {shown.map((t) => (
          <li key={`${t.date}-${t.balance}`} className="grid grid-cols-[92px_1fr_auto] items-center gap-4 py-3 text-sm">
            <span className="num text-xs text-faint">{shortDate(t.date)}</span>
            <span className="relative h-1.5 overflow-hidden rounded-full bg-fg/[0.06]">
              <span className="absolute inset-y-0 left-0 rounded-full bg-fg/40" style={{ width: `${(t.balance / max) * 100}%` }} />
            </span>
            <span className="flex items-center gap-4">
              <span className={cn("num", t.type === "buy" ? "text-discount" : "text-premium")}>
                {t.type === "buy" ? "+" : "−"}
                {amount(Math.abs(t.change))}
              </span>
              <span className="num hidden w-28 text-right text-muted sm:block">{amount(t.balance)}</span>
              {t.sourceUrl ? (
                <a href={t.sourceUrl} target="_blank" rel="noreferrer" aria-label="Source announcement" className="text-faint hover:text-fg">
                  <ArrowUpRight className="size-3.5" />
                </a>
              ) : (
                <span className="size-3.5" />
              )}
            </span>
          </li>
        ))}
      </ol>
      {txs.length > 6 && (
        <button type="button" onClick={() => setAll((a) => !a)} className="mt-3 text-sm text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
          {all ? "Show fewer" : `Show all ${txs.length}`}
        </button>
      )}
      <p className="mt-3 text-xs text-faint">Purchase history from CoinGecko API&apos;s public treasury data. Each row links to the announcement it came from.</p>
    </div>
  );
}

function Venues({ detail }: { detail: CompanyDetail }) {
  const { row, pools } = detail;
  return (
    <div className="space-y-5">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="eyebrow border-b border-line text-left">
              <th className="py-2.5 pr-3 font-normal">Token</th>
              <th className="px-3 py-2.5 text-right font-normal">Price</th>
              <th className="px-3 py-2.5 text-right font-normal">vs listed share</th>
              <th className="px-3 py-2.5 text-right font-normal">Liquidity</th>
              <th className="py-2.5 pl-3 text-right font-normal">Mint</th>
            </tr>
          </thead>
          <tbody>
            {row.tokens.map((t) => (
              <tr key={t.mint} className={cn("border-b border-line", !t.tradable && "opacity-60")}>
                <td className="py-3 pr-3">
                  <span className="flex items-center gap-2">
                    <span className="num text-fg">{t.symbol}</span>
                    <IssuerBadge issuer={t.issuer} />
                  </span>
                </td>
                <td className="num px-3 py-3 text-right text-fg">{usd(t.price, { precise: true })}</td>
                <td className={cn("num px-3 py-3 text-right", t.vsShare == null ? "text-faint" : t.vsShare < 0 ? "text-discount" : "text-premium")}>{pct(t.vsShare)}</td>
                <td className="num px-3 py-3 text-right text-fg">{t.tradable ? usdCompact(t.liquidityUsd) : "None"}</td>
                <td className="py-3 pl-3 text-right">
                  <CopyMint mint={t.mint} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pools && pools.length > 0 && (
        <div>
          <p className="eyebrow mb-2">Pools</p>
          <ul className="divide-y divide-line border-y border-line text-sm">
            {pools.slice(0, 8).map((p) => (
              <li key={p.address} className="flex items-center justify-between gap-4 py-2.5">
                <span className="min-w-0">
                  <span className="text-fg">{p.name}</span>
                  <span className="ml-2 text-xs capitalize text-faint">{p.dex.replace(/-/g, " ")}</span>
                </span>
                <span className="num flex gap-5 text-muted">
                  <span title="Liquidity">{usdCompact(p.reserveUsd)}</span>
                  <span title="24h volume" className="hidden sm:inline">
                    {usdCompact(p.volume24hUsd)} vol
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-faint">On-chain data provided by GeckoTerminal.</p>
        </div>
      )}
    </div>
  );
}

function CopyMint({ mint }: { mint: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(mint).catch(() => {});
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className="num inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg"
      aria-label={`Copy mint address ${mint}`}
    >
      {shortAddress(mint)}
      {done ? <Check className="size-3 text-discount" /> : <Copy className="size-3" />}
    </button>
  );
}

function CompanySkeleton({ name, ticker }: { name: string; ticker: string }) {
  return (
    <div aria-busy="true">
      <div className="mt-6 flex items-center gap-4">
        <Monogram ticker={ticker} className="size-14 rounded-2xl text-xs" />
        <div>
          <h1 className="display text-[2.4rem] sm:text-[3rem]">{name}</h1>
          <span className="skeleton mt-2 block h-4 w-40" />
        </div>
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="card h-[340px] p-9">
          <span className="skeleton block h-3 w-48" />
          <span className="skeleton mt-8 block h-20 w-64" />
          <span className="skeleton mt-8 block h-3.5 w-full rounded-full" />
        </div>
        <div className="grid gap-5">
          <div className="card h-[160px] p-6">
            <span className="skeleton block h-3 w-32" />
            <span className="skeleton mt-5 block h-9 w-36" />
          </div>
          <div className="card h-[160px] p-6">
            <span className="skeleton block h-3 w-32" />
            <span className="skeleton mt-5 block h-9 w-36" />
          </div>
        </div>
      </div>
    </div>
  );
}
