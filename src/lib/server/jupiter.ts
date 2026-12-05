import "server-only";

/**
 * Jupiter client: executable prices and exit quotes for tokenized shares.
 *
 * CoinGecko tells us what a token is worth. Jupiter tells us what it can
 * actually be sold for, by routing a real order across every Solana venue.
 */

const KEY = process.env.JUPITER_API_KEY?.trim();
const BASE = "https://api.jup.ag";
const AUTH: Record<string, string> = KEY ? { "x-api-key": KEY } : {};

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_DECIMALS = 6;

// Keyless access allows one request every two seconds, shared across endpoints.
const MIN_GAP_MS = KEY ? 1050 : 2100;
let chain: Promise<unknown> = Promise.resolve();
let last = 0;

function schedule<T>(job: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = last + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    return job();
  });
  chain = run.catch(() => {});
  return run;
}

async function jup<T>(path: string): Promise<T> {
  return schedule(async () => {
    const res = await fetch(BASE + path, {
      headers: { accept: "application/json", ...AUTH },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`Jupiter ${res.status} on ${path.split("?")[0]}: ${(await res.text()).slice(0, 160)}`);
    return (await res.json()) as T;
  });
}

export interface JupPrice {
  usdPrice: number;
  liquidity?: number;
  decimals: number;
  priceChange24h?: number;
  /** Present for tokenized equities: the underlying share's last price and market cap. */
  stockData?: { id: string; price: number; mcap?: number; updatedAt: string };
}

/** Prices for up to 50 mints per call. Tokens with no trade in 7 days are simply absent. */
export async function prices(mints: string[]): Promise<Record<string, JupPrice>> {
  const out: Record<string, JupPrice> = {};
  for (let i = 0; i < mints.length; i += 50) {
    const chunk = mints.slice(i, i + 50);
    Object.assign(out, await jup<Record<string, JupPrice>>(`/price/v3?ids=${chunk.join(",")}`));
  }
  return out;
}

export interface JupOrder {
  inAmount: string;
  outAmount: string;
  /** Percentage points, negative when the trade moves the price against you. */
  priceImpact?: number;
  priceImpactPct?: string;
  inUsdValue?: number;
  outUsdValue?: number;
  routePlan?: { percent: number; swapInfo: { label: string; ammKey: string } }[];
  /** Base64 transaction, present only when a taker is supplied. */
  transaction?: string | null;
  requestId?: string;
  errorMessage?: string;
  error?: string;
}

export interface QuoteParams {
  inputMint: string;
  outputMint: string;
  /** Raw integer amount of the input token. */
  amount: string;
  /** Wallet that will sign. Omit for a quote with no transaction. */
  taker?: string;
}

export function order(p: QuoteParams): Promise<JupOrder> {
  const q = new URLSearchParams({ inputMint: p.inputMint, outputMint: p.outputMint, amount: p.amount });
  if (p.taker) q.set("taker", p.taker);
  return jup<JupOrder>(`/swap/v2/order?${q}`);
}

export async function execute(signedTransaction: string, requestId: string): Promise<unknown> {
  return schedule(async () => {
    const res = await fetch(`${BASE}/swap/v2/execute`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", ...AUTH },
      body: JSON.stringify({ signedTransaction, requestId }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    return res.json();
  });
}
