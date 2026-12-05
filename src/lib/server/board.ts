import "server-only";

import universeJson from "@/data/universe.json";
import snapshotJson from "@/data/snapshot.json";
import { CAPITAL } from "@/data/capital";
import { classify, computeAllLenses, strictestLens, type CapitalStructure, type Lens } from "@/lib/lookthrough";
import { marketClock } from "@/lib/clock";
import type {
  Board,
  CapitalView,
  CompanyDetail,
  CompanyRow,
  HistoryPoint,
  IssuerId,
  LensSet,
  PoolView,
  ReserveView,
  SharePrice,
  TokenView,
  TransactionView,
} from "@/lib/types";
import { cached, has, seed } from "./cache";
import * as cgk from "./coingecko";
import * as jup from "./jupiter";

/* ---------- static inputs ---------- */

interface UniverseToken {
  coinId: string;
  symbol: string;
  name: string;
  issuer: IssuerId;
  mint: string;
}
interface UniverseCompany {
  entityId: string;
  ticker: string;
  name: string;
  country: string;
  reserves: string[];
  treasuryUsd: number;
  tokens: UniverseToken[];
}
interface SnapshotEntity {
  capturedAt: string;
  name: string;
  symbol: string;
  website: string | null;
  twitter: string | null;
  mNav: number | null;
  treasuryPerShareUsd: number | null;
  holdings: {
    coinId: string;
    amount: number;
    amountPerShare: number | null;
    shareOfSupplyPct: number | null;
  }[];
  transactions: TransactionView[];
}

const UNIVERSE = (universeJson as { companies: UniverseCompany[] }).companies;
const SNAPSHOT = (snapshotJson as { entities: Record<string, SnapshotEntity> }).entities;

const COIN_SYMBOL: Record<string, string> = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL" };
const RESERVE_IDS = Object.keys(COIN_SYMBOL);

const MIN = 60_000;
const TTL = {
  spot: 30_000,
  tokenMarkets: 60_000,
  jupPrices: 30_000,
  // Holdings move a few times a month. Without a key, re-checking them costs most of the rate limit.
  entity: (cgk.coingeckoMode === "keyless" ? 24 : 6) * 60 * MIN,
  pools: 2 * MIN,
  history: 30 * MIN,
};

// The committed snapshot makes the first request instant and keeps the app
// working if CoinGecko is unreachable. It is seeded as already-stale so a live
// refresh replaces it as soon as one succeeds.
for (const [id, e] of Object.entries(SNAPSHOT)) {
  seed(`entity:${id}`, e, new Date(e.capturedAt).getTime());
}

/* ---------- entity (slow data) ---------- */

async function loadEntity(id: string, urgent = false): Promise<SnapshotEntity> {
  const priority = urgent ? "urgent" : "background";
  const detail = await cgk.entity(id, priority);
  const prev = SNAPSHOT[id];
  // Purchase history only changes when holdings do; skip the second call otherwise.
  const unchanged =
    !!prev &&
    prev.holdings.length === detail.holdings.length &&
    detail.holdings.every((h) => prev.holdings.find((p) => p.coinId === h.coin_id)?.amount === h.amount);
  const history = unchanged ? null : await cgk.entityTransactions(id, priority).catch(() => null);
  return {
    capturedAt: new Date().toISOString(),
    name: detail.name,
    symbol: detail.symbol,
    website: detail.website_url ?? null,
    twitter: detail.twitter_screen_name ?? null,
    mNav: detail.m_nav,
    treasuryPerShareUsd: detail.total_asset_value_per_share_usd,
    holdings: detail.holdings.map((h) => ({
      coinId: h.coin_id,
      amount: h.amount,
      amountPerShare: h.amount_per_share,
      shareOfSupplyPct: h.percentage_of_total_supply,
    })),
    transactions:
      history?.transactions.map((t) => ({
        date: t.date,
        coinId: t.coin_id,
        type: t.type,
        change: t.holding_net_change,
        balance: t.holding_balance,
        valueUsd: t.transaction_value_usd || null,
        sourceUrl: t.source_url,
      })) ?? prev?.transactions ?? [],
  };
}

