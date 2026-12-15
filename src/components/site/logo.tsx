import { cn } from "@/lib/cn";

/**
 * The mark: a share certificate seen through a lens. The outer ring is the
 * lens; the offset inner disc is what sits behind the paper.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn("size-6", className)}>
      <circle cx="12" cy="12" r="9.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="13.6" cy="10.4" r="4.4" fill="var(--lens)" />
      <path d="M5.2 15.5c2.4 1.2 4.4 1.6 6.8 1.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-fg", className)}>
      <LogoMark />
      <span className="text-[1.05rem] font-semibold leading-none tracking-[-0.03em]">Look-Through</span>
    </span>
  );
}
