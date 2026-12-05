import type { CapitalStructure } from "@/lib/lookthrough";

/**
 * Capital structures read from company disclosures.
 *
 * CoinGecko tells us what a company holds and how much crypto sits behind each
 * common share. It does not tell us what ranks ahead of that share (debt,
 * preferreds) or how many more shares can be issued (warrants, converts).
 * Those come from filings, and they change the answer more than anything else,
 * so every figure here carries its date and its source. A company without an
 * entry is shown on the basic lens only, and says so. Where a record omits the
 * common share count, the count implied by CoinGecko's per-share data is used.
 */

export type Confidence = "filing" | "company" | "secondary";

export interface CapitalRecord extends Partial<CapitalStructure> {
  asOf: string;
  confidence: Confidence;
  sourceLabel: string;
  sourceUrl: string;
  /** Plain-language caveats a reader needs before trusting the figure. */
  notes: string[];
}

export const CAPITAL: Record<string, CapitalRecord> = {
  "forward-industries": {
    commonShares: 76_288_215,
    dilutedShares: 105_933_854,
    debtUsd: 187_500_000,
    cashUsd: 5_200_000,
    otherAssetsUsd: 26_600_000,
    asOf: "2026-11-09",
    confidence: "filing",
    sourceLabel: "Form 8-K, exhibit 99.1",
    sourceUrl: "https://www.sec.gov/Archives/edgar/data/0000038264/000168316826007543/forward_ex9901.htm",
    notes: [
      "Fully diluted count includes 12.3M warrants struck at $0.00 and 13.4M at $0.01, which are shares in all but name.",
      "A further $50M bank facility was announced; it is not counted here because the amount drawn is not disclosed.",
      "Some of the SOL is pledged as collateral.",
    ],
  },
  "defi-dev": {
    commonShares: 39_742_137,
    dilutedShares: 53_412_625,
    debtUsd: 168_000_000,
    preferredUsd: 16_000_000,
    asOf: "2026-11-12",
    confidence: "company",
    sourceLabel: "Company dashboard",
    sourceUrl: "https://www.defidevcorp.com/dashboard",
    notes: [
      "Debt is net of cash and derived from the enterprise value the company reports, less its preferred stock.",
      "Most of the debt is convertible notes due 2030. If they convert, debt falls and the share count rises; the fully diluted count already assumes that, so this lens is conservative.",
    ],
  },
  strategy: {
    debtUsd: 6_710_000_000,
    preferredUsd: 14_110_000_000,
    cashUsd: 3_710_000_000,
    asOf: "2026-09-30",
    confidence: "secondary",
    sourceLabel: "Third-party analysis of Q3 filings",
    sourceUrl: "https://www.strategy.com/",
    notes: [
      "Debt, preferred and cash figures come from secondary reporting on the Q3 balance sheet and have not been checked against the filing.",
      "No fully diluted share count is recorded, so the diluted lens is unavailable.",
    ],
  },
};
