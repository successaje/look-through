import { NextResponse } from "next/server";
import { getBoard } from "@/lib/server/board";

export async function GET() {
  try {
    const board = await getBoard();
    return NextResponse.json(board, { headers: { "cache-control": "public, max-age=10, stale-while-revalidate=30" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upstream data unavailable" }, { status: 502 });
  }
}
