"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/cn";

/**
 * The picture of a look-through multiple.
 *
 * The track is priced in dollars of backing. A tick marks $1.00: the point
 * where you pay exactly what the share is backed by. The fill is what you
 * actually pay. Short of the tick is a discount; past it, a premium.
 */
export function DollarMeter({
  multiple,
  className,
  size = "md",
  animateKey,
}: {
  multiple: number | null;
  className?: string;
  size?: "sm" | "md" | "lg";
  animateKey?: string;
}) {
  const DOMAIN = 2; // track spans $0.00 to $2.00, so $1.00 sits dead centre
  const clamped = multiple === null ? 0 : Math.min(Math.max(multiple, 0), DOMAIN);
  const over = multiple !== null && multiple > DOMAIN;
  const discount = multiple !== null && multiple < 1;
  const h = size === "lg" ? "h-3.5" : size === "md" ? "h-2" : "h-1.5";

  return (
    <div className={cn("relative w-full", className)} aria-hidden>
      <div className={cn("relative w-full overflow-hidden rounded-full bg-fg/[0.07]", h)}>
        {multiple !== null && (
          <motion.div
            key={animateKey}
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: discount ? "var(--discount)" : "var(--premium)" }}
            initial={{ width: 0 }}
            animate={{ width: `${(clamped / DOMAIN) * 100}%` }}
            transition={{ type: "spring", stiffness: 90, damping: 20, mass: 0.9 }}
          />
        )}
        {multiple === null && <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--line-strong)_5px_6px)]" />}
      </div>
      {/* The $1.00 tick */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[220%] w-px -translate-x-1/2 -translate-y-1/2 bg-fg/50" />
      {over && <span className="absolute -right-3 top-1/2 -translate-y-1/2 text-[10px] text-premium">›</span>}
    </div>
  );
}
