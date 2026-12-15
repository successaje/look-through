"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowLeftRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { useCompany, pickLens } from "@/lib/hooks";
import { LENS_COPY, useLens } from "@/lib/lens-context";
import { GLOSSARY } from "@/lib/glossary";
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
import { Hint } from "@/components/ui/tooltip";
import { Bridge } from "./bridge";
import { ExitCheck } from "./exit-check";
import { HistoryChart } from "./history-chart";
import { LensLadder } from "./lens-ladder";
import { TradePanel } from "./trade-panel";
import { Stake } from "./stake";
import { verdict } from "@/lib/verdict";
import { multipleTone } from "@/lib/tone";

export function CompanyView({ id, fallbackName, ticker }: { id: string; fallbackName: string; ticker: string }) {
  const { data, error, isLoading } = useCompany(id);

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-8 sm:px-6 sm:pt-10">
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

type TabId = "overview" | "backing" | "exit" | "history" | "risks" | "markets";

function Loaded({ detail }: { detail: CompanyDetail }) {
  const { row } = detail;
  const { lens: choice } = useLens();
  const [tokenIdx, setTokenIdx] = useState(Math.max(row.primaryToken, 0));
  const [tab, setTab] = useState<TabId>("overview");

  const token: TokenView | undefined = row.tokens[tokenIdx];
  const hasMarket = !!token?.tradable;
  const { lens, view, fellBack } = pickLens(choice, row, hasMarket ? token : undefined);
  const lenses = (hasMarket ? token?.lenses : null) ?? row.shareLenses;
  const price = hasMarket ? token!.price : row.share.price;
  const lead = row.reserves[0];
  const single = row.reserves.length === 1 || row.reserves[1].valueUsd < 0.05 * row.cryptoValueUsd;
  const implied = single && row.kind !== "operating" ? impliedAssetPrice(view?.multiple ?? null, lead.spotUsd) : null;
  const empty = !!view && view.backingPerShare <= 0;
  const say = verdict(row, lenses, lens, view);
  const cap = row.capital;
  const liabilities = (cap?.debtUsd ?? 0) + (cap?.preferredUsd ?? 0);
  const dilution = cap?.dilutedShares && cap.commonShares ? cap.dilutedShares / cap.commonShares - 1 : null;

  const tabs: { id: TabId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "backing", label: "Backing" },
    ...(hasMarket ? [{ id: "exit" as const, label: "Exit and trade" }] : []),
    { id: "history", label: "History" },
    { id: "risks", label: "Risks" },
    { id: "markets", label: "Markets" },
  ];

  return (
    <>
      {/* Identity */}
      <header className="mt-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <Monogram ticker={row.ticker} className="size-12 rounded-2xl text-xs" />
          <div>
            <h1 className="display text-[1.9rem] sm:text-[2.3rem]">{row.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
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
          <Link href={`/compare?a=${row.ticker.toLowerCase()}`} className="btn btn-sm btn-secondary">
            <ArrowLeftRight className="size-3.5" />
            Compare
          </Link>
          <MarketClockPill />
        </div>
      </header>

      {/* The answer: one figure, four supporting facts. Always visible above the tabs. */}
      <section className="mt-7 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-60 blur-3xl" style={{ background: "var(--lens-soft)" }} aria-hidden />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-sm text-muted">
                {row.kind === "operating" && !empty ? (
                  <>Share of the price that is {single ? lead.symbol : "crypto"}</>
                ) : (
                  <>
                    You pay, per $1.00 of {single ? lead.symbol : "crypto"}
                    <Hint>{GLOSSARY.youPay}</Hint>
                  </>
                )}
              </p>
              <LensSwitch />
            </div>
            {empty ? (
              <p className="display mt-6 text-[2.2rem] text-premium sm:text-[2.6rem]">Nothing left after debt.</p>
            ) : (
              <>
                <p className={cn("mt-4 text-[4rem] font-semibold leading-none tracking-[-0.04em] sm:text-[5.25rem]", multipleTone(view?.multiple))}>
                  {row.kind === "operating" ? <span className="num text-fg">{smallPct(view?.multiple ? 1 / view.multiple : null)}</span> : <Num value={view?.multiple} format={perDollar} />}
                </p>
                {row.kind !== "operating" && (
                  <>
                    <DollarMeter multiple={view?.multiple ?? null} size="lg" className="mt-6" />
                    <div className="mt-2 flex justify-between text-xs text-faint">
                      <span className="num">$0</span>
                      <span className="num">$1.00 · price equals backing</span>
                      <span className="num">$2.00</span>
                    </div>
                  </>
                )}
              </>
            )}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={say.headline} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-6 border-t border-line pt-5">
                <p className="label">In plain English</p>
                <p className={cn("mt-2 text-xl font-semibold leading-snug tracking-[-0.02em]", say.tone === "discount" ? "text-discount" : say.tone === "premium" ? "text-premium" : "text-fg")}>{say.headline}</p>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">
                  {say.detail}
                  {fellBack && " The lens you selected has no reviewed data here, so the strictest available one is shown."}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <Stat label={hasMarket ? "Token price" : "Listed share"} hint={hasMarket ? undefined : "No tokenized share of this company has a live market on Solana right now, so the listed share's last price is used."}>
            <Num value={price} format={(v) => usd(v, { precise: true })} flash />
            {hasMarket && token!.change24h != null && <Sub tone={token!.change24h >= 0 ? "up" : "down"}>{pct(token!.change24h / 100)} today</Sub>}
          </Stat>
          <Stat label="Backing per share" hint={GLOSSARY.backing}>
            {empty ? <span className="num">$0.00</span> : <Num value={view && view.backingPerShare > 0 ? view.backingPerShare : null} format={(v) => usd(v, { precise: true })} />}
            <Sub>{LENS_COPY[lens].short} lens</Sub>
          </Stat>
          {implied !== null && !empty ? (
            <Stat label={`${lead.symbol} price you really pay`} hint={GLOSSARY.implied}>
              <Num value={implied} format={usd} />
              <Sub>market {usd(lead.spotUsd)}</Sub>
            </Stat>
          ) : (
            <Stat label="Crypto held" hint={GLOSSARY.cryptoHeld}>
              <Num value={row.cryptoValueUsd} format={usdCompact} />
              <Sub>
                {amount(lead.amount)} {lead.symbol}
              </Sub>
            </Stat>
          )}
          <Stat label="On-chain liquidity" hint={GLOSSARY.liquidity}>
            <span className={cn("num", hasMarket && (token!.liquidityUsd ?? 0) < 25_000 && "text-caution")}>{hasMarket ? usdCompact(token!.liquidityUsd) : "None"}</span>
            <Sub>{hasMarket ? ((token!.liquidityUsd ?? 0) < 25_000 ? "thin market" : token!.symbol) : "no live market"}</Sub>
          </Stat>
        </dl>
      </section>

      {/* Token picker */}
      {row.tokens.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-faint">Tokenized as</span>
          {row.tokens.map((t, i) => (
            <button
              key={t.mint}
              type="button"
              onClick={() => setTokenIdx(i)}
              aria-pressed={i === tokenIdx}
              className={cn("inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-colors", i === tokenIdx ? "border-lens bg-lens-soft text-fg" : "border-line text-muted hover:border-line-strong hover:text-fg", !t.tradable && "opacity-60")}
            >
              <span className="num">{t.symbol}</span>
              <span className="text-xs text-faint">{ISSUER[t.issuer].short}</span>
              {!t.tradable && <span className="text-xs text-faint">no market</span>}
            </button>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Company detail" className="no-scrollbar sticky top-16 z-30 -mx-4 mt-9 flex items-center gap-1 overflow-x-auto border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        {tabs.map((t) => {
          const on = t.id === tab;
          return (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={cn("relative shrink-0 px-3 py-3.5 text-sm transition-colors", on ? "text-fg" : "text-muted hover:text-fg")}
            >
              {t.label}
              {on && <motion.span layoutId="company-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-fg" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            </button>
          );
        })}
        <p className="ml-auto hidden shrink-0 items-center gap-2 pl-4 text-sm text-muted md:flex">
          <span className="num font-medium text-fg">{token?.symbol ?? row.ticker}</span>
          {empty ? (
            <span className="text-premium">nothing left after debt</span>
          ) : row.kind === "operating" ? (
            <span>operating business</span>
          ) : (
            <>
              <span className={cn("num font-semibold", multipleTone(view?.multiple))}>{perDollar(view?.multiple)}</span>
              <span className="text-faint">per $1.00 · {LENS_COPY[lens].short.toLowerCase()}</span>
            </>
          )}
        </p>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 min-h-[420px]"
        >
          {tab === "overview" && (
            <div className="space-y-5">
            {price != null && view && (
              <Panel title="Try it with your own money" description="Type an amount to see what you would hold, what stands behind it, and what you would get back if you sold straight away.">
                <Stake row={row} token={hasMarket ? token : undefined} view={view} lens={lens} price={price} />
              </Panel>
            )}
            <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
              <Panel title="From the crypto to your share" description="What the company holds, what is paid out first, and what is left for each share.">
                <Bridge row={row} price={price} />
                <MoreLink onClick={() => setTab("backing")}>See all three lenses</MoreLink>
              </Panel>
              <div className="space-y-5">
                <Panel title="At a glance">
                  <dl className="divide-y divide-line text-sm">
                    <Fact label="Crypto held" value={`${amount(lead.amount)} ${lead.symbol}`} note={usdCompact(row.cryptoValueUsd)} />
                    <Fact label="Behind each share" value={lead.perShare ? `${amount(lead.perShare, lead.perShare < 0.01 ? 6 : 4)} ${lead.symbol}` : "—"} />
                    <Fact label="Debt and preferred ahead of you" value={cap ? (liabilities > 0 ? usdCompact(liabilities) : "None recorded") : "Not reviewed"} note={cap && liabilities > 0 ? `${((liabilities / row.cryptoValueUsd) * 100).toFixed(0)}% of crypto` : undefined} tone={liabilities > row.cryptoValueUsd ? "bad" : undefined} />
                    <Fact label="Shares still to come" value={dilution !== null ? `+${(dilution * 100).toFixed(0)}%` : cap ? "Not disclosed" : "Not reviewed"} />
                    <Fact label="Token against listed share" value={hasMarket ? pct(token!.vsShare) : "—"} note={row.share.price ? `share ${usd(row.share.price)}` : undefined} />
                  </dl>
                </Panel>
                {hasMarket && (
                  <Panel title="Before you size a position" description={`${token!.symbol} has ${usdCompact(token!.liquidityUsd)} of on-chain liquidity. See what your size would really fetch.`}>
                    <button type="button" onClick={() => setTab("exit")} className="btn btn-primary">
                      Run the exit check
                    </button>
                  </Panel>
                )}
              </div>
            </div>
            </div>
          )}

          {tab === "backing" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <Panel title="From the crypto to your share" description="Every bar is drawn to the same dollar scale.">
                <Bridge row={row} price={price} />
              </Panel>
              <Panel title="Three lenses" description="Each row is stricter than the one above. Select one to use it everywhere.">
                <LensLadder row={row} lenses={lenses} />
                {cap ? <CapitalSource row={row} /> : null}
              </Panel>
            </div>
          )}

          {tab === "exit" && hasMarket && (
            <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
              <Panel title="What you could actually sell for" description="Live routed quotes across every Solana venue, restated as what you would keep per $1.00 of backing.">
                <ExitCheck row={row} token={token!} view={view} />
              </Panel>
              <TradePanel row={row} token={token!} />
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-5">
              <Panel title="How the multiple has moved" description="Basic lens, last 180 days. The dashed line is where price equals backing.">
                {detail.history ? (
                  <>
                    <HistoryChart points={detail.history} symbol={token?.symbol ?? row.ticker} />
                    {detail.historyNote && <p className="mt-3 text-xs leading-relaxed text-faint">{detail.historyNote}</p>}
                  </>
                ) : (
                  <p className="py-10 text-center text-sm text-muted">History is still loading, or this company holds more than one reserve asset and has no single price series to chart.</p>
                )}
              </Panel>
              {detail.transactions.length > 0 && (
                <Panel title={`Every change to the ${lead.symbol} balance`} description="Disclosed purchases and sales, each linked to its announcement.">
                  <Purchases detail={detail} />
                </Panel>
              )}
            </div>
          )}

          {tab === "risks" && (
            <Panel title="Why this number might deserve to be what it is" description="The five things every figure on this page depends on, with this company's own numbers.">
              <Risks row={row} token={token} />
            </Panel>
          )}

          {tab === "markets" && (
            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <Panel title="Where this share trades on Solana">
                <Venues detail={detail} />
              </Panel>
              <Panel title="Freshness">
                <div className="space-y-1.5 text-sm leading-relaxed text-muted">
                  <p>
                    Holdings last changed <span className="num text-fg">{shortDate(row.holdingsAsOf)}</span>.
                  </p>
                  {cap && (
                    <p>
                      Capital structure as of <span className="num text-fg">{shortDate(cap.asOf)}</span>.
                    </p>
                  )}
                  <p>Prices refresh every few seconds.</p>
                  <p className="pt-2 text-xs text-faint">Data by CoinGecko API. Quotes by Jupiter.</p>
                </div>
              </Panel>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </>
  );
}

/* ---------- building blocks ---------- */

/** A share of the price as a percentage, without rounding a small one down to zero. */
function smallPct(ratio: number | null): string {
  if (ratio === null || !Number.isFinite(ratio)) return "—";
  const p = ratio * 100;
  return p < 0.1 ? "<0.1%" : `${p.toFixed(p < 10 ? 1 : 0)}%`;
}

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="card p-6 sm:p-7">
      <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-fg">{title}</h2>
      {description && <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Stat({ label, hint, children }: { label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col justify-between p-5">
      <dt className="flex items-center gap-1.5 text-[13px] text-muted">
        {label}
        {hint && <Hint>{hint}</Hint>}
      </dt>
      <dd className="mt-4 text-[1.7rem] font-semibold leading-none tracking-[-0.03em] text-fg">{children}</dd>
    </div>
  );
}

function Sub({ children, tone }: { children: React.ReactNode; tone?: "up" | "down" }) {
  return <span className={cn("num mt-2 block text-xs font-normal tracking-normal", tone === "up" ? "text-discount" : tone === "down" ? "text-premium" : "text-faint")}>{children}</span>;
}

function Fact({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: "bad" }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">
        <span className={cn("num", tone === "bad" ? "text-premium" : "text-fg")}>{value}</span>
        {note && <span className="num ml-2 text-xs text-faint">{note}</span>}
      </dd>
    </div>
  );
}

function MoreLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="group mt-6 inline-flex items-center gap-1.5 text-sm text-fg">
      <span className="border-b border-line-strong pb-0.5 transition-colors group-hover:border-fg">{children}</span>
      <ArrowUpRight className="size-3.5" />
    </button>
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
            <tr className="label border-b border-line text-left">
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
                <td className={cn("num px-3 py-3 text-right", t.vsShare == null ? "text-faint" : "text-muted")}>{pct(t.vsShare)}</td>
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
          <p className="label mb-2">Pools</p>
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
          <h1 className="display text-[2.05rem] sm:text-[2.5rem]">{name}</h1>
          <span className="skeleton mt-2 block h-4 w-40" />
        </div>
      </div>
      <div className="mt-7 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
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
