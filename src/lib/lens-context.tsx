"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import type { Lens } from "./lookthrough";

/**
 * Which lens the reader has chosen. "auto" means the strictest lens each
 * company has data for, which is the honest default: it never shows a looser
 * number when a stricter one exists.
 */
export type LensChoice = Lens | "auto";

const Ctx = createContext<{ lens: LensChoice; setLens: (l: LensChoice) => void }>({ lens: "auto", setLens: () => {} });
const KEY = "lt.lens";
const EVENT = "lt:lens";
const VALID: readonly string[] = ["auto", "basic", "diluted", "net"];

// The saved choice lives in localStorage, which React reads as an external
// store. That keeps server and first client render identical ("auto") and
// keeps every tab and component in step without an effect.
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}
function read(): LensChoice {
  try {
    const saved = localStorage.getItem(KEY);
    return saved && VALID.includes(saved) ? (saved as LensChoice) : "auto";
  } catch {
    return "auto";
  }
}

export function LensProvider({ children }: { children: React.ReactNode }) {
  const lens = useSyncExternalStore(subscribe, read, () => "auto" as LensChoice);
  const setLens = useCallback((l: LensChoice) => {
    try {
      localStorage.setItem(KEY, l);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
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
