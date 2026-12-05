#!/usr/bin/env node
/**
 * Builds src/data/universe.json: every public company in CoinGecko's treasury
 * data whose shares also trade as a token on Solana.
 *
 * It joins three CoinGecko datasets that share no key:
 *   1. /companies/public_treasury/{coin}   who holds what
 *   2. /entities/list                      entity ids for the detail endpoints
 *   3. /coins/list?include_platform=true   tokenized shares and their Solana mints
 *
 * Matching is by exchange ticker only (MSTR -> MSTRx, MSTRon, MSTR), never by
 * company name. Name matching pairs "American Bitcoin" with "American Express".
 *
 * Usage: node scripts/build-universe.mjs
 * Reads COINGECKO_API_KEY (Pro) or COINGECKO_DEMO_API_KEY if present.
 */
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, "../src/data/universe.json");

const PRO = process.env.COINGECKO_API_KEY;
const DEMO = process.env.COINGECKO_DEMO_API_KEY;
const BASE = PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const HEADERS = PRO ? { "x-cg-pro-api-key": PRO } : DEMO ? { "x-cg-demo-api-key": DEMO } : {};
const GAP_MS = PRO ? 250 : 6500;

/** Reserve assets we track. The first three cover almost every tokenized treasury share. */
const RESERVE_COINS = ["bitcoin", "ethereum", "solana"];

/** Issuers of tokenized shares on Solana, identified by how CoinGecko names and tickers them. */
const ISSUERS = [
  { id: "xstocks", label: "xStocks", test: (c) => /xstocks?$/i.test(c.name), ticker: (s) => s.replace(/x$/, "") },
  { id: "ondo", label: "Ondo", test: (c) => /ondo tokenized/i.test(c.name), ticker: (s) => s.replace(/on$/, "") },
  { id: "backpack", label: "Backpack Securities", test: (c) => /backpack securities/i.test(c.name), ticker: (s) => s },
  { id: "securitize", label: "Securitize", test: (c) => /securitize/i.test(c.name), ticker: (s) => s },
  { id: "superstate", label: "Superstate", test: (c) => /superstate/i.test(c.name), ticker: (s) => s },
  { id: "dinari", label: "Dinari", test: (c) => /dinari/i.test(c.name), ticker: (s) => s.replace(/\.d$/, "") },
];

/** Preferred shares and leveraged products are not claims on the common equity; keep them out. */
const NOT_COMMON = /preferred|stretch|strike|strife|stride|series [a-z]\b|variable|2x|3x|leverag|inverse|short|yield|income|option/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, attempt = 0) {
  const res = await fetch(BASE + path, { headers: HEADERS });
  if (res.status === 429 && attempt < 6) {
    const wait = 20000 * (attempt + 1);
    console.error(`  rate limited, waiting ${wait / 1000}s`);
    await sleep(wait);
    return get(path, attempt + 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
  await sleep(GAP_MS);
  return res.json();
}

const tickerOf = (symbol) => symbol.split(".")[0].toUpperCase();

async function main() {
  console.error("1/3 treasury holders");
  const companies = new Map();
  for (const coin of RESERVE_COINS) {
    const data = await get(`/companies/public_treasury/${coin}`);
    for (const c of data.companies ?? []) {
      const key = c.symbol;
      const row = companies.get(key) ?? { symbol: c.symbol, ticker: tickerOf(c.symbol), name: c.name, country: c.country, reserves: [] };
      row.reserves.push({ coin, amount: c.total_holdings, valueUsd: c.total_current_value_usd });
      companies.set(key, row);
    }
  }

  console.error("2/3 entity ids");
  const entityBySymbol = new Map();
  for (let page = 1; page < 20; page++) {
    const list = await get(`/entities/list?per_page=250&page=${page}`);
    if (!Array.isArray(list) || list.length === 0) break;
    for (const e of list) entityBySymbol.set(e.symbol, e);
    if (list.length < 250) break;
  }

  console.error("3/3 tokenized shares on Solana");
  const coins = await get(`/coins/list?include_platform=true`);
  const tokensByTicker = new Map();
  for (const c of coins) {
    const mint = c.platforms?.solana;
    if (!mint) continue;
    const issuer = ISSUERS.find((i) => i.test(c));
    if (!issuer) continue;
    if (NOT_COMMON.test(c.name)) continue;
    const ticker = issuer.ticker(c.symbol.toLowerCase()).toUpperCase();
    const list = tokensByTicker.get(ticker) ?? [];
    list.push({ coinId: c.id, symbol: c.symbol.toUpperCase(), name: c.name, issuer: issuer.id, mint });
    tokensByTicker.set(ticker, list);
  }

  const universe = [];
  for (const co of companies.values()) {
    // Only primary US listings: tokenized shares track the US line, and tickers collide across exchanges.
    if (!co.symbol.endsWith(".US")) continue;
    const tokens = tokensByTicker.get(co.ticker);
    if (!tokens?.length) continue;
    const entity = entityBySymbol.get(co.symbol);
    if (!entity) continue;
    co.reserves.sort((a, b) => b.valueUsd - a.valueUsd);
    universe.push({
      entityId: entity.id,
      ticker: co.ticker,
      name: co.name,
      country: co.country,
      figi: entity.figi ?? null,
      reserves: co.reserves.map((r) => r.coin),
      treasuryUsd: Math.round(co.reserves.reduce((s, r) => s + r.valueUsd, 0)),
      tokens,
    });
  }
  universe.sort((a, b) => b.treasuryUsd - a.treasuryUsd);

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), source: "CoinGecko API", companies: universe }, null, 2) + "\n");
  console.error(`wrote ${universe.length} companies, ${universe.reduce((s, c) => s + c.tokens.length, 0)} tokens -> ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
