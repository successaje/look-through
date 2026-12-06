"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Loader2, ShieldAlert } from "lucide-react";
import type { CompanyRow, TokenView } from "@/lib/types";
import { useDebounced, useQuote } from "@/lib/hooks";
import { useWallet } from "@/lib/wallet/context";
import { fromBase64, toBase64 } from "@/lib/wallet/standard";
import { amount, pctPoints, usd } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ISSUER } from "@/components/ui/bits";

type Side = "buy" | "sell";
type Phase = { s: "idle" } | { s: "building" } | { s: "signing" } | { s: "sending" } | { s: "done"; signature: string } | { s: "error"; message: string };

/**
 * Trade through Jupiter. The server builds an unsigned swap; the wallet shows
 * it; only the user's signature makes it real. Look-Through never holds funds.
 */
export function TradePanel({ row, token }: { row: CompanyRow; token: TokenView }) {
  const { address, sign, wallets, connect, connecting } = useWallet();
  const [side, setSide] = useState<Side>("buy");
  const [raw, setRaw] = useState("250");
  const [ack, setAck] = useState(false);
  const [phase, setPhase] = useState<Phase>({ s: "idle" });

  const value = Math.max(0, Number(raw) || 0);
  const debounced = useDebounced(value, 450);
  const { data: quote, isFetching } = useQuote(debounced > 0 ? { mint: token.mint, side, amount: debounced, decimals: token.decimals } : null);
  // Measured against the mid price ourselves, so buys and sells read the same way: negative is worse for you.
  const mid = token.price ?? 0;
  const impact = quote?.ok && mid > 0 && quote.price > 0 ? (side === "buy" ? mid / quote.price - 1 : quote.price / mid - 1) * 100 : null;
  const heavy = impact !== null && impact < -3;
  const busy = phase.s === "building" || phase.s === "signing" || phase.s === "sending";

  const submit = async () => {
    if (!address || token.decimals === null) return;
    try {
      setPhase({ s: "building" });
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mint: token.mint, side, amount: value, decimals: token.decimals, taker: address }),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? "Could not build the trade.");

      setPhase({ s: "signing" });
      const signed = await sign(fromBase64(order.transaction));

      setPhase({ s: "sending" });
      const sent = await fetch("/api/execute", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ signedTransaction: toBase64(signed), requestId: order.requestId }),
      }).then((r) => r.json());
      if (sent.status !== "Success" || !sent.signature) throw new Error(sent.error ?? "The trade did not land. Nothing was spent beyond network fees.");
      setPhase({ s: "done", signature: sent.signature });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong.";
      setPhase({ s: "error", message: /reject|denied|cancel/i.test(message) ? "You cancelled the request in your wallet." : message });
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-medium text-fg">Trade {token.symbol}</h3>
        <span className="text-xs text-faint">via Jupiter</span>
      </div>

      <div role="tablist" className="mt-4 grid grid-cols-2 rounded-full border border-line bg-sunken p-1">
        {(["buy", "sell"] as const).map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={side === s}
            onClick={() => {
              setSide(s);
              setRaw(s === "buy" ? "250" : "100");
              setPhase({ s: "idle" });
            }}
            className={cn("rounded-full py-1.5 text-sm capitalize transition-colors", side === s ? "bg-raised text-fg shadow-sm" : "text-muted hover:text-fg")}
          >
            {s}
          </button>
        ))}
      </div>

      <label className="mt-4 block">
        <span className="text-xs text-faint">{side === "buy" ? "You pay" : "You sell"}</span>
        <span className="mt-1.5 flex items-center rounded-xl border border-line bg-sunken px-3.5 focus-within:border-lens">
          <input
            inputMode="decimal"
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value.replace(/[^0-9.]/g, ""));
              setPhase({ s: "idle" });
            }}
            className="num h-12 w-full bg-transparent text-xl text-fg !outline-none"
            aria-label={side === "buy" ? "Amount in USDC" : `Amount in ${token.symbol}`}
          />
          <span className="num text-sm text-muted">{side === "buy" ? "USDC" : token.symbol}</span>
        </span>
      </label>

      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">You receive</dt>
          <dd className="num text-fg">
            {isFetching && !quote ? <span className="skeleton inline-block h-4 w-24" /> : quote?.ok ? (side === "buy" ? `${amount(quote.tokens, 4)} ${token.symbol}` : usd(quote.usd)) : "—"}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Price per token</dt>
          <dd className="num text-fg">{quote?.ok ? usd(quote.price, { precise: true }) : "—"}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Against mid price</dt>
          <dd className={cn("num", impact === null ? "text-faint" : heavy ? "text-premium" : "text-muted")}>{impact === null ? "—" : pctPoints(impact, 2)}</dd>
        </div>
      </dl>

      {quote && !quote.ok && value > 0 && <p className="mt-3 rounded-lg bg-premium-soft px-3 py-2 text-xs text-premium">{quote.error}</p>}
      {heavy && <p className="mt-3 rounded-lg bg-caution-soft px-3 py-2 text-xs leading-relaxed text-caution">This size moves the price a lot. Consider a smaller trade.</p>}

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl border border-line p-3 text-xs leading-relaxed text-muted has-[:checked]:border-line-strong">
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-3.5 shrink-0 accent-[var(--lens)]" />
        <span>
          <ShieldAlert className="mr-1 inline size-3.5 -translate-y-px text-caution" />
          I have checked that I am allowed to hold {token.symbol}. {ISSUER[token.issuer].label} restricts who may buy; most issuers exclude US persons. A share of {row.name} cannot be redeemed for its crypto.
        </span>
      </label>

      <div className="mt-4">
        {!address ? (
          wallets.length > 0 ? (
            <button type="button" disabled={connecting} onClick={() => connect(wallets[0])} className="h-11 w-full rounded-full bg-fg text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:opacity-50">
              {connecting ? "Connecting…" : `Connect ${wallets[0].name}`}
            </button>
          ) : (
            <p className="rounded-full border border-dashed border-line-strong py-2.5 text-center text-xs text-muted">Install a Solana wallet to trade</p>
          )
        ) : (
          <button
            type="button"
            disabled={!ack || !quote?.ok || busy || value <= 0}
            onClick={submit}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-fg text-sm font-medium text-bg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy && <Loader2 className="size-4 animate-spin" />}
            {phase.s === "building" ? "Building trade…" : phase.s === "signing" ? "Approve in your wallet" : phase.s === "sending" ? "Sending…" : `Review ${side} in wallet`}
          </button>
        )}
      </div>

      <AnimatePresence>
        {phase.s === "done" && (
          <motion.a
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            href={`https://solscan.io/tx/${phase.signature}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center justify-between rounded-lg bg-discount-soft px-3 py-2 text-xs text-discount"
          >
            <span className="flex items-center gap-1.5">
              <Check className="size-3.5" /> Trade confirmed
            </span>
            <span className="flex items-center gap-1">
              View transaction <ArrowUpRight className="size-3" />
            </span>
          </motion.a>
        )}
        {phase.s === "error" && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-lg bg-premium-soft px-3 py-2 text-xs leading-relaxed text-premium">
            {phase.message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