/**
 * Holdings for one company. Never blocks the board: a company we have no data
 * for yet is fetched in the background and simply appears on a later refresh.
 */
async function getEntity(id: string, wait = false): Promise<{ entity: SnapshotEntity | null; fetchedAt: number }> {
  const key = `entity:${id}`;
  try {
    if (!has(key) && !wait) {
      cached(key, TTL.entity, () => loadEntity(id)).catch(() => {});
      return { entity: null, fetchedAt: 0 };
    }
    const hit = await cached(key, TTL.entity, () => loadEntity(id, wait));
    return { entity: hit.value, fetchedAt: hit.fetchedAt };
  } catch {
    return { entity: null, fetchedAt: 0 };
  }
}

/* ---------- capital structure ---------- */

function buildCapital(entityId: string, impliedCommon: number | null): { capital: CapitalStructure | null; view: CapitalView | null } {
  const rec = CAPITAL[entityId];
  const common = rec?.commonShares ?? impliedCommon ?? null;
  if (!common || common <= 0) return { capital: null, view: null };

  const capital: CapitalStructure = {
    commonShares: common,
    dilutedShares: rec?.dilutedShares,
    debtUsd: rec?.debtUsd,
    preferredUsd: rec?.preferredUsd,
    cashUsd: rec?.cashUsd,
    otherAssetsUsd: rec?.otherAssetsUsd,
  };
  if (!rec) return { capital, view: null };

  return {
    capital,
    view: {
      asOf: rec.asOf,
      confidence: rec.confidence,
      sourceLabel: rec.sourceLabel,
      sourceUrl: rec.sourceUrl,
      notes: rec.notes,
      commonShares: common,
      dilutedShares: rec.dilutedShares ?? null,
      debtUsd: rec.debtUsd ?? null,
      preferredUsd: rec.preferredUsd ?? null,
      cashUsd: rec.cashUsd ?? null,
      otherAssetsUsd: rec.otherAssetsUsd ?? null,
      sharesSource: rec.commonShares ? "disclosure" : "coingecko",
    },
  };
}

function lensesAt(price: number | null, cryptoValueUsd: number, capital: CapitalStructure | null): LensSet | null {
  if (!price || price <= 0 || !capital) return null;
  const r = computeAllLenses({ cryptoValueUsd, price, capital });
  const pick = (l: Lens) => ({
    multiple: r[l].multiple,
    premium: r[l].premium,
    backingPerShare: r[l].backingPerShare,
    shares: r[l].shares,
    complete: r[l].complete,
  });
  return { basic: pick("basic"), diluted: pick("diluted"), net: pick("net") };
}

/* ---------- spot prices ---------- */

/** Wrapped versions of each reserve asset on Solana, used only if CoinGecko cannot be reached. */
const SPOT_FALLBACK_MINTS: Record<string, string> = {
  solana: "So11111111111111111111111111111111111111112",
  bitcoin: "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij",
  ethereum: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
};

/** Resolve to null if the promise has not settled in time. The work continues and fills the cache for the next caller. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

async function loadSpot(): Promise<cgk.CgSimplePrice> {
  try {
    const fast = await within(cgk.simplePrice(RESERVE_IDS), 6000);
    if (!fast) throw new Error("CoinGecko spot price timed out");
    return fast;
  } catch (e) {
    const px = await jup.prices(Object.values(SPOT_FALLBACK_MINTS));
    const out: cgk.CgSimplePrice = {};
    for (const [coin, mint] of Object.entries(SPOT_FALLBACK_MINTS)) {
      if (px[mint]?.usdPrice) out[coin] = { usd: px[mint].usdPrice, usd_24h_change: px[mint].priceChange24h };
    }
    if (Object.keys(out).length === 0) throw e;
    return out;
  }
}

/* ---------- board ---------- */

