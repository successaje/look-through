"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/cn";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { SpotTicker } from "./spot-ticker";
import { WalletButton } from "@/components/wallet/wallet-button";
import { CommandPalette } from "./command-palette";

const NAV = [
  { href: "/board", label: "Board" },
  { href: "/compare", label: "Compare" },
  { href: "/exit", label: "Exit check" },
  { href: "/methodology", label: "Methodology" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-300",
        // Always opaque enough to read over: a sticky header that is transparent until a scroll event fires can end up with page content showing through it.
        "bg-bg/80 backdrop-blur-xl",
        scrolled || open ? "border-line" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-6 px-4 sm:px-6">
        <Link href="/" aria-label="Look-Through home" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((n) => {
            const active = pathname === n.href || pathname.startsWith(n.href + "/") || (n.href === "/board" && pathname.startsWith("/c/"));
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cn("relative whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors", active ? "text-fg" : "text-muted hover:text-fg")}
              >
                {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-fg/[0.07]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <SpotTicker className="hidden xl:flex" />
          <span className="hidden h-5 w-px bg-line xl:block" />
          <CommandPalette />
          <ThemeToggle />
          <WalletButton />
          <button
            type="button"
            className="grid size-9 place-items-center rounded-full border border-line text-muted md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line md:hidden"
            aria-label="Mobile"
          >
            <div className="flex flex-col gap-1 px-4 py-3">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-base text-fg hover:bg-fg/5">
                  {n.label}
                </Link>
              ))}
              <SpotTicker className="mt-2 flex-wrap px-3 pb-1" />
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
