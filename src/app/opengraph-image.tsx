import { ImageResponse } from "next/og";
import { OgCard, OG_SIZE } from "@/lib/og/card";

export const alt = "Look-Through: see what's inside the share";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <OgCard eyebrow="Tokenized treasury shares on Solana" title="See what's inside" accent="the share." lines={["What it is backed by. What ranks ahead of you.", "What you could actually sell it for."]} />,
    size,
  );
}