const ALL_TOKEN_IDS = UNIVERSE.flatMap((c) => c.tokens.map((t) => t.coinId));
const ALL_MINTS = UNIVERSE.flatMap((c) => c.tokens.map((t) => t.mint));

/** A token with less than this much on-chain liquidity has no market worth quoting. */
const MIN_TRADABLE_LIQUIDITY_USD = 500;

export async function getBoard(): Promise<Board> {
  const [spotHit, marketsHit, jupHit, entities] = await Promise.all([
    cached("spot", TTL.spot, loadSpot),
    // Never hold the page for these two: if one is slow, serve without it and
    // let the in-flight request fill the cache for the next refresh.
    within(cached("token-markets", TTL.tokenMarkets, () => cgk.markets(ALL_TOKEN_IDS)).catch(() => null), 7000),
    within(cached("jup-prices", TTL.jupPrices, () => jup.prices(ALL_MINTS)).catch(() => null), 7000),
    Promise.all(UNIVERSE.map((c) => getEntity(c.entityId))),
  ]);

  const spot = spotHit.value;
  const marketById = new Map((marketsHit?.value ?? []).map((m) => [m.id, m]));
  const jupByMint = jupHit?.value ?? {};

  const rows: CompanyRow[] = [];
  let oldestHoldings = Date.now();

  UNIVERSE.forEach((co, i) => {
    const { entity, fetchedAt } = entities[i];
    if (!entity) return;
    if (fetchedAt) oldestHoldings = Math.min(oldestHoldings, fetchedAt);

    const reserves: ReserveView[] = entity.holdings
      .filter((h) => spot[h.coinId])
      .map((h) => ({
        coinId: h.coinId,
        symbol: COIN_SYMBOL[h.coinId] ?? h.coinId.toUpperCase(),
        amount: h.amount,
        valueUsd: h.amount * spot[h.coinId].usd,
        perShare: h.amountPerShare,
        spotUsd: spot[h.coinId].usd,
        spotChange24h: spot[h.coinId].usd_24h_change ?? null,
        shareOfSupplyPct: h.shareOfSupplyPct,
      }))
      .sort((a, b) => b.valueUsd - a.valueUsd);
    if (reserves.length === 0) return;

    const cryptoValueUsd = reserves.reduce((s, r) => s + r.valueUsd, 0);
    const lead = entity.holdings.find((h) => h.coinId === reserves[0].coinId);
    const impliedCommon = lead?.amountPerShare ? lead.amount / lead.amountPerShare : null;
    const { capital, view } = buildCapital(co.entityId, impliedCommon);

    // Reference price of the listed share. Jupiter carries the last trade of the
    // underlying; failing that, back it out of CoinGecko's own mNAV.
    let share: SharePrice = { price: null, source: null, updatedAt: null };
    for (const t of co.tokens) {
      const sd = jupByMint[t.mint]?.stockData;
      if (sd?.price) {
        share = { price: sd.price, source: "jupiter", updatedAt: sd.updatedAt };
        break;
      }
    }
    if (!share.price && entity.mNav && entity.treasuryPerShareUsd) {
      share = { price: entity.mNav * entity.treasuryPerShareUsd, source: "coingecko", updatedAt: entity.capturedAt };
    }

    const tokens: TokenView[] = co.tokens.map((t) => {
      const m = marketById.get(t.coinId);
      const j = jupByMint[t.mint];
      const cgPrice = m?.current_price ?? null;
      const price = cgPrice ?? j?.usdPrice ?? null;
      const liquidityUsd = j?.liquidity ?? null;
      const tradable = price !== null && (liquidityUsd ?? 0) >= MIN_TRADABLE_LIQUIDITY_USD;
      return {
        mint: t.mint,
        symbol: displaySymbol(t.symbol, t.issuer, co.ticker),
        name: t.name,
        coinId: t.coinId,
        issuer: t.issuer,
        price,
        priceSource: cgPrice !== null ? "coingecko" : j ? "jupiter" : null,
        change24h: m?.price_change_percentage_24h_in_currency ?? j?.priceChange24h ?? null,
        change7d: m?.price_change_percentage_7d_in_currency ?? null,
        volume24hUsd: m?.total_volume ?? null,
        liquidityUsd,
        supply: m?.circulating_supply ?? null,
        decimals: j?.decimals ?? null,
        sparkline: m?.sparkline_in_7d?.price?.length ? downsample(m.sparkline_in_7d.price, 56) : null,
        vsShare: price && share.price ? price / share.price - 1 : null,
        lenses: lensesAt(price, cryptoValueUsd, capital),
        tradable,
      };
    });
    tokens.sort((a, b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1));
    const primaryToken = tokens.findIndex((t) => t.tradable);

    const shareLenses = lensesAt(share.price, cryptoValueUsd, capital);
    const reference = tokens[primaryToken]?.lenses ?? shareLenses;
    const bestLens: Lens = reference
      ? strictestLens({
          basic: { lens: "basic", ...reference.basic },
          diluted: { lens: "diluted", ...reference.diluted },
          net: { lens: "net", ...reference.net },
        })
      : "basic";

    rows.push({
      entityId: co.entityId,
      ticker: co.ticker,
      name: cleanName(entity.name),
      country: co.country,
      kind: classify(reference?.basic.multiple ?? null),
      reserves,
      cryptoValueUsd,
      share,
      shareLenses,
      bestLens,
      capital: view,
      tokens,
      primaryToken,
      holdingsAsOf: entity.transactions[0] ? new Date(entity.transactions[0].date).toISOString() : null,
    });
  });

  rows.sort((a, b) => b.cryptoValueUsd - a.cryptoValueUsd);

  return {
    asOf: new Date().toISOString(),
    rows,
    spot: Object.fromEntries(RESERVE_IDS.filter((id) => spot[id]).map((id) => [id, { usd: spot[id].usd, change24h: spot[id].usd_24h_change ?? null }])),
    clock: marketClock(new Date()),
    access: { coingecko: cgk.coingeckoMode, onchain: cgk.hasOnchainAccess },
    freshness: {
      prices: new Date(spotHit.fetchedAt).toISOString(),
      tokens: new Date(marketsHit?.fetchedAt ?? jupHit?.fetchedAt ?? Date.now()).toISOString(),
      holdings: new Date(oldestHoldings).toISOString(),
    },
  };
}

