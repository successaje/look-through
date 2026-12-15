#!/usr/bin/env node
/**
 * Captures the slow-moving half of the dataset into src/data/snapshot.json:
 * each company's treasury detail (holdings, crypto per share, purchase history).
 *
 * Holdings change a few times a month, so the app serves this snapshot instantly
 * and refreshes it in the background. Prices are never read from here.
 *
 * Usage: node scripts/snapshot.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const UNIVERSE = resolve(here, "../src/data/universe.json");
const OUT = resolve(here, "../src/data/snapshot.json");

const PRO = process.env.COINGECKO_API_KEY;
const DEMO = process.env.COINGECKO_DEMO_API_KEY;
const BASE = PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const HEADERS = PRO ? { "x-cg-pro-api-key": PRO } : DEMO ? { "x-cg-demo-api-key": DEMO } : {};
const GAP_MS = PRO ? 250 : 7000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(path, attempt = 0) {
  const res = await fetch(BASE + path, { headers: HEADERS });
  if (res.status === 429 && attempt < 8) {
    const wait = 25000 * (attempt + 1);
    console.error(`  rate limited, waiting ${wait / 1000}s`);
    await sleep(wait);
    return get(path, attempt + 1);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
  await sleep(GAP_MS);
  return res.json();
}

async function main() {
  const { companies } = JSON.parse(await readFile(UNIVERSE, "utf8"));
  // Resume: keep what an earlier run captured unless --fresh is passed, so an
  // interrupted keyless run never has to start over.
  let out = {};
  if (!process.argv.includes("--fresh")) {
    try {
      out = JSON.parse(await readFile(OUT, "utf8")).entities ?? {};
    } catch {}
  }
  let n = 0;
  for (const c of companies) {
    n++;
    if (out[c.entityId]) continue;
    console.error(`${n}/${companies.length} ${c.ticker}`);
    const detail = await get(`/public_treasury/${c.entityId}`);
    if (!detail) continue;
    const history = await get(`/public_treasury/${c.entityId}/transaction_history?per_page=100`);
    out[c.entityId] = {
      capturedAt: new Date().toISOString(),
      name: detail.name,
      symbol: detail.symbol,
      website: detail.website_url ?? null,
      twitter: detail.twitter_screen_name ?? null,
      mNav: detail.m_nav ?? null,
      treasuryPerShareUsd: detail.total_asset_value_per_share_usd ?? null,
      holdings: (detail.holdings ?? []).map((h) => ({
        coinId: h.coin_id,
        amount: h.amount,
        amountPerShare: h.amount_per_share ?? null,
        shareOfSupplyPct: h.percentage_of_total_supply ?? null,
        entryValueUsd: h.total_entry_value_usd ?? null,
        averageEntryUsd: h.average_entry_value_usd ?? null,
      })),
      transactions: (history?.transactions ?? []).map((t) => ({
        date: t.date,
        coinId: t.coin_id,
        type: t.type,
        change: t.holding_net_change,
        balance: t.holding_balance,
        valueUsd: t.transaction_value_usd || null,
        sourceUrl: t.source_url ?? null,
      })),
    };
    // Write as we go: a keyless run takes minutes and may be interrupted.
    await writeFile(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), source: "CoinGecko API", entities: out }, null, 2) + "\n");
  }
  console.error(`wrote ${Object.keys(out).length} entities -> ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
