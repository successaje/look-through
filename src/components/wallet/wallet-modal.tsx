"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Loader2, ShieldCheck, X } from "lucide-react";
import { useWallet } from "@/lib/wallet/context";
import { KNOWN_WALLETS, type StandardWallet } from "@/lib/wallet/standard";
import { useMounted } from "@/lib/hooks";

const norm = (name: string) => name.toLowerCase().replace(/\s*wallet$/, "").trim();

/**
 * The wallet picker. Wallets found in this browser come first and connect on
 * click; the well-known ones that are missing are still listed, with a way to
 * get them, so the list never looks empty or unfamiliar.
 */
export function WalletModal() {
  const { wallets, pickerOpen, closePicker, connect, error, clearError, cancelConnect } = useWallet();
  const mounted = useMounted();
  const [pending, setPending] = useState<string | null>(null);
  // Some wallets open their approval window slowly, or not at all. After a while, say where to look.
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const id = setTimeout(() => setSlow(true), 8000);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [pending]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closePicker();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [pickerOpen, closePicker]);

  if (!mounted) return null;

  // Well-known wallets first, in a fixed order, then anything else the browser offers.
  const rank = (w: StandardWallet) => {
    const i = KNOWN_WALLETS.findIndex((k) => norm(k.name) === norm(w.name));
    return i === -1 ? KNOWN_WALLETS.length : i;
  };
  const detected = [...wallets].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const missing = KNOWN_WALLETS.filter((k) => !wallets.some((w) => norm(w.name) === norm(k.name)));
  const touch = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const pick = async (w: StandardWallet) => {
    setPending(w.name);
    const ok = await connect(w);
    // Only clear the spinner if this is still the wallet being waited on.
    setPending((p) => (p === w.name ? null : p));
    if (ok) closePicker();
  };

  const cancel = () => {
    setPending(null);
    cancelConnect();
  };

  const close = () => {
    cancel();
    clearError();
    closePicker();
  };

  return createPortal(
    <AnimatePresence>
      {pickerOpen && (
        <motion.div className="fixed inset-0 z-[100] grid place-items-end sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={close} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-modal-title"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[88dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-raised p-5 shadow-pop sm:max-w-[420px] sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="wallet-modal-title" className="text-lg font-semibold tracking-[-0.02em] text-fg">Connect a wallet</h2>
                <p className="mt-1 text-sm text-muted">Choose a Solana wallet to check your holdings and trade.</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className="btn btn-ghost btn-icon -mr-2 -mt-2 shrink-0">
                <X className="size-4" />
              </button>
            </div>

            {detected.length > 0 && (
              <>
                <p className="label mt-5">Found in this browser</p>
                <ul className="mt-2 space-y-1.5">
                  {detected.map((w) => (
                    <li key={w.name}>
                      <button type="button" autoFocus={w === detected[0]} disabled={pending === w.name} onClick={() => pick(w)} className="flex w-full items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-left transition-colors hover:border-line-strong hover:bg-sunken disabled:cursor-default">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={w.icon} alt="" className="size-8 rounded-lg" />
                        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-fg">{w.name}</span>
                        {pending === w.name ? (
                          <span className="flex items-center gap-1.5 text-xs text-muted">
                            <Loader2 className="size-3.5 animate-spin" /> Approve in wallet
                          </span>
                        ) : (
                          <span className="rounded-full bg-discount-soft px-2 py-0.5 text-xs font-medium text-discount">Detected</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {pending && slow && !error && (
              <div className="mt-3 flex items-start justify-between gap-3 rounded-lg bg-sunken px-3 py-2.5 text-sm leading-relaxed text-muted">
                <p>
                  Still waiting for {pending}. If no window opened, click the {pending} icon in your browser toolbar, unlock it and approve the request.
                </p>
                <button type="button" onClick={cancel} className="shrink-0 font-medium text-fg underline underline-offset-2">
                  Cancel
                </button>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-3 rounded-lg bg-premium-soft px-3 py-2.5 text-sm leading-relaxed text-premium">
                {error}
              </p>
            )}

            {missing.length > 0 && (
              <>
                <p className="label mt-5">{detected.length > 0 ? "More wallets" : touch ? "Open in a wallet app" : "Get a Solana wallet"}</p>
                {detected.length === 0 && (
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {touch ? "Phone browsers cannot reach a wallet directly. Open this page inside your wallet app instead." : "No Solana wallet was found in this browser. Install one, then reload this page."}
                  </p>
                )}
                <ul className="mt-2 space-y-1.5">
                  {missing.map((k) => {
                    const href = touch && k.deepLink ? k.deepLink(window.location.href, window.location.origin) : k.install;
                    return (
                      <li key={k.name}>
                        <a href={href} target="_blank" rel="noreferrer" className="flex w-full items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-line-strong hover:bg-sunken">
                          {k.icon ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={k.icon} alt="" className="size-8 rounded-lg" />
                          ) : (
                            <span className="grid size-8 place-items-center rounded-lg text-sm font-semibold text-white" style={{ background: k.color }} aria-hidden>
                              {k.name[0]}
                            </span>
                          )}
                          <span className="min-w-0 flex-1 text-[15px] font-medium text-fg">{k.name}</span>
                          <span className="flex items-center gap-1 text-xs text-muted">
                            {touch && k.deepLink ? "Open in app" : "Install"} <ArrowUpRight className="size-3.5" />
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            <p className="mt-5 flex gap-2.5 border-t border-line pt-4 text-xs leading-relaxed text-faint">
              <ShieldCheck className="mt-px size-4 shrink-0" />
              Connecting only shares your public address. Nothing moves until you approve a transaction in your wallet, and you can explore everything without connecting.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
