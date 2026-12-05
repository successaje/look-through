import { NextResponse } from "next/server";
import { z } from "zod";
import { findToken } from "@/lib/server/board";
import { cached } from "@/lib/server/cache";

const RPC = process.env.SOLANA_RPC_URL?.trim() || "https://api.mainnet-beta.solana.com";
const PROGRAMS = ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"];
const Query = z.object({ owner: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/) });

interface ParsedAccount {
  account: { data: { parsed: { info: { mint: string; tokenAmount: { uiAmount: number | null; decimals: number } } } } };
}

/** Which tokenized treasury shares a wallet holds. Read-only; only the public address is used. */
export async function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Bad address" }, { status: 400 });
  const { owner } = parsed.data;
  try {
    const hit = await cached(`balances:${owner}`, 20_000, async () => {
      const results = await Promise.all(
        PROGRAMS.map(async (programId, i) => {
          const res = await fetch(RPC, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", id: i, method: "getTokenAccountsByOwner", params: [owner, { programId }, { encoding: "jsonParsed" }] }),
            cache: "no-store",
            signal: AbortSignal.timeout(15_000),
          });
          const body = (await res.json()) as { result?: { value: ParsedAccount[] }; error?: { message: string } };
          if (body.error) throw new Error(body.error.message);
          return body.result?.value ?? [];
        }),
      );
      const out: { mint: string; amount: number; decimals: number }[] = [];
      for (const acc of results.flat()) {
        const info = acc.account.data.parsed.info;
        const amount = info.tokenAmount.uiAmount ?? 0;
        if (amount > 0 && findToken(info.mint)) out.push({ mint: info.mint, amount, decimals: info.tokenAmount.decimals });
      }
      return out;
    });
    return NextResponse.json({ balances: hit.value });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not read balances" }, { status: 502 });
  }
}
