import { cn } from "@/lib/cn";

/** The mark: a lens over a share. The inner disc is what sits behind the paper. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn("size-6", className)}>
      <rect width="24" height="24" rx="6" fill="var(--fg)" />
      <circle cx="12" cy="12" r="6.25" stroke="var(--bg)" strokeWidth="1.6" />
      <circle cx="13.3" cy="10.7" r="2.6" fill="var(--lens)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-fg", className)}>
      <LogoMark />
      <span className="text-[1.0625rem] font-semibold leading-none tracking-[-0.025em]">Look-Through</span>
    </span>
  );
}
