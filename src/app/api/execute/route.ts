import { NextResponse } from "next/server";
import { z } from "zod";
import * as jup from "@/lib/server/jupiter";

const Body = z.object({ signedTransaction: z.string().min(100).max(4000), requestId: z.string().min(8).max(100) });

/** Relays a transaction the user has already signed in their own wallet to Jupiter for landing. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  try {
    const result = (await jup.execute(parsed.data.signedTransaction, parsed.data.requestId)) as { status?: string; signature?: string; error?: string; code?: number };
    return NextResponse.json({ status: result.status ?? "Unknown", signature: result.signature ?? null, error: result.error ?? null });
  } catch (e) {
    return NextResponse.json({ status: "Failed", signature: null, error: e instanceof Error ? e.message : "Could not send" }, { status: 502 });
  }
}
