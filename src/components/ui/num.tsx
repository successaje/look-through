"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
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
}: {
  value: number | null | undefined;
  format: (v: number) => string;
  className?: string;
}) {
  const present = value !== null && value !== undefined && Number.isFinite(value);
  const mv = useMotionValue(present ? (value as number) : 0);
  const spring = useSpring(mv, { stiffness: 140, damping: 24, mass: 0.6 });
  const text = useTransform(spring, (v) => format(v));

  useEffect(() => {
    if (present) mv.set(value as number);
  }, [present, value, mv]);

  if (!present) return <span className={cn("num text-faint", className)}>{DASH}</span>;
  return <motion.span className={cn("num", className)}>{text}</motion.span>;
}
