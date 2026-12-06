"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, LogOut, Wallet } from "lucide-react";
import { useWallet } from "@/lib/wallet/context";
import { shortAddress } from "@/lib/format";
import { cn } from "@/lib/cn";

export function WalletButton({ className }: { className?: string }) {
  const { wallets, wallet, address, connecting, error, connect, disconnect } = useWallet();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copy = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-label={address ? "Wallet menu" : "Connect a wallet"}
        aria-expanded={open}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-full px-2.5 text-sm font-medium transition-colors sm:px-3.5",
          address ? "border border-line text-fg hover:border-line-strong" : "bg-fg text-bg hover:opacity-90",
        )}
      >
        {address && wallet ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={wallet.icon} alt="" className="size-4 rounded-sm" />
            <span className="num text-[13px]">{shortAddress(address)}</span>
          </>
        ) : (
          <>
            <Wallet className="size-4" />
            <span className="hidden sm:inline">{connecting ? "Connecting…" : "Connect"}</span>
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="card absolute right-0 top-11 z-50 w-72 origin-top-right p-2"
          >
            {address && wallet ? (
              <>
                <div className="px-3 pb-2 pt-2.5">
                  <p className="eyebrow">Connected with {wallet.name}</p>
                  <p className="num mt-1.5 break-all text-xs text-muted">{address}</p>
                </div>
                <button role="menuitem" onClick={copy} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg hover:bg-fg/5">
                  {copied ? <Check className="size-4 text-discount" /> : <Copy className="size-4 text-muted" />}
                  {copied ? "Copied" : "Copy address"}
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    void disconnect();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg hover:bg-fg/5"
                >
                  <LogOut className="size-4 text-muted" />
                  Disconnect
                </button>
              </>
            ) : (
              <>
                <p className="eyebrow px-3 pb-2 pt-2.5">Choose a Solana wallet</p>
                {wallets.length === 0 && (
                  <p className="px-3 pb-3 text-sm leading-relaxed text-muted">
                    No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, then reload. You can still explore everything without one.
                  </p>
                )}
                {wallets.map((w) => (
                  <button
                    key={w.name}
                    role="menuitem"
                    onClick={async () => {
                      await connect(w);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-fg hover:bg-fg/5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.icon} alt="" className="size-6 rounded-md" />
                    {w.name}
                  </button>
                ))}
                {error && <p className="px-3 pb-2 pt-1 text-xs text-premium">{error}</p>}
                <p className="border-t border-line px-3 pb-1.5 pt-2.5 text-[11px] leading-relaxed text-faint">
                  Connecting only shares your public address. Nothing moves until you approve a transaction in your wallet.
                </p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
