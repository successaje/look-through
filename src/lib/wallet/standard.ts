/**
 * Minimal Wallet Standard client for Solana.
 *
 * Every modern Solana wallet (Phantom, Solflare, Backpack, Seed Vault on
 * Seeker) announces itself through the Wallet Standard window events. Talking
 * to that protocol directly needs no SDK and no web3 library: Jupiter hands
 * us a serialized transaction, the wallet signs the bytes, Jupiter lands it.
 */

export interface StandardAccount {
  address: string;
  publicKey: Uint8Array;
  chains: readonly string[];
  features: readonly string[];
}

export interface StandardWallet {
  name: string;
  icon: string;
  chains: readonly string[];
  accounts: readonly StandardAccount[];
  features: Record<string, unknown>;
}

interface ConnectFeature {
  connect(input?: { silent?: boolean }): Promise<{ accounts: readonly StandardAccount[] }>;
}
interface DisconnectFeature {
  disconnect(): Promise<void>;
}
interface SignTransactionFeature {
  signTransaction(...inputs: { account: StandardAccount; transaction: Uint8Array; chain?: string }[]): Promise<{ signedTransaction: Uint8Array }[]>;
}
interface EventsFeature {
  on(event: "change", listener: (props: { accounts?: readonly StandardAccount[] }) => void): () => void;
}

const SOLANA_MAINNET = "solana:mainnet";

const isSolanaWallet = (w: StandardWallet) =>
  w.chains.some((c) => c.startsWith("solana:")) && "standard:connect" in w.features && "solana:signTransaction" in w.features;

/** Discover wallets. Returns an unsubscribe function. Safe to call before any wallet has loaded. */
export function watchWallets(onChange: (wallets: StandardWallet[]) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const found = new Map<string, StandardWallet>();
  const emit = () => onChange([...found.values()]);

  const register = (...wallets: StandardWallet[]) => {
    for (const w of wallets) if (isSolanaWallet(w)) found.set(w.name, w);
    emit();
    return () => {};
  };
  const api = Object.freeze({ register });

  // Wallets that loaded before us listen for app-ready; wallets that load after us dispatch register-wallet.
  const onRegister = (event: Event) => {
    const callback = (event as CustomEvent<(api: { register: typeof register }) => void>).detail;
    try {
      callback(api);
    } catch {}
  };
  window.addEventListener("wallet-standard:register-wallet", onRegister);
  try {
    window.dispatchEvent(new CustomEvent("wallet-standard:app-ready", { detail: api }));
  } catch {}

  return () => window.removeEventListener("wallet-standard:register-wallet", onRegister);
}

export async function connect(wallet: StandardWallet, silent = false): Promise<StandardAccount | null> {
  const feature = wallet.features["standard:connect"] as ConnectFeature;
  const { accounts } = await feature.connect(silent ? { silent: true } : undefined);
  return accounts.find((a) => a.chains.some((c) => c.startsWith("solana:"))) ?? accounts[0] ?? null;
}

export async function disconnect(wallet: StandardWallet): Promise<void> {
  const feature = wallet.features["standard:disconnect"] as DisconnectFeature | undefined;
  await feature?.disconnect().catch(() => {});
}

export function onAccountChange(wallet: StandardWallet, listener: (account: StandardAccount | null) => void): () => void {
  const feature = wallet.features["standard:events"] as EventsFeature | undefined;
  if (!feature) return () => {};
  return feature.on("change", ({ accounts }) => {
    if (accounts) listener(accounts[0] ?? null);
  });
}

/** Sign a serialized transaction. Returns the signed bytes; never broadcasts. */
export async function signTransaction(wallet: StandardWallet, account: StandardAccount, transaction: Uint8Array): Promise<Uint8Array> {
  const feature = wallet.features["solana:signTransaction"] as SignTransactionFeature;
  const [out] = await feature.signTransaction({ account, transaction, chain: SOLANA_MAINNET });
  return out.signedTransaction;
}

export const fromBase64 = (b64: string): Uint8Array => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
export const toBase64 = (bytes: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
};
