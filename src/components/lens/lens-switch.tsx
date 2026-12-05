"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { LENS_COPY, useLens, type LensChoice } from "@/lib/lens-context";
import { cn } from "@/lib/cn";

const ORDER: LensChoice[] = ["auto", "basic", "diluted", "net"];

/** The one control that changes every look-through figure on the page. */
export function LensSwitch({ className, showBlurb = false }: { className?: string; showBlurb?: boolean }) {
  const { lens, setLens } = useLens();
  const id = useId();
  return (
    <div className={className}>
      <div role="radiogroup" aria-label="Look-through lens" className="inline-flex rounded-full border border-line bg-sunken p-1">
        {ORDER.map((l) => {
          const active = lens === l;
          return (
            <button
              key={l}
              role="radio"
              aria-checked={active}
              title={LENS_COPY[l].blurb}
              onClick={() => setLens(l)}
              className={cn("relative rounded-full px-3 py-1.5 text-[13px] transition-colors", active ? "text-fg" : "text-muted hover:text-fg")}
            >
              {active && (
                <motion.span
                  layoutId={`lens-${id}`}
                  className="absolute inset-0 rounded-full border border-line bg-raised shadow-sm"
                  transition={{ type: "spring", stiffness: 480, damping: 36 }}
                />
              )}
              <span className="relative">{LENS_COPY[l].short}</span>
            </button>
          );
        })}
      </div>
      {showBlurb && <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-muted">{LENS_COPY[lens].blurb}</p>}
    </div>
  );
}
