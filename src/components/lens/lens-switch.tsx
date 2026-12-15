"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { LENS_COPY, useLens, type LensChoice } from "@/lib/lens-context";
import { Tooltip } from "@/components/ui/tooltip";

const ORDER: LensChoice[] = ["auto", "basic", "diluted", "net"];

/** The one control that changes every look-through figure on the page. */
export function LensSwitch({ className, showBlurb = false }: { className?: string; showBlurb?: boolean }) {
  const { lens, setLens } = useLens();
  const id = useId();
  return (
    <div className={className}>
      <div className="flex items-center gap-2.5">
        <span className="text-sm text-muted">Lens</span>
        <div role="radiogroup" aria-label="Look-through lens" className="seg">
          {ORDER.map((l) => {
            const active = lens === l;
            return (
              <Tooltip key={l} content={LENS_COPY[l].blurb} className="!cursor-pointer">
                <button role="radio" aria-checked={active} tabIndex={-1} onClick={() => setLens(l)} className="seg-item">
                  {active && <motion.span layoutId={`lens-${id}`} className="seg-thumb" transition={{ type: "spring", stiffness: 480, damping: 36 }} />}
                  <span className="relative">{LENS_COPY[l].short}</span>
                </button>
              </Tooltip>
            );
          })}
        </div>
      </div>
      {showBlurb && <p className="mt-2.5 max-w-md text-sm leading-relaxed text-muted">{LENS_COPY[lens].blurb}</p>}
    </div>
  );
}
