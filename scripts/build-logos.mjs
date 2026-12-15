#!/usr/bin/env node
/**
 * Writes src/data/logos.json: one logo per company and one per reserve asset.
 *
 * A company's logo is the artwork CoinGecko holds for one of its tokenized
 * shares. Issuers dress their artwork differently, so the cleanest one wins:
 * Backpack and Securitize use the plain company mark, xStocks adds a pattern,
 * Ondo sets it inside a circle.
 *
 * Run after build-universe.mjs:  node --env-file=.env.local scripts/build-logos.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const UNIVERSE = resolve(here, "../src/data/universe.json");
const OUT = resolve(here, "../src/data/logos.json");

const PRO = process.env.COINGECKO_API_KEY;
const DEMO = process.env.COINGECKO_DEMO_API_KEY;
const BASE = PRO ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3";
const HEADERS = PRO ? { "x-cg-pro-api-key": PRO } : DEMO ? { "x-cg-demo-api-key": DEMO } : {};

const PREFERENCE = ["backpack", "securitize", "superstate", "dinari", "xstocks", "ondo"];
const RESERVES = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL" };

async function markets(ids) {
  const res = await fetch(`${BASE}/coins/markets?vs_currency=usd&ids=${ids.join(",")}&per_page=250`, { headers: HEADERS });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  return res.json();
}

const { companies } = JSON.parse(await readFile(UNIVERSE, "utf8"));
const ids = [...companies.flatMap((c) => c.tokens.map((t) => t.coinId)), ...Object.keys(RESERVES)];
const image = new Map((await markets(ids)).map((m) => [m.id, m.image]));

const out = { generatedAt: new Date().toISOString(), source: "CoinGecko API", companies: {}, coins: {} };
for (const co of companies) {
  const ranked = [...co.tokens].sort((a, b) => PREFERENCE.indexOf(a.issuer) - PREFERENCE.indexOf(b.issuer));
  const url = ranked.map((t) => image.get(t.coinId)).find((u) => u && !u.includes("missing"));
  if (url) out.companies[co.ticker] = url;
}
for (const [id, symbol] of Object.entries(RESERVES)) {
  const url = image.get(id);
  if (url) out.coins[symbol] = url;
}

await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
console.error(`wrote ${Object.keys(out.companies).length}/${companies.length} company logos, ${Object.keys(out.coins).length} coin logos -> ${OUT}`);
