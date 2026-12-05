import type { CompanyKind, Lens } from "./lookthrough";
import type { Confidence } from "@/data/capital";

export type IssuerId = "xstocks" | "ondo" | "backpack" | "securitize" | "superstate" | "dinari";

export interface LensView {
  multiple: number | null;
  premium: number | null;
  backingPerShare: number;
  shares: number;
  complete: boolean;
}

export type LensSet = Record<Lens, LensView>;

export interface ReserveView {
  coinId: string;
  symbol: string;
  amount: number;
  valueUsd: number;
  /** Units of the coin behind one common share. */
  perShare: number | null;
  spotUsd: number;
  spotChange24h: number | null;
  shareOfSupplyPct: number | null;
}

export interface TokenView {
  mint: string;
  symbol: string;
  name: string;
  coinId: string;
  issuer: IssuerId;
  price: number | null;
  priceSource: "coingecko" | "jupiter" | null;
  change24h: number | null;
  change7d: number | null;
  volume24hUsd: number | null;
  /** On-chain liquidity across pools, in USD. */
  liquidityUsd: number | null;
  /** Tokens in circulation on all chains, per CoinGecko. */
  supply: number | null;
  decimals: number | null;
  sparkline: number[] | null;
  /** Token price relative to the last share price: -0.04 means 4% below. */
  vsShare: number | null;
  lenses: LensSet | null;
  /** False when nothing has traded recently and no price can be trusted. */
  tradable: boolean;
}

export interface CapitalView {
  asOf: string;
  confidence: Confidence;
  sourceLabel: string;
  sourceUrl: string;
  notes: string[];
  commonShares: number;
  dilutedShares: number | null;
  debtUsd: number | null;
  preferredUsd: number | null;
  cashUsd: number | null;
  otherAssetsUsd: number | null;
  /** Where the common share count came from. */
  sharesSource: "disclosure" | "coingecko";
}

export interface SharePrice {
  price: number | null;
  /** jupiter: last price of the listed share; coingecko: implied by CoinGecko's mNAV. */
  source: "jupiter" | "coingecko" | null;
  updatedAt: string | null;
}

export interface CompanyRow {
  entityId: string;
  ticker: string;
  name: string;
  country: string;
  kind: CompanyKind;
  reserves: ReserveView[];
  cryptoValueUsd: number;
  share: SharePrice;
  /** Lenses at the listed share's last price. */
  shareLenses: LensSet | null;
  /** Strictest lens with real inputs. */
  bestLens: Lens;
  capital: CapitalView | null;
  tokens: TokenView[];
  /** Index into tokens of the most liquid one, or -1. */
  primaryToken: number;
  holdingsAsOf: string | null;
}

export interface MarketClock {
  open: boolean;
  /** e.g. "US market closed · opens Mon 9:30 ET" */
  label: string;
}

export interface Board {
  asOf: string;
  rows: CompanyRow[];
  spot: Record<string, { usd: number; change24h: number | null }>;
  clock: MarketClock;
  access: { coingecko: "pro" | "demo" | "keyless"; onchain: boolean };
  /** Per-source freshness, in ISO time. */
  freshness: { prices: string; tokens: string; holdings: string };
}

export interface TransactionView {
  date: number;
  coinId: string;
  type: "buy" | "sell";
  change: number;
  balance: number;
  valueUsd: number | null;
  sourceUrl: string | null;
}

export interface PoolView {
  address: string;
  name: string;
  dex: string;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  priceUsd: number | null;
  mint: string;
}

export interface HistoryPoint {
  t: number;
  /** Look-through multiple on the basic lens at that time. */
  multiple: number | null;
  tokenPrice: number | null;
  spot: number | null;
}

export interface CompanyDetail {
  row: CompanyRow;
  website: string | null;
  twitter: string | null;
  transactions: TransactionView[];
  pools: PoolView[] | null;
  history: HistoryPoint[] | null;
  historyNote: string | null;
}

export interface QuoteView {
  mint: string;
  side: "sell" | "buy";
  /** Tokens in (sell) or out (buy). */
  tokens: number;
  usd: number;
  /** USD per token realised. */
  price: number;
  /** Percentage points; negative is against the trader. */
  impactPct: number | null;
  route: { label: string; percent: number }[];
  ok: boolean;
  error?: string;
}
