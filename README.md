# Look-Through

**What you really buy when you buy a crypto treasury stock on Solana.**

Public companies hold millions of SOL, BTC and ETH, and their shares now trade on Solana as tokens, around the clock. Look-Through shows what each share is backed by, what ranks ahead of you, and what you could actually sell it for.

**Live app: https://look-through-psi.vercel.app**

Built for [Long Tail](https://superteam.fun/earn/hackathon/long-tail/), the CoinGecko API hackathon on Solana (Trading & Financial Markets track).

![Landing page: a share certificate with a lens revealing the SOL behind it](docs/screenshots/landing.png)

| Board | Company |
|---|---|
| ![The board: every treasury share on Solana with its look-through price](docs/screenshots/board.png) | ![Company page: headline figure, four stats and tabs](docs/screenshots/company.png) |

![Compare: two companies on one shared dollar scale](docs/screenshots/compare.png)

## The idea

A treasury company trading below the value of its crypto looks like a way to buy SOL at a discount. Sometimes it is. Usually the discount shrinks, or disappears, once you count what most trackers leave out:

- **Debt and preferred stock** are paid before common shareholders.
- **Warrants and convertibles** add shares without adding crypto.
- **The token market is thin**, so the price you see is not the price you can sell at.

Look-Through joins CoinGecko's treasury data to live tokenized-share prices, and shows every company through three lenses, each stricter than the last:

| Lens | Backing per share |
|---|---|
| Basic | crypto value ÷ common shares |
| Fully diluted | crypto value ÷ fully diluted shares |
| After debt | (crypto + cash − debt − preferred) ÷ fully diluted shares |

The headline figure everywhere is **what you pay per $1.00 of backing**. Each company defaults to the strictest lens there is real data for.

## What it does

- **Board.** Every treasury company with a tokenized share on Solana: crypto held, token price, backing per share, look-through multiple, gap to the listed share, on-chain liquidity. Sort, filter by reserve asset, switch lens.
- **Company page.** The bridge from crypto held to what is left per share, the three lenses side by side, 180 days of history, every disclosed purchase with its source, and a risk column built from that company's own numbers.
- **Compare.** Any two companies side by side on the same lens, with a shared dollar scale, live exit quotes for each, and a shareable link for the pair.
- **Exit check.** A real routed Jupiter quote for selling 25%, 50% and all of a position, restated as a look-through multiple at the price you would actually get. Connect a wallet to check what you already hold.
- **Trade.** Buy or sell through Jupiter from your own wallet. Orders are built unsigned on the server and signed only in the wallet.
- **Methodology.** Every formula, source, date and limitation.

## Run it

Requires Node 22+ and pnpm.

```bash
pnpm install
cp .env.example .env.local   # add a CoinGecko key (see below)
pnpm dev
```

Open http://localhost:3000. A judge can also use the live app above without any setup.

```bash
pnpm test        # unit tests for the look-through math
pnpm typecheck
pnpm lint
pnpm build
```

### Environment

| Variable | Required | Purpose |
|---|---|---|
| `COINGECKO_API_KEY` | Recommended | Pro / Analyst key. Full rate limits and on-chain pool data. |
| `COINGECKO_DEMO_API_KEY` | Alternative | Free demo key. |
| `JUPITER_API_KEY` | Optional | Doubles the quote rate limit. |
| `SOLANA_RPC_URL` | Optional | Mainnet RPC for reading a connected wallet's balances. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Public URL, for link previews. |

Without any key the app still runs on CoinGecko's keyless public API, using a committed snapshot of holdings and live keyless prices. It is slower to warm up and has no on-chain pool data.

## How CoinGecko API is used

CoinGecko data is the product. Nothing renders without it.

| Data | Endpoint | Used for |
|---|---|---|
| Treasury holders by asset | `/companies/public_treasury/{coin}` | Finding every company that holds BTC, ETH or SOL |
| Entity directory | `/entities/list` | Resolving companies to treasury entity ids |
| Treasury detail | `/public_treasury/{entity_id}` | Holdings, crypto per share, mNAV |
| Purchase history | `/public_treasury/{entity_id}/transaction_history` | Disclosed purchases with source links; holdings over time |
| Coin directory with platforms | `/coins/list?include_platform=true` | Finding tokenized shares and their Solana mints |
| Reserve asset prices | `/simple/price` | Valuing holdings live |
| Token markets | `/coins/markets` | Token price, volume, supply, 7-day sparkline |
| Price history | `/coins/{id}/market_chart` | 180-day look-through history |
| Token pools (with a key) | `/onchain/networks/solana/tokens/{mint}/pools` | Venues and pool liquidity |

The universe is generated, not hand-typed: `scripts/build-universe.mjs` joins treasury holders, entity ids and Solana token mints by exchange ticker. At the time of writing that is 32 companies and 55 tokens across five issuers.

Attribution appears in the footer, on the board, on each company page and in the methodology.

## How Solana is used

- Tokenized shares are SPL and Token-2022 tokens on Solana mainnet; every figure is anchored to their on-chain price and liquidity.
- **Wallet connection** through the Wallet Standard (Phantom, Solflare, Backpack and others), with no wallet SDK dependency.
- **Token balances** read from the connected wallet over RPC, to run the exit check on what you hold.
- **Jupiter quotes** across every Solana venue for the exit check.
- **Signed swaps** through Jupiter: the user reviews and signs a transaction in their wallet.

## Architecture

```
src/
  lib/lookthrough.ts        the calculation: three lenses, classification, exit adjustment (pure, tested)
  lib/server/coingecko.ts   CoinGecko client with a two-lane rate-limit scheduler
  lib/server/jupiter.ts     Jupiter prices, quotes, order building, execution relay
  lib/server/board.ts       joins everything into the board and company views
  lib/server/cache.ts       stale-while-revalidate cache
  lib/wallet/               Wallet Standard client and React context
  data/universe.json        generated: companies and their tokens
  data/snapshot.json        generated: holdings and purchase history seed
  data/capital.ts           capital structures read from filings, each with date and source
  app/                      pages and API routes
  components/               UI
scripts/
  build-universe.mjs        regenerate the universe from CoinGecko
  snapshot.mjs              regenerate the holdings seed
```

Two decisions worth knowing about:

- **Slow data and fast data are separate.** Holdings change a few times a month; prices change every second. Holdings are seeded from a committed snapshot and refreshed in a background lane, so they can never starve the price calls a page is waiting on.
- **Live data is never in the static shell.** Every page prerenders instantly and fills with data on the client, so the first paint does not wait on an upstream API.

## Limits, stated plainly

- **Capital structures are reviewed by hand** and so far cover three companies. Every other company is shown on the basic lens and labelled as such.
- **Access is restricted.** Most issuers do not offer these tokens to US persons, and several exclude other jurisdictions. Look-Through does not check eligibility. Anyone can use the board, lenses and exit check without trading.
- **A discount is not a forecast.** A share cannot be redeemed for the company's crypto, and nothing forces a discount to close.
- Not investment advice. Not an offer of securities.

## Built during the hackathon

Everything in this repository was written between 5 and 15 December 2026 for Long Tail. The commit history is the record.

## License

MIT
