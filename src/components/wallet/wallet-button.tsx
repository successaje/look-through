"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, LogOut, Wallet } from "lucide-react";
import { useWallet } from "@/lib/wallet/context";
import { shortAddress } from "@/lib/format";
import { cn } from "@/lib/cn";

export function WalletButton({ className }: { className?: string }) {
  const { wallet, address, connecting, openPicker, disconnect } = useWallet();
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
        onClick={() => (address ? setOpen((o) => !o) : openPicker())}
        aria-haspopup={address ? "menu" : "dialog"}
        aria-label={address ? "Wallet menu" : "Connect a wallet"}
        aria-expanded={open}
        className={cn("btn", address ? "btn-secondary" : "btn-primary", "px-3 sm:px-4")}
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
        {open && address && wallet && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-12 z-50 w-72 origin-top-right rounded-xl border border-line bg-raised p-2 shadow-pop"
          >
                <div className="px-3 pb-2 pt-2.5">
                  <p className="label">Connected with {wallet.name}</p>
                  <p className="num mt-1.5 break-all text-xs text-muted">{address}</p>
                </div>
                <button role="menuitem" onClick={copy} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg hover:bg-sunken">
                  {copied ? <Check className="size-4 text-discount" /> : <Copy className="size-4 text-muted" />}
                  {copied ? "Copied" : "Copy address"}
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    void disconnect();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-fg hover:bg-sunken"
                >
                  <LogOut className="size-4 text-muted" />
                  Disconnect
                </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
