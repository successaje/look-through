"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Board, CompanyDetail, CompanyRow, LensView, QuoteView, TokenView } from "./types";
import type { Lens } from "./lookthrough";
import type { LensChoice } from "./lens-context";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status})`);
  return body as T;
}

/**
 * Live data is never part of the server-rendered shell. If a cached answer is
 * already in memory when a page hydrates, using it on the first render would
 * disagree with the server's markup, so every query reports "loading" until
 * hydration is done and only then reveals what it has.
 */
function useHydrated<T extends { data: unknown; isLoading: boolean }>(q: T): T {
  const mounted = useMounted();
  return mounted ? q : { ...q, data: undefined, isLoading: true };
}

export const useBoard = () =>
  useHydrated(useQuery({ queryKey: ["board"], queryFn: () => getJson<Board>("/api/board"), refetchInterval: 20_000, staleTime: 15_000 }));

export const useCompany = (id: string) =>
  useHydrated(useQuery({ queryKey: ["company", id], queryFn: () => getJson<CompanyDetail>(`/api/company/${id}`), refetchInterval: 30_000 }));

export function useQuote(params: { mint: string; side: "sell" | "buy"; amount: number; decimals: number | null } | null) {
  return useQuery({
    queryKey: ["quote", params?.mint, params?.side, params?.amount],
    enabled: !!params && params.amount > 0 && params.decimals !== null,
    queryFn: () =>
      getJson<QuoteView>(
        `/api/quote?mint=${params!.mint}&side=${params!.side}&amount=${params!.amount}&decimals=${params!.decimals}`,
      ),
    staleTime: 20_000,
    retry: 0,
  });
}

/** Resolve the reader's lens choice to a concrete lens for one company. */
export function resolveLens(choice: LensChoice, row: Pick<CompanyRow, "bestLens">): Lens {
  return choice === "auto" ? row.bestLens : choice;
}

/** The lens view to display for a token, falling back to the strictest complete lens when the chosen one lacks inputs. */
export function pickLens(choice: LensChoice, row: CompanyRow, token: TokenView | undefined): { lens: Lens; view: LensView | null; fellBack: boolean } {
  const set = token?.lenses ?? row.shareLenses;
  if (!set) return { lens: "basic", view: null, fellBack: false };
  const wanted = resolveLens(choice, row);
  if (set[wanted].complete || wanted === "basic") return { lens: wanted, view: set[wanted], fellBack: false };
  return { lens: row.bestLens, view: set[row.bestLens], fellBack: true };
}

/* One shared wall clock. Zero on the server and during hydration, so relative times stay hidden until the client takes over. */
let clockNow = 0;
let clockTimer: ReturnType<typeof setInterval> | null = null;
const clockListeners = new Set<() => void>();

function subscribeClock(onChange: () => void) {
  clockListeners.add(onChange);
  if (clockTimer === null) {
    clockNow = Date.now();
    clockTimer = setInterval(() => {
      clockNow = Date.now();
      clockListeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    clockListeners.delete(onChange);
    if (clockListeners.size === 0 && clockTimer !== null) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

/** Current time in ms, ticking once a second; 0 until the client has hydrated. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribeClock,
    () => clockNow,
    () => 0,
  );
}

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

const noop = () => () => {};

/** True on the client after hydration, false during server render. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
