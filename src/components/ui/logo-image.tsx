"use client";

import { useState } from "react";

/**
 * A remote logo that steps aside if it cannot load. The fallback is rendered
 * underneath from the start, so a slow or broken image never leaves a hole.
 */
export function LogoImage({ src, fallback, className }: { src: string | undefined; fallback: React.ReactNode; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return (
    // Logos come from CoinGecko's image host at a fixed small size; the framework's image optimiser would add nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} className={className} />
  );
}
