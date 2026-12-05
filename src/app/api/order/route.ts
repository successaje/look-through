import { NextResponse } from "next/server";
import { z } from "zod";
import { findToken } from "@/lib/server/board";
import * as jup from "@/lib/server/jupiter";

const Body = z.object({
  mint: z.string().min(32).max(44),
  side: z.enum(["sell", "buy"]),
  amount: z.number().positive().finite(),
  decimals: z.number().int().min(0).max(12),
  taker: z.string().min(32).max(44),
});

/**
 * Builds an unsigned swap for the user's wallet to review. Nothing is signed
 * or sent here; the transaction goes back to the browser, the wallet shows it
 * to the user, and only a signature from them makes it valid.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { mint, side, amount, decimals, taker } = parsed.data;
  if (!findToken(mint)) return NextResponse.json({ error: "Unknown token" }, { status: 404 });

  const raw = BigInt(Math.round(amount * 10 ** (side === "sell" ? decimals : jup.USDC_DECIMALS))).toString();
  try {
    const o = await jup.order(
      side === "sell" ? { inputMint: mint, outputMint: jup.USDC_MINT, amount: raw, taker } : { inputMint: jup.USDC_MINT, outputMint: mint, amount: raw, taker },
    );
    if (!o.transaction || !o.requestId) {
      return NextResponse.json({ error: o.errorMessage ?? o.error ?? "Jupiter could not build this trade. Check your balance and try a smaller size." }, { status: 422 });
    }
    return NextResponse.json({
      transaction: o.transaction,
      requestId: o.requestId,
      inAmount: o.inAmount,
      outAmount: o.outAmount,
      impactPct: o.priceImpact ?? null,
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not build the trade" }, { status: 502 });
  }
}
