/**
 * The look-through calculation.
 *
 * A treasury company's share is a claim on a pile of crypto, after everyone who
 * ranks ahead of shareholders has been paid and after every share that can be
 * issued has been issued. One number cannot describe that honestly, so we
 * compute three, each stricter than the last:
 *
 *   basic     crypto value / shares that exist today
 *   diluted   crypto value / shares that can exist (warrants, converts, options)
 *   net       (crypto + cash - debt - preferred) / diluted shares
 *
 * "Look-through" is the price you pay per $1.00 of crypto under a lens:
 * share price / backing per share. Below 1 is a discount, above 1 a premium.
 *
 * Everything here is pure and unit-tested. No I/O.
 */

export type Lens = "basic" | "diluted" | "net";

export const LENSES: readonly Lens[] = ["basic", "diluted", "net"] as const;

export interface CapitalStructure {
  /** Common shares outstanding. */
  commonShares: number;
  /** Shares outstanding if every warrant, option and convertible is exercised. */
  dilutedShares?: number;
  /** Borrowings that rank ahead of shareholders, in USD. */
  debtUsd?: number;
  /** Preferred equity at liquidation preference, in USD. */
  preferredUsd?: number;
  /** Cash and equivalents, in USD. */
  cashUsd?: number;
  /** Other liquid assets counted by the company in its own NAV, in USD. */
  otherAssetsUsd?: number;
}

export interface LensResult {
  lens: Lens;
  /** USD of backing behind one share under this lens. Can be zero or negative for `net`. */
  backingPerShare: number;
  /** Price paid per $1.00 of backing. Null when backing is not positive. */
  multiple: number | null;
  /** multiple - 1. Negative is a discount. Null when backing is not positive. */
  premium: number | null;
  /** Shares used in the denominator. */
  shares: number;
  /** True when this lens had the inputs it needs; false when it fell back to a looser lens. */
  complete: boolean;
}

export interface LookThroughInput {
  /** Market value of the crypto held, in USD, at live prices. */
  cryptoValueUsd: number;
  /** Price of one share (or one share-equivalent token), in USD. */
  price: number;
  capital: CapitalStructure;
}

export function computeLens(lens: Lens, input: LookThroughInput): LensResult {
  const { cryptoValueUsd, price, capital } = input;
  const common = capital.commonShares;
  const diluted = capital.dilutedShares ?? common;

  let backing: number;
  let shares: number;
  let complete = true;

  switch (lens) {
    case "basic":
      shares = common;
      backing = cryptoValueUsd;
      break;
    case "diluted":
      shares = diluted;
      backing = cryptoValueUsd;
      complete = capital.dilutedShares !== undefined;
      break;
    case "net": {
      shares = diluted;
      const hasLiabilities = capital.debtUsd !== undefined || capital.preferredUsd !== undefined;
      backing =
        cryptoValueUsd +
        (capital.cashUsd ?? 0) +
        (capital.otherAssetsUsd ?? 0) -
        (capital.debtUsd ?? 0) -
        (capital.preferredUsd ?? 0);
      // Without a diluted count this lens still subtracts what ranks ahead; it just
      // cannot also account for new shares, and callers say so.
      complete = hasLiabilities;
      break;
    }
  }

  const backingPerShare = shares > 0 ? backing / shares : 0;
  const positive = backingPerShare > 0 && Number.isFinite(backingPerShare) && price > 0;
  const multiple = positive ? price / backingPerShare : null;

  return {
    lens,
    backingPerShare,
    multiple,
    premium: multiple === null ? null : multiple - 1,
    shares,
    complete,
  };
}

export function computeAllLenses(input: LookThroughInput): Record<Lens, LensResult> {
  return {
    basic: computeLens("basic", input),
    diluted: computeLens("diluted", input),
    net: computeLens("net", input),
  };
}

/**
 * The strictest lens we have real inputs for. Showing a loose lens when a
 * strict one is available would flatter the discount.
 */
export function strictestLens(results: Record<Lens, LensResult>): Lens {
  if (results.net.complete) return "net";
  if (results.diluted.complete) return "diluted";
  return "basic";
}

/**
 * The price of the reserve asset implied by the share price: what you are
 * effectively paying for one SOL (or BTC, ETH) when you buy it through the share.
 * Only meaningful for a company with a single reserve asset.
 */
export function impliedAssetPrice(multiple: number | null, spotPrice: number): number | null {
  if (multiple === null) return null;
  return multiple * spotPrice;
}

/**
 * How much of the share price is explained by crypto at all. A miner or an
 * exchange holds crypto, but most of what you pay for is the business.
 */
export function cryptoShareOfPrice(basic: LensResult): number | null {
  if (basic.multiple === null) return null;
  return Math.min(1 / basic.multiple, 1);
}

export type CompanyKind = "treasury" | "hybrid" | "operating";

/**
 * Classify by how much of the price is crypto. Thresholds are deliberately
 * coarse; the point is to stop a reader comparing Coinbase's "premium" to
 * Forward Industries' discount as if they were the same kind of number.
 */
export function classify(basicMultiple: number | null): CompanyKind {
  if (basicMultiple === null) return "operating";
  if (basicMultiple <= 1.5) return "treasury";
  if (basicMultiple <= 4) return "hybrid";
  return "operating";
}

export interface ExitFill {
  /** Tokens sold. */
  size: number;
  /** USD received after price impact and fees. */
  proceedsUsd: number;
}

export interface ExitResult extends ExitFill {
  /** USD per token actually realised. */
  realisedPrice: number;
  /** Realised price relative to the quoted mid: -0.07 means 7% worse. */
  slippage: number;
  /** Look-through multiple at the realised price, under the given lens. */
  realisedMultiple: number | null;
}

/** What a seller really gets: the headline multiple restated at the price they can actually sell for. */
export function exitAdjusted(fill: ExitFill, midPrice: number, backingPerShare: number): ExitResult {
  const realisedPrice = fill.size > 0 ? fill.proceedsUsd / fill.size : 0;
  const slippage = midPrice > 0 ? realisedPrice / midPrice - 1 : 0;
  const realisedMultiple = backingPerShare > 0 && realisedPrice > 0 ? realisedPrice / backingPerShare : null;
  return { ...fill, realisedPrice, slippage, realisedMultiple };
}
