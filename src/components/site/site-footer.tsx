import Link from "next/link";
import { Logo } from "./logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/board", label: "Board" },
      { href: "/compare", label: "Compare" },
      { href: "/exit", label: "Exit check" },
      { href: "/methodology", label: "Methodology" },
    ],
  },
  {
    title: "Read first",
    links: [
      { href: "/methodology#lenses", label: "The three lenses" },
      { href: "/methodology#risks", label: "Why a discount is not free money" },
      { href: "/methodology#access", label: "Who can buy these tokens" },
      { href: "/methodology#sources", label: "Sources and freshness" },
    ],
  },
  {
    title: "Data",
    links: [
      { href: "https://www.coingecko.com/en/api", label: "CoinGecko API", external: true },
      { href: "https://www.geckoterminal.com", label: "GeckoTerminal", external: true },
      { href: "https://jup.ag", label: "Jupiter", external: true },
      { href: "https://github.com/successaje/look-through", label: "Source code", external: true },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              What you really buy when you buy a crypto treasury stock on Solana: what backs it, what ranks ahead of you, and what you could sell it for.
            </p>
            <p className="mt-6 text-xs leading-relaxed text-faint">
              Treasury, price and market data provided by{" "}
              <a className="underline decoration-line-strong underline-offset-2 hover:text-fg" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">
                CoinGecko API
              </a>
              . On-chain data provided by{" "}
              <a className="underline decoration-line-strong underline-offset-2 hover:text-fg" href="https://www.geckoterminal.com" target="_blank" rel="noreferrer">
                GeckoTerminal
              </a>
              . Quotes and routing by Jupiter.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h2 className="eyebrow">{col.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {"external" in l && l.external ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="text-muted transition-colors hover:text-fg">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className="text-muted transition-colors hover:text-fg">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 border-t border-line pt-6 text-xs leading-relaxed text-faint">
          <p className="max-w-3xl">
            Look-Through is an information tool, not investment advice and not an offer of securities. A share of a treasury company cannot be redeemed for the crypto the company holds. Tokenized shares are issued by third parties under their own terms; many are not available to US persons or in other restricted jurisdictions. Figures can be wrong or out of date. Check the source linked beside each number before you act on it.
          </p>
          <p className="mt-4">© 2026 Look-Through. Built for Long Tail, the CoinGecko API hackathon on Solana.</p>
        </div>
      </div>
      {/* Oversized wordmark, cropped by the bottom edge of the page. */}
      <div className="pointer-events-none select-none overflow-hidden" aria-hidden>
        <p className="display -mb-[0.22em] whitespace-nowrap text-center text-[clamp(5rem,19vw,17rem)] leading-none text-fg/[0.045]">Look-Through</p>
      </div>
    </footer>
  );
}