/* ---------- company detail ---------- */

export async function getCompany(idOrTicker: string): Promise<CompanyDetail | null> {
  const key = idOrTicker.toLowerCase();
  const co = UNIVERSE.find((c) => c.entityId === key || c.ticker.toLowerCase() === key);
  if (!co) return null;

  const board = await getBoard();
  const row = board.rows.find((r) => r.entityId === co.entityId);
  if (!row) return null;
  const { entity } = await getEntity(co.entityId, true);

  const primary = row.tokens[row.primaryToken] ?? row.tokens[0];
  // History and pools are enrichments. Give them a few seconds; if they are not
  // ready, answer without them and let the next poll pick them up from cache.
  const [pools, history] = await Promise.all([
    cgk.hasOnchainAccess ? within(loadPools(row.tokens.filter((t) => t.tradable).slice(0, 3)).catch(() => null), 5000) : Promise.resolve(null),
    primary && row.reserves.length ? within(loadHistory(row, primary.coinId, entity?.transactions ?? []).catch(() => null), 5000) : Promise.resolve(null),
  ]);

  return {
    row,
    website: entity?.website ?? null,
    twitter: entity?.twitter ?? null,
    transactions: entity?.transactions ?? [],
    pools,
    history,
    historyNote: history
      ? "Uses today's share count throughout, so periods before recent share issuance look cheaper than they were."
      : null,
  };
}

