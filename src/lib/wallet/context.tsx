"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { connectError, connect as stdConnect, disconnect as stdDisconnect, onAccountChange, signTransaction, watchWallets, type StandardAccount, type StandardWallet } from "./standard";

interface WalletState {
  wallets: StandardWallet[];
  wallet: StandardWallet | null;
  address: string | null;
  connecting: boolean;
  error: string | null;
  /** Resolves true once an account is connected. */
  connect: (wallet: StandardWallet) => Promise<boolean>;
  clearError: () => void;
  /** Stop waiting on a wallet that has not answered. A late answer from it is ignored. */
  cancelConnect: () => void;
  /** The wallet picker dialog. */
  pickerOpen: boolean;
  openPicker: () => void;
  closePicker: () => void;
  disconnect: () => Promise<void>;
  sign: (transaction: Uint8Array) => Promise<Uint8Array>;
}

const Ctx = createContext<WalletState | null>(null);
const LAST = "lt.wallet";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [wallets, setWallets] = useState<StandardWallet[]>([]);
  const [wallet, setWallet] = useState<StandardWallet | null>(null);
  const [account, setAccount] = useState<StandardAccount | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const triedSilent = useRef(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const openPicker = useCallback(() => {
    setError(null);
    setPickerOpen(true);
  }, []);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  useEffect(() => watchWallets(setWallets), []);

  // Reconnect quietly to the wallet used last time, if it still trusts this site.
  useEffect(() => {
    if (triedSilent.current || wallet || wallets.length === 0) return;
    let last: string | null = null;
    try {
      last = localStorage.getItem(LAST);
    } catch {}
    const w = wallets.find((x) => x.name === last);
    if (!w) return;
    triedSilent.current = true;
    stdConnect(w, true)
      .then((a) => {
        if (a) {
          setWallet(w);
          setAccount(a);
        }
      })
      .catch(() => {});
  }, [wallets, wallet]);

  useEffect(() => {
    if (!wallet) return;
    return onAccountChange(wallet, (a) => setAccount(a));
  }, [wallet]);

  const attempt = useRef(0);
  const cancelConnect = useCallback(() => {
    attempt.current++;
    setConnecting(false);
  }, []);

  const connect = useCallback(async (w: StandardWallet) => {
    const mine = ++attempt.current;
    setConnecting(true);
    setError(null);
    try {
      const a = await stdConnect(w);
      if (mine !== attempt.current) return false;
      if (!a) throw new Error(`No Solana account was shared. In ${w.name}, add or enable a Solana account and try again.`);
      setWallet(w);
      setAccount(a);
      try {
        localStorage.setItem(LAST, w.name);
      } catch {}
      return true;
    } catch (e) {
      if (mine === attempt.current) setError(connectError(e, w.name));
      return false;
    } finally {
      if (mine === attempt.current) setConnecting(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const disconnect = useCallback(async () => {
    if (wallet) await stdDisconnect(wallet);
    setWallet(null);
    setAccount(null);
    try {
      localStorage.removeItem(LAST);
    } catch {}
  }, [wallet]);

  const sign = useCallback(
    async (tx: Uint8Array) => {
      if (!wallet || !account) throw new Error("Connect a wallet first.");
      return signTransaction(wallet, account, tx);
    },
    [wallet, account],
  );

  const value = useMemo<WalletState>(
    () => ({ wallets, wallet, address: account?.address ?? null, connecting, error, connect, clearError, cancelConnect, pickerOpen, openPicker, closePicker, disconnect, sign }),
    [wallets, wallet, account, connecting, error, connect, clearError, cancelConnect, pickerOpen, openPicker, closePicker, disconnect, sign],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWallet(): WalletState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWallet must be used inside WalletProvider");
  return v;
}
