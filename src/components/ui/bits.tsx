import { cn } from "@/lib/cn";
import type { IssuerId } from "@/lib/types";
import { Tooltip } from "./tooltip";
import { LogoImage } from "./logo-image";
import LOGOS from "@/data/logos.json";

export const ISSUER: Record<IssuerId, { label: string; short: string; kind: string }> = {
  xstocks: { label: "xStocks", short: "xStocks", kind: "Tracker token backed 1:1 by shares held in custody. No shareholder rights." },
  ondo: { label: "Ondo Global Markets", short: "Ondo", kind: "Total-return tracker token. Dividends are reinvested into the token's value." },
  backpack: { label: "Backpack Securities", short: "Backpack", kind: "Token redeemable for the listed share held at Backpack Securities." },
  securitize: { label: "Securitize", short: "Securitize", kind: "Token issued through a registered transfer agent. Holding is restricted to verified wallets." },
  superstate: { label: "Superstate Opening Bell", short: "Superstate", kind: "The legal share itself, recorded on-chain by the transfer agent. Wallets must be allowlisted." },
  dinari: { label: "Dinari", short: "Dinari", kind: "Tokenized share issued to eligible, verified investors." },
};

/**
 * A company's mark: its logo where CoinGecko has one, and a deterministic
 * monogram tile otherwise, so every company always gets something.
 */
export function Monogram({ ticker, className }: { ticker: string; className?: string }) {
  let h = 0;
  for (const c of ticker) h = (h * 31 + c.charCodeAt(0)) % 360;
  const src = (LOGOS.companies as Record<string, string>)[ticker];
  return (
    <span
      aria-hidden
      className={cn("relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[10px] border border-line text-xs font-semibold tracking-wide text-fg", className)}
      style={{ background: `linear-gradient(135deg, oklch(0.7 0.09 ${h} / 0.22), oklch(0.7 0.09 ${(h + 50) % 360} / 0.06))` }}
    >
      <LogoImage src={src} fallback={ticker.slice(0, 4)} className="absolute inset-0 size-full bg-white object-cover" />
    </span>
  );
}

export function IssuerBadge({ issuer, className }: { issuer: IssuerId; className?: string }) {
  return (
    <Tooltip
      content={
        <>
          <strong className="text-fg">{ISSUER[issuer].label}.</strong> {ISSUER[issuer].kind}
        </>
      }
    >
      <span className={cn("inline-flex items-center rounded-full border border-line px-2 py-0.5 text-xs leading-none text-muted", className)}>{ISSUER[issuer].short}</span>
    </Tooltip>
  );
}

export function ReserveChip({ symbol, className }: { symbol: string; className?: string }) {
  const tone: Record<string, string> = {
    SOL: "oklch(0.72 0.16 300)",
    BTC: "oklch(0.76 0.15 65)",
    ETH: "oklch(0.7 0.1 265)",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted", className)}>
      <LogoImage
        src={(LOGOS.coins as Record<string, string>)[symbol]}
        className="size-3.5 rounded-full"
        fallback={<span className="size-1.5 rounded-full" style={{ background: tone[symbol] ?? "var(--fg-faint)" }} />}
      />
      {symbol}
    </span>
  );
}

export function Pill({ tone = "neutral", children, className, title }: { tone?: "neutral" | "discount" | "premium" | "caution" | "lens"; children: React.ReactNode; className?: string; title?: string }) {
  const tones = {
    neutral: "border-line text-muted",
    discount: "border-transparent bg-discount-soft text-discount",
    premium: "border-transparent bg-premium-soft text-premium",
    caution: "border-transparent bg-caution-soft text-caution",
    lens: "border-transparent bg-lens-soft text-lens",
  } as const;
  const pill = <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs leading-5", tones[tone], className)}>{children}</span>;
  return title ? <Tooltip content={title}>{pill}</Tooltip> : pill;
}

export function SourceLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={cn("underline decoration-line-strong decoration-dotted underline-offset-[3px] transition-colors hover:text-fg hover:decoration-fg", className)}>
      {children}
    </a>
  );
}
