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

const isSolanaAccount = (a: StandardAccount) => a.chains.some((c) => c.startsWith("solana:"));

export async function connect(wallet: StandardWallet, silent = false): Promise<StandardAccount | null> {
  const feature = wallet.features["standard:connect"] as ConnectFeature;
  const result = await feature.connect(silent ? { silent: true } : undefined);
  // Some wallets answer with an empty list and expose the approved accounts on the wallet itself,
  // and wallets that serve several chains can list a non-Solana account first.
  const accounts = [...(result?.accounts ?? []), ...wallet.accounts];
  return accounts.find(isSolanaAccount) ?? null;
}

export async function disconnect(wallet: StandardWallet): Promise<void> {
  const feature = wallet.features["standard:disconnect"] as DisconnectFeature | undefined;
  await feature?.disconnect().catch(() => {});
}

export function onAccountChange(wallet: StandardWallet, listener: (account: StandardAccount | null) => void): () => void {
  const feature = wallet.features["standard:events"] as EventsFeature | undefined;
  if (!feature) return () => {};
  return feature.on("change", ({ accounts }) => {
    if (accounts) listener(accounts.find(isSolanaAccount) ?? null);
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

/** Wallets worth offering even when they are not installed, most used first. */
export const KNOWN_WALLETS: { name: string; color: string; icon?: string; install: string; deepLink?: (url: string, origin: string) => string }[] = [
  { name: "Phantom", color: "#ab9ff2", icon: "/wallets/phantom.svg", install: "https://phantom.com/download", deepLink: (url, origin) => `https://phantom.app/ul/browse/${encodeURIComponent(url)}?ref=${encodeURIComponent(origin)}` },
  { name: "Solflare", color: "#fc7227", icon: "/wallets/solflare.svg", install: "https://solflare.com/download", deepLink: (url, origin) => `https://solflare.com/ul/v1/browse/${encodeURIComponent(url)}?ref=${encodeURIComponent(origin)}` },
  { name: "Backpack", color: "#e33e3f", install: "https://backpack.app/download" },
];

/** Turn whatever a wallet threw into one plain sentence. */
export function connectError(e: unknown, walletName: string): string {
  const raw = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "";
  const code = typeof e === "object" && e && "code" in e ? (e as { code: unknown }).code : null;
  if (code === 4001 || /reject|denied|declin|cancel|closed/i.test(raw)) return `The request was declined in ${walletName}.`;
  if (/locked|unlock/i.test(raw)) return `${walletName} is locked. Unlock it and try again.`;
  if (/no (solana )?account/i.test(raw)) return raw;
  return raw ? `${walletName} could not connect: ${raw}` : `${walletName} could not connect. Open the wallet, unlock it and try again.`;
}