async function loadPools(tokens: TokenView[]): Promise<PoolView[]> {
  const out: PoolView[] = [];
  for (const t of tokens) {
    const hit = await cached(`pools:${t.mint}`, TTL.pools, () => cgk.tokenPools(t.mint));
    for (const p of hit.value.data.slice(0, 8)) {
      out.push({
        address: p.attributes.address,
        name: p.attributes.name,
        dex: p.relationships.dex.data.id,
        reserveUsd: num(p.attributes.reserve_in_usd),
        volume24hUsd: num(p.attributes.volume_usd?.h24),
        priceUsd: num(p.attributes.base_token_price_usd),
        mint: t.mint,
      });
    }
  }
  return out.sort((a, b) => (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0));
}

/**
 * How the basic look-through multiple has moved: token price over the value of
 * crypto behind a share, day by day. Holdings step at each disclosed purchase.
 */
async function loadHistory(row: CompanyRow, tokenCoinId: string, txs: TransactionView[]): Promise<HistoryPoint[] | null> {
  const lead = row.reserves[0];
  const shares = row.capital?.commonShares ?? (lead.perShare ? lead.amount / lead.perShare : null);
  if (!shares) return null;
  // A second reserve asset would need its own price series; keep the chart honest by skipping those.
  if (row.reserves.length > 1 && row.reserves[1].valueUsd > 0.05 * row.cryptoValueUsd) return null;

  const days = 180;
  const [tok, spot] = await Promise.all([
    cached(`chart:${tokenCoinId}:${days}`, TTL.history, () => cgk.marketChart(tokenCoinId, days)),
    cached(`chart:${lead.coinId}:${days}`, TTL.history, () => cgk.marketChart(lead.coinId, days)),
  ]);

  const steps = txs
    .filter((t) => t.coinId === lead.coinId)
    .map((t) => ({ date: t.date, balance: t.balance }))
    .sort((a, b) => a.date - b.date);
  const holdingsAt = (t: number) => {
    let bal = steps.length ? steps[0].balance : lead.amount;
    for (const s of steps) {
      if (s.date <= t) bal = s.balance;
      else break;
    }
    return bal;
  };

  const spotByDay = new Map(spot.value.prices.map(([t, p]) => [dayKey(t), p]));
  const byDay = new Map<string, HistoryPoint>();
  for (const [t, price] of tok.value.prices) {
    const s = spotByDay.get(dayKey(t));
    if (!s || !price) continue;
    const backing = (holdingsAt(t) * s) / shares;
    byDay.set(dayKey(t), { t, tokenPrice: price, spot: s, multiple: backing > 0 ? price / backing : null });
  }
  const points = [...byDay.values()].sort((a, b) => a.t - b.t);
  return points.length >= 5 ? points : null;
}

/* ---------- helpers ---------- */

const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);
const num = (v: string | null | undefined) => (v === null || v === undefined || v === "" ? null : Number(v));

function downsample(xs: number[], n: number): number[] {
  if (xs.length <= n) return xs;
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(xs[Math.round((i * (xs.length - 1)) / (n - 1))]);
  return out;
}

function cleanName(name: string): string {
  return name.replace(/\s*\((formerly|previously)[^)]*\)/i, "").replace(/\s+(Inc\.?|Corp\.?|Ltd\.?|Holdings Ltd|PLC)$/i, "").trim();
}

/** CoinGecko upper-cases tickers; restore each issuer's own convention (MSTRx, MSTRon, MSTR). */
function displaySymbol(symbol: string, issuer: IssuerId, ticker: string): string {
  if (issuer === "xstocks") return `${ticker}x`;
  if (issuer === "ondo") return `${ticker}on`;
  return symbol;
}

export function universeIds(): { entityId: string; ticker: string }[] {
  return UNIVERSE.map((c) => ({ entityId: c.entityId, ticker: c.ticker }));
}

export function findToken(mint: string): { token: UniverseToken; company: UniverseCompany } | null {
  for (const company of UNIVERSE) {
    const token = company.tokens.find((t) => t.mint === mint);
    if (token) return { token, company };
  }
  return null;
}
