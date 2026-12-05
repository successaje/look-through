/** Number formatting. One place, so every figure in the product reads the same way. */

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd4 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 4, maximumFractionDigits: 4 });

export const DASH = "—";

export function usd(v: number | null | undefined, opts: { precise?: boolean } = {}): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const abs = Math.abs(v);
  if (opts.precise && abs < 1) return usd4.format(v);
  if (abs >= 10_000) return usd0.format(v);
  return usd2.format(v);
}

export function usdCompact(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const abs = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(abs >= 1e10 ? 1 : 2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(abs >= 1e8 ? 0 : 1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(abs >= 1e5 ? 0 : 1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function compact(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${(v / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${(v / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(digits)}K`;
  return v.toFixed(abs < 10 ? 2 : 0);
}

export function amount(v: number | null | undefined, maxDigits = 0): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: maxDigits }).format(v);
}

/** Signed percentage from a ratio: -0.43 -> "−43.0%". Uses a true minus sign. */
export function pct(v: number | null | undefined, digits = 1): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  const p = v * 100;
  const sign = p > 0 ? "+" : p < 0 ? "−" : "";
  return `${sign}${Math.abs(p).toFixed(digits)}%`;
}

/** Signed percentage from a value already in percentage points. */
export function pctPoints(v: number | null | undefined, digits = 1): string {
  return v === null || v === undefined ? DASH : pct(v / 100, digits);
}

/** Look-through multiple as cents on the dollar: 0.57 -> "$0.57". */
export function perDollar(multiple: number | null | undefined): string {
  if (multiple === null || multiple === undefined || !Number.isFinite(multiple)) return DASH;
  return multiple >= 100 ? `$${Math.round(multiple).toLocaleString("en-US")}` : `$${multiple.toFixed(2)}`;
}

export function multipleX(multiple: number | null | undefined): string {
  if (multiple === null || multiple === undefined || !Number.isFinite(multiple)) return DASH;
  return `${multiple.toFixed(2)}×`;
}

export function shortDate(iso: string | number | null | undefined): string {
  if (iso === null || iso === undefined) return DASH;
  return new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function timeAgo(iso: string | number | null | undefined, now = Date.now()): string {
  if (iso === null || iso === undefined) return DASH;
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

export function shortAddress(a: string, n = 4): string {
  return a.length <= n * 2 + 1 ? a : `${a.slice(0, n)}…${a.slice(-n)}`;
}
