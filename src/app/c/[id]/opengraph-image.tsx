import { ImageResponse } from "next/og";
import universe from "@/data/universe.json";
import snapshot from "@/data/snapshot.json";
import { OgCard, OG_SIZE } from "@/lib/og/card";

export const alt = "What this treasury share is really backed by";
export const size = OG_SIZE;
export const contentType = "image/png";

const COMPANIES = (universe as { companies: { entityId: string; ticker: string; name: string }[] }).companies;
const ENTITIES = (snapshot as { entities: Record<string, { holdings: { coinId: string; amount: number }[] }> }).entities;
const SYMBOL: Record<string, string> = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL" };

export function generateStaticParams() {
  return COMPANIES.map((c) => ({ id: c.ticker.toLowerCase() }));
}

// Holdings only, no prices: a preview image is cached by whoever fetched it, so
// it must not carry a figure that goes stale within the hour.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = COMPANIES.find((x) => x.ticker.toLowerCase() === id.toLowerCase());
  const holdings = c ? (ENTITIES[c.entityId]?.holdings ?? []) : [];
  const held = holdings
    .filter((h) => SYMBOL[h.coinId])
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 2)
    .map((h) => `${Math.round(h.amount).toLocaleString("en-US")} ${SYMBOL[h.coinId]}`)
    .join(" and ");
  return new ImageResponse(
    <OgCard
      eyebrow={c ? `${c.ticker} · tokenized on Solana` : "Look-Through"}
      title={c?.name.replace(/\s*\((formerly|previously)[^)]*\)/i, "") ?? "Not found"}
      lines={[held ? `Holds ${held}.` : "A crypto treasury company.", "See what each share is backed by, and what ranks ahead of you."]}
    />,
    size,
  );
}
