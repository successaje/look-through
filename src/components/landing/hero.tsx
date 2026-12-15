"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useBoard } from "@/lib/hooks";
import { usdCompact } from "@/lib/format";
import { BoardSkeleton, BoardTable } from "@/components/board/board-table";
import { Num } from "@/components/ui/num";

/** Stagger index for the CSS entrance animation. */
const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

export function Hero() {
  const { data } = useBoard();
  const total = data?.rows.reduce((s, r) => s + r.cryptoValueUsd, 0) ?? null;
  const live = data ? data.rows.filter((r) => r.primaryToken >= 0).length : null;
  const tokens = data ? data.rows.reduce((s, r) => s + r.tokens.length, 0) : null;

  // The product frame starts tipped back and settles flat as the page scrolls, like a screen being set down in front of you.
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const eased = useSpring(scrollY, { stiffness: 120, damping: 30, mass: 0.4 });
  const rotateX = useTransform(eased, [0, 420], [reduce ? 0 : 9, 0]);
  const scale = useTransform(eased, [0, 420], [reduce ? 1 : 0.965, 1]);

  return (
    <section className="relative overflow-hidden">
      {/* A soft wash of the brand colour behind the product, nothing more. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[640px]" style={{ background: "radial-gradient(60% 55% at 50% 0%, var(--lens-soft), transparent 70%)" }} aria-hidden />
      <div className="dot-field pointer-events-none absolute inset-x-0 top-0 h-[640px]" aria-hidden />

      <div className="relative mx-auto max-w-[1200px] px-4 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="rise inline-flex items-center gap-2 rounded-full border border-line bg-raised px-3 py-1 text-[13px] font-medium text-muted" style={rise(0)}>
            <span className="size-1.5 rounded-full bg-discount" />
            Live on Solana · Data by CoinGecko API
          </p>
          <h1 className="rise display mt-6 text-[2.5rem] sm:text-[3.5rem] lg:text-[4rem]" style={rise(1)}>
            Know what a crypto treasury share is <em>really worth.</em>
          </h1>
          <p className="rise mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted" style={rise(2)}>
            Public companies hold billions in SOL, BTC and ETH, and their shares trade on Solana around the clock. Look-Through shows what each share is backed by, what ranks ahead of you, and what you could actually sell it for.
          </p>
          <div className="rise mt-9 flex flex-wrap items-center justify-center gap-3" style={rise(3)}>
            <Link href="/board" className="btn btn-lg btn-primary group">
              Open the board
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/methodology" className="btn btn-lg btn-secondary">
              How it&apos;s calculated
            </Link>
          </div>
        </div>

        {/* The product itself, live. */}
        <div className="rise mt-14 sm:mt-20" style={{ ...rise(4), perspective: 1600 }}>
          <motion.div style={{ rotateX, scale, transformOrigin: "50% 0%" }} className="overflow-hidden rounded-xl border border-line bg-raised shadow-frame">
            <div className="flex items-center gap-3 border-b border-line bg-sunken px-4 py-3">
              <span className="flex gap-1.5" aria-hidden>
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
                <span className="size-2.5 rounded-full bg-line-strong" />
              </span>
              <span className="text-[13px] font-medium text-muted">The board</span>
              <span className="ml-auto inline-flex items-center gap-1.5 text-[13px] text-faint">
                <span className="size-1.5 rounded-full bg-discount animate-pulse-dot text-discount" />
                Live
              </span>
            </div>
            <div className="p-2 sm:p-3">{data ? <BoardTable board={data} rows={data.rows} limit={6} /> : <BoardSkeleton rows={6} />}</div>
          </motion.div>
        </div>

        <dl className="mt-10 grid grid-cols-1 divide-y divide-line rounded-xl border border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Stat label="Crypto behind these shares" value={total} format={usdCompact} />
          <Stat label="Treasury companies tracked" value={data?.rows.length ?? null} format={(v) => v.toFixed(0)} />
          <Stat label="Tokenized shares, with a live market" value={tokens} format={(v) => v.toFixed(0)} suffix={live !== null ? ` / ${live}` : ""} />
        </dl>
      </div>
    </section>
  );
}

function Stat({ label, value, format, suffix = "" }: { label: string; value: number | null; format: (v: number) => string; suffix?: string }) {
  return (
    <div className="px-6 py-5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1.5 text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-fg">
        <Num value={value} format={format} />
        {value !== null && suffix && <span className="num text-faint">{suffix}</span>}
      </dd>
    </div>
  );
}
