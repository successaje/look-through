"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { DASH } from "@/lib/format";

/**
 * A figure that glides to its new value instead of snapping. Live data changes
 * every few seconds; the eye should be able to follow which way it moved.
 */
export function Num({
  value,
  format,
  className,
  flash = false,
}: {
  value: number | null | undefined;
  format: (v: number) => string;
  className?: string;
  /** Briefly tint the figure green or red when it ticks up or down. For prices. */
  flash?: boolean;
}) {
  const present = value !== null && value !== undefined && Number.isFinite(value);
  const mv = useMotionValue(present ? (value as number) : 0);
  const spring = useSpring(mv, { stiffness: 140, damping: 24, mass: 0.6 });
  const text = useTransform(spring, (v) => format(v));

  const el = useRef<HTMLSpanElement>(null);
  const prev = useRef<number | null>(null);

  useEffect(() => {
    if (!present) return;
    const next = value as number;
    mv.set(next);
    const before = prev.current;
    prev.current = next;
    if (!flash || before === null || before === next || !el.current?.animate) return;
    el.current.animate([{ color: next > before ? "var(--discount)" : "var(--premium)" }, {}], { duration: 1100, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [present, value, mv, flash]);

  if (!present) return <span className={cn("num text-faint", className)}>{DASH}</span>;
  return (
    <motion.span ref={el} className={cn("num", className)}>
      {text}
    </motion.span>
  );
}
