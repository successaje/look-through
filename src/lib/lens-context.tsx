"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Lens } from "./lookthrough";

/**
 * Which lens the reader has chosen. "auto" means the strictest lens each
 * company has data for, which is the honest default: it never shows a looser
 * number when a stricter one exists.
 */
export type LensChoice = Lens | "auto";

const Ctx = createContext<{ lens: LensChoice; setLens: (l: LensChoice) => void }>({ lens: "auto", setLens: () => {} });
const KEY = "lt.lens";

export function LensProvider({ children }: { children: React.ReactNode }) {
  const [lens, set] = useState<LensChoice>("auto");
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY) as LensChoice | null;
      if (saved && ["auto", "basic", "diluted", "net"].includes(saved)) set(saved);
    } catch {}
  }, []);
  const setLens = useCallback((l: LensChoice) => {
    set(l);
    try {
      localStorage.setItem(KEY, l);
    } catch {}
  }, []);
  return <Ctx.Provider value={{ lens, setLens }}>{children}</Ctx.Provider>;
}

export const useLens = () => useContext(Ctx);

export const LENS_COPY: Record<LensChoice, { label: string; short: string; blurb: string }> = {
  auto: { label: "Strictest available", short: "Strictest", blurb: "The most conservative lens each company has data for." },
  basic: { label: "Basic", short: "Basic", blurb: "Crypto held, divided by the shares that exist today. Ignores debt and future dilution." },
  diluted: { label: "Fully diluted", short: "Diluted", blurb: "Same crypto, divided by every share that can exist once warrants and convertibles are exercised." },
  net: { label: "After debt", short: "After debt", blurb: "Crypto plus cash, minus debt and preferred stock that rank ahead of you, per fully diluted share." },
};
