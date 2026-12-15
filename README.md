# Look-Through

**What you really buy when you buy a crypto treasury stock on Solana.**

Public companies hold billions of dollars of SOL, BTC and ETH, and their shares now trade on Solana as tokens, around the clock. Look-Through answers three questions about any of them, in plain English:

1. **What is this share backed by?** How much crypto stands behind each share, and what you pay for every $1.00 of it.
2. **What ranks ahead of me?** Lenders, preferred stock, and the shares that do not exist yet but will.
3. **What could I actually sell it for?** A live quote for your real position size, not the price on the screen.

**Live app: https://look-through-psi.vercel.app**

**Demo video (1:54): https://x.com/finishr/status/2132875148101349700**

Built for [Long Tail](https://superteam.fun/earn/hackathon/long-tail/), the CoinGecko API hackathon on Solana (Trading & Financial Markets track).

![Landing page: the headline above the live board](docs/screenshots/landing.png)

| Board | Company |
|---|---|
| ![The board: every treasury share on Solana with its look-through price](docs/screenshots/board.png) | ![Company page: headline figure, four stats and tabs](docs/screenshots/company.png) |

![Compare: two companies on one shared dollar scale](docs/screenshots/compare.png)

## A worked example

Forward Industries holds about 8.7 million SOL. Its tokenized share trades on Solana for about $2.45. Here is what Look-Through showed for it on 15 December 2026:

| What you count | You pay, per $1.00 of SOL | In plain English |
|---|---|---|
| Just the crypto and today's shares (basic) | **$0.39** | "Priced 61% below its SOL." |
| Plus warrants and convertibles (fully diluted) | **$0.54** | The same SOL, split between more shares. |
| Plus debt, which is paid first (after debt) | **$0.79** | "Still 21% below backing after debt and future shares." |

Same share, same day, and the price doubles depending on what you count. Then the exit: put in $5,000 and a live Jupiter quote said you would get about $3,735 back if you sold straight away, because the on-chain market for this token is thin. A $25,000 position would have fetched under $4,000.

That is the whole product: the headline number, the honest number, and the number you would actually get.

Figures move with the market. The live app always shows current ones.

## Who it is for

**Someone about to buy a treasury stock.** You saw "trades at a 60% discount to NAV" on a tracker or on X. Open the company page, read the one-sentence verdict, switch lenses, and type the amount you were going to invest. You see what you would hold, what stands behind it, and what you would get back, before you spend anything.

**Someone who already holds one.** Connect a wallet and run the exit check on your real balance. It quotes selling 25%, 50% and all of it across every Solana venue, so you know whether you can get out and at what cost.

**Someone choosing between two.** Compare puts any two companies on the same lens and the same dollar scale, with exit quotes for both, and gives you a link to share.

**Someone who wants SOL, BTC or ETH exposure and wonders if a stock is a cheaper way in.** The board ranks every company by what you pay per $1.00 of crypto, and flags the ones where the answer is "you are buying a business, not a treasury."

**Analysts and writers.** Every figure has its formula, source and date on the methodology page, and every disclosed purchase links to its filing.

You do not need a wallet, an account or any money to use the board, the lenses, the calculator or the exit check.

## Try it in two minutes

1. Open the [board](https://look-through-psi.vercel.app/board). The three cards at the top name the cheapest backing, the biggest gap between headline and reality, and the easiest token to get out of.
2. Click the lens switch (Basic, Diluted, After debt) and watch the "You pay per $1.00" column change.
3. Open [Forward Industries](https://look-through-psi.vercel.app/c/fwdi). Read the verdict under "In plain English".
4. In "Try it with your own money", type an amount. The third box is a live quote.
5. Open the "Exit and trade" tab and press the $25K preset.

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

- **Board.** Every treasury company with a tokenized share on Solana: crypto held, token price, backing per share, what you pay per $1.00, on-chain liquidity. Sort, filter by reserve asset, switch lens, or view it as a map. Three live cards summarise the cheapest backing, the widest headline gap and the deepest market.
- **Company page.** A one-sentence verdict that changes with the lens, a calculator for your own amount, the bridge from crypto held to what is left per share, 180 days of history, every disclosed purchase with its source, and a risk column built from that company's own numbers.
- **Compare.** Any two companies side by side on the same lens, with a shared dollar scale, live exit quotes for each, and a shareable link for the pair.
- **Exit check.** A real routed Jupiter quote for selling 25%, 50% and all of a position, restated as a look-through multiple at the price you would actually get. Connect a wallet to check what you already hold.
- **Trade.** Buy or sell through Jupiter from your own wallet. Orders are built unsigned on the server and signed only in the wallet.
- **Methodology.** Every formula, source, date and limitation.
- **Everywhere.** Light and dark themes, a command palette (⌘K) to jump to any company, and layouts built for phone screens, including wallet in-app browsers.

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
- **Wallet connection** through the Wallet Standard (Phantom, Solflare, Backpack, MetaMask's Solana wallet and others), with no wallet SDK dependency. The picker lists wallets found in the browser first and links to the well-known ones that are missing.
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
  build-logos.mjs           regenerate company and coin logos from CoinGecko
  snapshot.mjs              regenerate the holdings seed
video/                      the demo film: capture, composition and renderer
```

Two decisions worth knowing about:

- **Slow data and fast data are separate.** Holdings change a few times a month; prices change every second. Holdings are seeded from a committed snapshot and refreshed in a background lane, so they can never starve the price calls a page is waiting on.
- **Live data is never in the static shell.** Every page prerenders instantly and fills with data on the client, so the first paint does not wait on an upstream API.

## Limits, stated plainly

- **Capital structures are reviewed by hand** and so far cover three companies. Every other company is shown on the basic lens and labelled as such.
- **Access is restricted.** Most issuers do not offer these tokens to US persons, and several exclude other jurisdictions. Look-Through does not check eligibility. Anyone can use the board, lenses and exit check without trading.
- **Trading is lightly tested.** Wallet connection is verified with a real wallet; the swap path builds and quotes correctly but has not been exercised with a signed mainnet trade.
- **A discount is not a forecast.** A share cannot be redeemed for the company's crypto, and nothing forces a discount to close.
- Not investment advice. Not an offer of securities.

## Built during the hackathon

Everything in this repository was written between 5 and 15 December 2026 for Long Tail. The commit history is the record.

## License

MIT
