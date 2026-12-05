import { NextResponse } from "next/server";
import { z } from "zod";
import { findToken } from "@/lib/server/board";
import { cached } from "@/lib/server/cache";
import * as jup from "@/lib/server/jupiter";
import type { QuoteView } from "@/lib/types";

const Query = z.object({
  mint: z.string().min(32).max(44),
  side: z.enum(["sell", "buy"]),
  /** Tokens to sell, or USD to spend when buying. */
  amount: z.coerce.number().positive().finite(),
  decimals: z.coerce.number().int().min(0).max(12),
});

/**
 * A real routed quote for selling (or buying) a tokenized share against USDC.
 * Only mints in our universe are accepted, so this cannot be used as an open proxy.
 */
export async function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { mint, side, amount, decimals } = parsed.data;
  if (!findToken(mint)) return NextResponse.json({ error: "Unknown token" }, { status: 404 });

  const raw =
    side === "sell"
      ? BigInt(Math.round(amount * 10 ** decimals)).toString()
      : BigInt(Math.round(amount * 10 ** jup.USDC_DECIMALS)).toString();
  const key = `quote:${mint}:${side}:${raw}`;

  try {
    const hit = await cached(key, 20_000, () =>
      jup.order(
        side === "sell"
          ? { inputMint: mint, outputMint: jup.USDC_MINT, amount: raw }
          : { inputMint: jup.USDC_MINT, outputMint: mint, amount: raw },
      ),
    );
    const o = hit.value;
    const failed = !o.outAmount || o.errorMessage || o.error;
    if (failed) {
      const view: QuoteView = { mint, side, tokens: side === "sell" ? amount : 0, usd: 0, price: 0, impactPct: null, route: [], ok: false, error: "No route can fill this size" };
      return NextResponse.json(view);
    }
    const tokens = side === "sell" ? amount : Number(o.outAmount) / 10 ** decimals;
    const usd = side === "sell" ? Number(o.outAmount) / 10 ** jup.USDC_DECIMALS : amount;
    const impact = o.priceImpact ?? (o.priceImpactPct !== undefined ? Number(o.priceImpactPct) * 100 : null);
    const route = mergeRoute(o.routePlan ?? []);
    const view: QuoteView = { mint, side, tokens, usd, price: tokens > 0 ? usd / tokens : 0, impactPct: impact, route, ok: true };
    return NextResponse.json(view, { headers: { "cache-control": "public, max-age=10" } });
  } catch {
    const view: QuoteView = { mint, side, tokens: side === "sell" ? amount : 0, usd: 0, price: 0, impactPct: null, route: [], ok: false, error: "No route can fill this size" };
    return NextResponse.json(view);
  }
}

function mergeRoute(plan: { percent: number; swapInfo: { label: string } }[]) {
  const by = new Map<string, number>();
  for (const p of plan) by.set(p.swapInfo.label, Math.max(by.get(p.swapInfo.label) ?? 0, p.percent ?? 100));
  return [...by.entries()].map(([label, percent]) => ({ label, percent })).slice(0, 6);
}
