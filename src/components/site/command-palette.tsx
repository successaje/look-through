"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeftRight, BookOpen, CornerDownLeft, Glasses, LayoutList, LogOut, Moon, Search, Sun } from "lucide-react";
import universe from "@/data/universe.json";
import { LENS_COPY, useLens, type LensChoice } from "@/lib/lens-context";
import { useBoard, useMounted } from "@/lib/hooks";
import { perDollar } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Monogram } from "@/components/ui/bits";

interface Item {
  id: string;
  group: "Companies" | "Pages" | "Lens" | "Appearance";
  label: string;
  hint?: string;
  keywords: string;
  icon: React.ReactNode;
  trailing?: React.ReactNode;
  run: () => void;
}

const COMPANIES = (universe as { companies: { entityId: string; ticker: string; name: string; reserves: string[]; tokens: { symbol: string }[] }[] }).companies;
const RESERVE: Record<string, string> = { bitcoin: "BTC", ethereum: "ETH", solana: "SOL" };

/** Open with ⌘K, Ctrl+K or "/". Jump to any company, page, lens or theme without touching the mouse. */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const mounted = useMounted();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search companies and commands"
        className="hidden h-9 items-center gap-2 rounded-full border border-line pl-3 pr-2 text-[13px] text-faint transition-colors hover:border-line-strong hover:text-muted sm:inline-flex"
      >
        <Search className="size-3.5" />
        <span className="hidden 2xl:inline">Search</span>
        <kbd className="num rounded-md border border-line px-1.5 py-0.5 text-[10px] leading-none">⌘K</kbd>
      </button>
      <button type="button" onClick={() => setOpen(true)} aria-label="Search" className="grid size-9 place-items-center rounded-full border border-line text-muted sm:hidden">
        <Search className="size-4" />
      </button>
      {mounted && createPortal(<AnimatePresence>{open && <Palette onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)}
    </>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { lens, setLens } = useLens();
  const { data: board } = useBoard();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (href: string) => {
      router.push(href);
      onClose();
    },
    [router, onClose],
  );

  const items = useMemo<Item[]>(() => {
    const live = new Map(board?.rows.map((r) => [r.entityId, r]));
    const companies: Item[] = COMPANIES.map((c) => {
      const row = live.get(c.entityId);
      const t = row?.tokens[row.primaryToken];
      const view = row ? (t?.lenses ?? row.shareLenses)?.[row.bestLens] : null;
      return {
        id: `c:${c.entityId}`,
        group: "Companies",
        label: row?.name ?? c.name,
        hint: `${c.ticker} · ${c.reserves.map((r) => RESERVE[r] ?? r).join(", ")}`,
        keywords: `${c.name} ${c.ticker} ${c.tokens.map((x) => x.symbol).join(" ")} ${c.reserves.join(" ")}`.toLowerCase(),
        icon: <Monogram ticker={c.ticker} className="size-7 rounded-lg text-[8px]" />,
        trailing: view ? (
          <span className={cn("num text-xs", view.backingPerShare <= 0 || (view.multiple ?? 2) >= 1 ? "text-premium" : "text-discount")}>{view.backingPerShare <= 0 ? "n/a" : perDollar(view.multiple)}</span>
        ) : undefined,
        run: () => go(`/c/${c.ticker.toLowerCase()}`),
      };
    });
    const pages: Item[] = [
      { id: "p:board", group: "Pages", label: "Board", hint: "Every treasury share on Solana", keywords: "board table list all companies", icon: <LayoutList className="size-4" />, run: () => go("/board") },
      { id: "p:compare", group: "Pages", label: "Compare", hint: "Two companies side by side", keywords: "compare versus vs side by side head to head", icon: <ArrowLeftRight className="size-4" />, run: () => go("/compare") },
      { id: "p:exit", group: "Pages", label: "Exit check", hint: "What a position would really sell for", keywords: "exit check sell liquidity wallet quote", icon: <LogOut className="size-4" />, run: () => go("/exit") },
      { id: "p:method", group: "Pages", label: "Methodology", hint: "Formulas, sources and limits", keywords: "methodology how calculated docs sources risks", icon: <BookOpen className="size-4" />, run: () => go("/methodology") },
    ];
    const lenses: Item[] = (["auto", "basic", "diluted", "net"] as LensChoice[]).map((l) => ({
      id: `l:${l}`,
      group: "Lens",
      label: `Use the ${LENS_COPY[l].label.toLowerCase()} lens`,
      hint: lens === l ? "Current" : undefined,
      keywords: `lens ${l} ${LENS_COPY[l].label} ${LENS_COPY[l].short}`.toLowerCase(),
      icon: <Glasses className="size-4" />,
      run: () => {
        setLens(l);
        onClose();
      },
    }));
    const dark = resolvedTheme === "dark";
    const appearance: Item[] = [
      {
        id: "a:theme",
        group: "Appearance",
        label: dark ? "Switch to the paper theme" : "Switch to the ink theme",
        keywords: "theme dark light mode appearance paper ink",
        icon: dark ? <Sun className="size-4" /> : <Moon className="size-4" />,
        run: () => {
          setTheme(dark ? "light" : "dark");
          onClose();
        },
      },
    ];
    return [...companies, ...pages, ...lenses, ...appearance];
  }, [board, go, lens, setLens, resolvedTheme, setTheme, onClose]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) {
      // With nothing typed, lead with the largest treasuries and keep every command one arrow-press away.
      return [...items.filter((i) => i.group === "Companies").slice(0, 6), ...items.filter((i) => i.group !== "Companies")];
    }
    const terms = needle.split(/\s+/);
    return items
      .map((i) => {
        const hay = `${i.label.toLowerCase()} ${i.keywords}`;
        if (!terms.every((t) => hay.includes(t))) return null;
        const score = (i.label.toLowerCase().startsWith(needle) ? 0 : 2) + (i.keywords.split(" ").includes(needle) ? 0 : 1);
        return { i, score };
      })
      .filter((x): x is { i: Item; score: number } => x !== null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 12)
      .map((x) => x.i);
  }, [items, q]);

  const active = Math.min(cursor, Math.max(results.length - 1, 0));

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor(Math.min(active + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor(Math.max(active - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      results[active]?.run();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <motion.div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[14vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <div className="absolute inset-0 bg-bg/70 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        initial={{ opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="card relative w-full max-w-[560px] overflow-hidden"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 shrink-0 text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setCursor(0);
            }}
            placeholder="Search a company, ticker or token…"
            className="h-[52px] w-full bg-transparent text-[15px] text-fg !outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
          />
          <kbd className="num rounded-md border border-line px-1.5 py-0.5 text-[10px] text-faint">esc</kbd>
        </div>

        <div ref={listRef} id="palette-list" role="listbox" className="max-h-[52vh] overflow-y-auto p-2">
          {results.length === 0 && <p className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{q}”. Try a ticker like MSTR or a reserve asset like SOL.</p>}
          {results.map((item, idx) => {
            const header = idx === 0 || results[idx - 1].group !== item.group ? item.group : null;
            const on = idx === active;
            return (
              <div key={item.id}>
                {header && <p className="eyebrow px-3 pb-1.5 pt-3">{header}</p>}
                <button
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={on}
                  data-index={idx}
                  type="button"
                  onClick={item.run}
                  onPointerMove={() => setCursor(idx)}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors", on ? "bg-fg/[0.07]" : "")}
                >
                  <span className="grid size-7 shrink-0 place-items-center text-muted">{item.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-fg">{item.label}</span>
                    {item.hint && <span className="block truncate text-xs text-faint">{item.hint}</span>}
                  </span>
                  {item.trailing}
                  {on && <CornerDownLeft className="size-3.5 shrink-0 text-faint" />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11px] text-faint">
          <span>
            <kbd className="num">↑↓</kbd> to move · <kbd className="num">↵</kbd> to open
          </span>
          <span>Figures show what you pay per $1.00 on each company&apos;s strictest lens</span>
        </div>
      </motion.div>
    </motion.div>
  );
}
