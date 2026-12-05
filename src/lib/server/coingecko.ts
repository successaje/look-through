import "server-only";

/**
 * CoinGecko API client.
 *
 * Three access modes, chosen by environment:
 *   COINGECKO_API_KEY       Pro/Analyst key. Everything, including on-chain pools.
 *   COINGECKO_DEMO_API_KEY  Free demo key. Everything we use, at lower limits.
 *   neither                 Keyless public API. Treasury and price data only;
 *                           on-chain endpoints refuse keyless calls.
 */

const PRO = process.env.COINGECKO_API_KEY?.trim();
const DEMO = process.env.COINGECKO_DEMO_API_KEY?.trim();

const BASE = PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const AUTH: Record<string, string> = PRO ? { "x-cg-pro-api-key": PRO } : DEMO ? { "x-cg-demo-api-key": DEMO } : {};

export const coingeckoMode: "pro" | "demo" | "keyless" = PRO ? "pro" : DEMO ? "demo" : "keyless";
export const hasOnchainAccess = coingeckoMode !== "keyless";

export class CoinGeckoError extends Error {
  constructor(
    public status: number,
    public path: string,
    body: string,
  ) {
    super(`CoinGecko ${status} on ${path}: ${body.slice(0, 160)}`);
  }
}

/**
 * Two-lane request scheduler.
 *
 * Prices must be fresh within seconds; treasury holdings change a few times a
 * month. If both shared one queue, a background sweep of holdings would starve
 * the price calls every page depends on. So urgent calls always go first, and
 * background calls run only in the gaps, at a gentler pace.
 */
type Priority = "urgent" | "background";

const GAP_MS: Record<Priority, number> =
  coingeckoMode === "pro"
    ? { urgent: 130, background: 260 }
    : coingeckoMode === "demo"
      ? { urgent: 2100, background: 4000 }
      : { urgent: 3500, background: 13_000 };

interface Job {
  run: () => Promise<Response>;
  resolve: (r: Response) => void;
  reject: (e: unknown) => void;
  priority: Priority;
}

const queue: Job[] = [];
let busy = false;
let last = 0;

function pump() {
  if (busy) return;
  const i = queue.findIndex((j) => j.priority === "urgent");
  const job = i >= 0 ? queue.splice(i, 1)[0] : queue.shift();
  if (!job) return;
  busy = true;
  const wait = Math.max(0, last + GAP_MS[job.priority] - Date.now());
  setTimeout(async () => {
    last = Date.now();
    try {
      job.resolve(await job.run());
    } catch (e) {
      job.reject(e);
    } finally {
      busy = false;
      pump();
    }
  }, wait);
}

function schedule(run: () => Promise<Response>, priority: Priority): Promise<Response> {
  return new Promise((resolve, reject) => {
    queue.push({ run, resolve, reject, priority });
    pump();
  });
}

export async function cg<T>(path: string, priority: Priority = "urgent", attempt = 0): Promise<T> {
  const res = await schedule(
    () =>
      fetch(BASE + path, {
        headers: { accept: "application/json", ...AUTH },
        cache: "no-store",
        signal: AbortSignal.timeout(20_000),
      }),
    priority,
  );
  // A 429 is the shared per-minute allowance running out. Urgent calls back off
  // briefly and retry; background calls just fail and are retried on a later sweep.
  if (res.status === 429 && priority === "urgent" && attempt < 2) {
    await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
    return cg<T>(path, priority, attempt + 1);
  }
  if (!res.ok) throw new CoinGeckoError(res.status, path, await res.text());
  return (await res.json()) as T;
}

/* ---------- response shapes (only the fields we read) ---------- */

export interface CgSimplePrice {
  [coinId: string]: { usd: number; usd_24h_change?: number; last_updated_at?: number };
}

export interface CgMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  circulating_supply: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  sparkline_in_7d?: { price: number[] };
  last_updated: string | null;
}

export interface CgEntity {
  name: string;
  id: string;
  type: string;
  symbol: string;
  country: string;
  website_url?: string;
  twitter_screen_name?: string;
  total_treasury_value_usd: number;
  unrealized_pnl: number | null;
  m_nav: number | null;
  total_asset_value_per_share_usd: number | null;
  holdings: {
    coin_id: string;
    amount: number;
    percentage_of_total_supply: number;
    amount_per_share: number | null;
    entity_value_usd_percentage: number;
    current_value_usd: number;
    total_entry_value_usd: number | null;
    average_entry_value_usd: number | null;
    unrealized_pnl: number | null;
  }[];
}

export interface CgTransactions {
  transactions: {
    date: number;
    source_url: string | null;
    coin_id: string;
    type: "buy" | "sell";
    holding_net_change: number;
    transaction_value_usd: number;
    holding_balance: number;
    average_entry_value_usd: number;
  }[];
}

export interface CgPool {
  id: string;
  attributes: {
    address: string;
    name: string;
    pool_created_at: string | null;
    base_token_price_usd: string | null;
    reserve_in_usd: string | null;
    volume_usd: { h24?: string; h1?: string };
    price_change_percentage: { h24?: string };
    transactions?: { h24?: { buys: number; sells: number; buyers?: number; sellers?: number } };
  };
  relationships: { dex: { data: { id: string } } };
}

/* ---------- endpoints ---------- */

export const simplePrice = (ids: string[]) =>
  cg<CgSimplePrice>(
    `/simple/price?ids=${ids.join(",")}&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true`,
  );

export const markets = (ids: string[]) =>
  cg<CgMarket[]>(
    `/coins/markets?vs_currency=usd&ids=${ids.join(",")}&per_page=250&sparkline=true&price_change_percentage=24h,7d`,
  );

export const entity = (id: string, priority: Priority = "background") => cg<CgEntity>(`/public_treasury/${id}`, priority);

export const entityTransactions = (id: string, priority: Priority = "background") =>
  cg<CgTransactions>(`/public_treasury/${id}/transaction_history?per_page=100`, priority);

export const marketChart = (coinId: string, days: number) =>
  cg<{ prices: [number, number][] }>(`/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`);

export const tokenPools = (mint: string) =>
  cg<{ data: CgPool[] }>(`/onchain/networks/solana/tokens/${mint}/pools?page=1`);

export const poolOhlcv = (pool: string, timeframe: "hour" | "day", limit: number) =>
  cg<{ data: { attributes: { ohlcv_list: [number, number, number, number, number, number][] } } }>(
    `/onchain/networks/solana/pools/${pool}/ohlcv/${timeframe}?limit=${limit}&currency=usd`,
  );
