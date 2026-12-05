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

export const useBoard = () =>
  useQuery({ queryKey: ["board"], queryFn: () => getJson<Board>("/api/board"), refetchInterval: 20_000, staleTime: 15_000 });

export const useCompany = (id: string) =>
  useQuery({ queryKey: ["company", id], queryFn: () => getJson<CompanyDetail>(`/api/company/${id}`), refetchInterval: 30_000 });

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

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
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
