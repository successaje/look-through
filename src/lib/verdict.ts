import type { Lens } from "./lookthrough";
import type { CompanyRow, LensSet, LensView } from "./types";
import { perDollar } from "./format";

export interface Verdict {
  tone: "discount" | "over" | "premium" | "neutral";
  headline: string;
  detail: string;
}

const pctText = (ratio: number) => `${Math.abs(ratio * 100).toFixed(Math.abs(ratio) < 0.1 ? 1 : 0)}%`;

/**
 * The one-sentence answer for a company, in plain English. It always describes
 * the lens being shown, and says so when a looser lens would tell a different story.
 */
export function verdict(row: CompanyRow, lenses: LensSet | null, lens: Lens, view: LensView | null): Verdict {
  const asset = row.reserves.length === 1 || row.reserves[1].valueUsd < 0.05 * row.cryptoValueUsd ? row.reserves[0].symbol : "crypto";

  if (!view || view.multiple == null) {
    return { tone: "neutral", headline: "No live price right now.", detail: "Without a price there is nothing to compare the backing against. The holdings below are still current." };
  }
  if (view.backingPerShare <= 0) {
    return {
      tone: "premium",
      headline: "Debt outweighs the crypto.",
      detail: `After lenders and preferred holders are paid, nothing is left of the ${asset} for common shares. The price is a bet that ${asset} rises or the debt converts into shares.`,
    };
  }

  const m = view.multiple;
  const cryptoShare = 1 / m;
  if (row.kind === "operating") {
    return {
      tone: "neutral",
      headline: "You are buying a business, not a treasury.",
      detail: `${asset === "crypto" ? "Crypto" : asset} accounts for ${cryptoShare < 0.001 ? "less than 0.1%" : `about ${(cryptoShare * 100).toFixed(cryptoShare < 0.1 ? 1 : 0)}%`} of the price. The rest is what the market pays for the company's operations.`,
    };
  }
  if (row.kind === "hybrid") {
    return {
      tone: "neutral",
      headline: "Part business, part treasury.",
      detail: `${asset === "crypto" ? "Crypto" : asset} backs about ${(cryptoShare * 100).toFixed(0)}% of the price. The rest is what the market pays for the operating business.`,
    };
  }

  const basic = lenses?.basic.multiple ?? null;
  const counted = lens === "net" ? "debt and future shares" : "future shares";
  const strict = lens !== "basic";

  if (m < 1) {
    if (strict && basic !== null && basic < m - 0.005) {
      return {
        tone: "discount",
        headline: `Still ${pctText(1 - m)} below backing after ${counted}.`,
        detail: `The headline figure is ${perDollar(basic)} per $1.00 of ${asset}. Count ${counted} and it becomes ${perDollar(m)}, so part of the discount survives.`,
      };
    }
    return {
      tone: "discount",
      headline: `Priced ${pctText(1 - m)} below its ${asset}.`,
      detail: row.capital
        ? `You pay ${perDollar(m)} for each $1.00 of ${asset} behind the share.`
        : `You pay ${perDollar(m)} for each $1.00 of ${asset}. This is the best case: this company's debt and future shares have not been reviewed yet.`,
    };
  }

  if (strict && basic !== null && basic < 1) {
    return {
      tone: "over",
      headline: `The discount disappears once you count ${counted}.`,
      detail: `On the basic lens you pay ${perDollar(basic)} per $1.00 of ${asset}, which looks cheap. Count ${counted} and it becomes ${perDollar(m)}.`,
    };
  }
  return {
    tone: "over",
    headline: `You pay ${pctText(m - 1)} more than the ${asset} is worth.`,
    detail: `Each $1.00 of ${asset} costs ${perDollar(m)} through this share. Buyers are paying for something beyond what the company holds today.`,
  };
}
