import { NextResponse } from "next/server";
import { getCompany } from "@/lib/server/board";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const detail = await getCompany(id);
    if (!detail) return NextResponse.json({ error: "Unknown company" }, { status: 404 });
    return NextResponse.json(detail, { headers: { "cache-control": "public, max-age=10, stale-while-revalidate=30" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upstream data unavailable" }, { status: 502 });
  }
}
