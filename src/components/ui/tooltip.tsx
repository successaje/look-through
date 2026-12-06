"use client";

import { useCallback, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

interface Pos {
  x: number;
  y: number;
  below: boolean;
}

/**
 * A tooltip that opens on hover and on keyboard focus, and is rendered in a
 * portal so it is never clipped by a scrolling table or a card's rounded corner.
 */
export function Tooltip({ content, children, className, width = 260 }: { content: React.ReactNode; children: React.ReactNode; className?: string; width?: number }) {
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<Pos | null>(null);

  const open = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const half = width / 2;
    const x = Math.min(Math.max(r.left + r.width / 2, half + 8), window.innerWidth - half - 8);
    const below = r.top < 120;
    setPos({ x, y: below ? r.bottom + 8 : r.top - 8, below });
  }, [width]);
  const close = useCallback(() => setPos(null), []);

  return (
    <>
      <span
        ref={ref}
        className={cn("relative z-[1] inline-flex cursor-help items-center", className)}
        onPointerEnter={open}
        onPointerLeave={close}
        onFocus={open}
        onBlur={close}
        aria-describedby={pos ? id : undefined}
        tabIndex={0}
      >
        {children}
      </span>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {pos && (
              <motion.span
                id={id}
                role="tooltip"
                initial={{ opacity: 0, y: pos.below ? -4 : 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none fixed z-[70] block rounded-xl border border-line-strong bg-raised px-3 py-2.5 text-[12.5px] font-normal normal-case leading-relaxed tracking-normal text-muted shadow-card"
                style={{ left: pos.x, top: pos.y, width, translateX: "-50%", translateY: pos.below ? "0%" : "-100%", fontFamily: "var(--font-sans)" }}
              >
                {content}
              </motion.span>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

/** A small "i" that explains the term beside it. */
export function Hint({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Tooltip content={children} className={className}>
      <Info className="size-3.5 text-faint transition-colors hover:text-fg" strokeWidth={1.8} aria-label="More information" />
    </Tooltip>
  );
}
