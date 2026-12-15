import type { Metadata } from "next";
import Link from "next/link";
import { CAPITAL } from "@/data/capital";
import universe from "@/data/universe.json";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How Look-Through calculates what a tokenized treasury share is backed by, where every input comes from, and what it cannot tell you.",
};

const TOC = [
  ["lenses", "The three lenses"],
  ["inputs", "Where each number comes from"],
  ["exit", "The exit check"],
  ["risks", "Why a discount is not free money"],
  ["access", "Who can buy these tokens"],
  ["compare", "How this differs from a tracker"],
  ["sources", "Sources and freshness"],
  ["limits", "What this cannot tell you"],
] as const;

const COMPANIES = (universe as { companies: { entityId: string; name: string; ticker: string; tokens: unknown[] }[]; generatedAt: string }).companies;
const TOKENS = COMPANIES.reduce((s, c) => s + c.tokens.length, 0);

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <header className="max-w-3xl">
        <p className="eyebrow">Methodology</p>
        <h1 className="display mt-3 text-[2.2rem] sm:text-[3rem]">
          How the numbers are made, and <em className="text-lens">what they leave out.</em>
        </h1>
        <p className="mt-5 text-[17px] leading-relaxed text-muted">
          Look-Through answers one question: when you buy a tokenized share of a company that holds crypto, how much crypto are you buying, and at what price? This page sets out every step, every source, and every assumption.
        </p>
      </header>

      <div className="mt-14 grid gap-12 lg:grid-cols-[220px_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-24 space-y-2.5 border-l border-line pl-4 text-sm">
            {TOC.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="text-muted transition-colors hover:text-fg">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="max-w-[720px] space-y-16 text-[16px] leading-[1.75] text-muted [&_h2]:scroll-mt-24 [&_strong]:font-medium [&_strong]:text-fg">
          <Section id="lenses" title="The three lenses">
            <p>
              A treasury company&apos;s share is a claim on a pile of crypto, after everyone who ranks ahead of shareholders has been paid, and after every share that can be issued has been issued. One number cannot describe that honestly. So we compute three, each stricter than the last.
            </p>
            <Formula
              rows={[
                ["Basic", "crypto value ÷ common shares", "What most trackers call mNAV, inverted. Ignores debt and future dilution."],
                ["Fully diluted", "crypto value ÷ fully diluted shares", "Counts every warrant, option and convertible as if already exercised."],
                ["After debt", "(crypto + cash − debt − preferred) ÷ fully diluted shares", "What is left for common shareholders once lenders and preferred holders are paid."],
              ]}
            />
            <p>
              Each lens gives a <strong>backing per share</strong> in dollars. The figure shown everywhere as <strong>&ldquo;you pay per $1.00&rdquo;</strong> is the token price divided by that backing. At $0.80 you are paying eighty cents for a dollar of backing, a 20% discount. At $1.30 you are paying a 30% premium.
            </p>
            <p>
              By default each company is shown on the <strong>strictest lens we have real data for</strong>. Showing a looser lens when a stricter one is available would flatter the discount. You can switch lens anywhere; the choice follows you across pages.
            </p>
            <p>
              When debt and preferred stock exceed the crypto, the after-debt backing is zero or negative. We do not print a multiple in that case. We say that nothing is left after debt, because that is the finding.
            </p>
          </Section>

          <Section id="inputs" title="Where each number comes from">
            <dl className="divide-y divide-line border-y border-line">
              <Input term="Crypto held" source="CoinGecko API, public treasury endpoints">
                The disclosed balance of each reserve asset, with every purchase and its source announcement. Valued at the live CoinGecko price, refreshed every 30 seconds.
              </Input>
              <Input term="Common shares" source="Company disclosure, else CoinGecko">
                From the reviewed filing where we have one. Otherwise implied from CoinGecko&apos;s crypto-per-share figure: holdings divided by holdings per share.
              </Input>
              <Input term="Diluted shares, debt, preferred, cash" source="Company filings">
                Read by hand from 8-Ks, quarterly reports and company dashboards. Each record carries its date, a link to the source, and a confidence label: regulatory filing, company-published, or secondary.
              </Input>
              <Input term="Token price" source="CoinGecko API, with Jupiter as fallback">
                The market price of the tokenized share on Solana. If CoinGecko has no recent price for a token, the Jupiter price is used and labelled.
              </Input>
              <Input term="Listed share price" source="Jupiter stock reference, else CoinGecko mNAV">
                The last price of the share on its home exchange. Outside US market hours this is the last close, and the page says so.
              </Input>
              <Input term="Liquidity and exit quotes" source="Jupiter">
                Pool liquidity across Solana venues, and a real routed quote for the size you enter.
              </Input>
            </dl>
            <p>
              The universe itself is built from CoinGecko: every company in its treasury data with a US listing, matched by exchange ticker to tokenized shares that have a Solana mint. Matching is by ticker only, never by name. Today that is <strong>{COMPANIES.length} companies and {TOKENS} tokens</strong> across five issuers. Preferred shares and leveraged products are excluded, because they are not claims on the common equity.
            </p>
          </Section>

          <Section id="exit" title="The exit check">
            <p>
              A discount quoted at the mid price assumes you can sell at the mid price. For most of these tokens you cannot, in any size. On-chain liquidity is often tens of thousands of dollars.
            </p>
            <p>
              The exit check asks Jupiter for a routed quote to sell 25%, 50% and all of a position into USDC, across every venue, right now. It shows what you would receive, how far that is from the mid price, and the look-through multiple restated at the price you would actually get. If no route can fill the size, it says so instead of guessing.
            </p>
            <p>Quotes exclude network fees and are valid for seconds. They are a measurement of the market at that moment, not a promise.</p>
          </Section>

          <Section id="risks" title="Why a discount is not free money">
            <ul className="space-y-4">
              <Risk title="No redemption right.">A share is a claim on the company, not on its wallet. Nothing forces the share price toward the value of the crypto. Discounts have persisted for months and can widen.</Risk>
              <Risk title="Debt and preferred stock rank first.">Convertible notes, credit facilities and preferred shares are paid before common shareholders. For several companies these are larger than the crypto held.</Risk>
              <Risk title="Dilution.">Warrants struck at or near zero are shares in all but name. At-the-market programmes let a company issue new shares at any time, including below backing, which lowers the crypto behind every existing share.</Risk>
              <Risk title="Pledged and locked assets.">Some holdings are pledged as loan collateral or were bought locked at a discount. They are counted at full market value in every public figure, including ours.</Risk>
              <Risk title="The token is not always the share.">Most tokenized shares are tracker instruments: backed one-for-one by shares in custody, but with no vote and no direct claim on the company. A few are the legal share itself. The issuer badge beside each token says which.</Risk>
              <Risk title="Thin markets.">A token can trade well away from the listed share, especially when the stock market is closed and the pool is the only price.</Risk>
            </ul>
          </Section>

          <Section id="access" title="Who can buy these tokens">
            <p>
              Tokenized shares are issued by third parties under their own terms, and access is restricted. <strong>Most issuers do not offer them to US persons</strong>, and several exclude other jurisdictions, including Canada, the United Kingdom and Australia. Some tokens can only be held by wallets the issuer has verified.
            </p>
            <p>
              Look-Through does not check eligibility and cannot. The trade panel asks you to confirm that you have checked it yourself, and anyone can use the board, the lenses and the exit check without trading at all. If you are in a restricted region, treat Look-Through as a research tool: every figure applies equally to the listed share you can buy through an ordinary broker.
            </p>
          </Section>

          <Section id="compare" title="How this differs from a treasury tracker">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[14px]">
                <thead>
                  <tr className="eyebrow border-b border-line">
                    <th className="py-2.5 pr-4 font-normal"> </th>
                    <th className="px-4 py-2.5 font-normal">Treasury trackers</th>
                    <th className="px-4 py-2.5 font-normal">Token explorers</th>
                    <th className="py-2.5 pl-4 font-normal text-lens">Look-Through</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[
                    ["Price used", "Listed share, daily", "Token, live", "Token, live, beside the listed share"],
                    ["Works when the stock market is closed", "No", "Yes", "Yes"],
                    ["Debt and preferred stock", "Rarely", "No", "Yes, with source and date"],
                    ["Future dilution", "Sometimes", "No", "Yes, where disclosed"],
                    ["Crypto behind each share", "Yes", "No", "Yes"],
                    ["What your size would sell for", "No", "Depth only", "Routed quote, restated as a multiple"],
                    ["Trade", "No", "No", "Through Jupiter, from your own wallet"],
                  ].map((r) => (
                    <tr key={r[0]}>
                      <th scope="row" className="py-3 pr-4 font-normal text-fg">{r[0]}</th>
                      <td className="px-4 py-3">{r[1]}</td>
                      <td className="px-4 py-3">{r[2]}</td>
                      <td className="py-3 pl-4 text-fg">{r[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Trackers tell you what a company holds. Explorers tell you what a token trades at. Neither joins the two, and neither tells you what ranks ahead of you or what you could sell for. That join is the product.
            </p>
          </Section>

          <Section id="sources" title="Sources and freshness">
            <ul className="space-y-2">
              <li><strong>Reserve asset prices:</strong> CoinGecko API, cached for 30 seconds.</li>
              <li><strong>Token prices, volume and seven-day history:</strong> CoinGecko API, cached for 60 seconds.</li>
              <li><strong>Holdings and purchase history:</strong> CoinGecko API public treasury data, re-checked several times a day. Holdings change a few times a month.</li>
              <li><strong>Pools:</strong> on-chain data provided by GeckoTerminal, when an API key is configured.</li>
              <li><strong>Liquidity, share reference prices, quotes and routing:</strong> Jupiter.</li>
            </ul>
            <p>Capital structures currently reviewed:</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead>
                  <tr className="eyebrow border-b border-line">
                    <th className="py-2.5 pr-4 font-normal">Company</th>
                    <th className="px-4 py-2.5 font-normal">As of</th>
                    <th className="px-4 py-2.5 font-normal">Confidence</th>
                    <th className="py-2.5 pl-4 font-normal">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {Object.entries(CAPITAL).map(([id, c]) => {
                    const co = COMPANIES.find((x) => x.entityId === id);
                    return (
                      <tr key={id}>
                        <td className="py-3 pr-4 text-fg">
                          {co ? <Link className="underline decoration-line-strong underline-offset-4 hover:decoration-fg" href={`/c/${co.ticker.toLowerCase()}`}>{co.name}</Link> : id}
                        </td>
                        <td className="num px-4 py-3">{c.asOf}</td>
                        <td className="px-4 py-3 capitalize">{c.confidence === "filing" ? "Regulatory filing" : c.confidence === "company" ? "Company-published" : "Secondary, unverified"}</td>
                        <td className="py-3 pl-4">
                          <a className="underline decoration-line-strong decoration-dotted underline-offset-4 hover:text-fg" href={c.sourceUrl} target="_blank" rel="noreferrer">{c.sourceLabel}</a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p>Every other company is shown on the basic lens only, and is labelled as such. Reviewing more filings is the main work ahead.</p>
          </Section>

          <Section id="limits" title="What this cannot tell you">
            <ul className="space-y-2">
              <li>Whether a discount will close. Nothing here is a forecast.</li>
              <li>The value of an operating business. For miners and exchanges, crypto is a small part of the price; we label those companies rather than pretend the multiple is a discount.</li>
              <li>Anything a company has not disclosed. Holdings and capital structures are only as current as the last announcement.</li>
              <li>Corporate actions inside a token. Some issuers adjust a balance multiplier for dividends and splits; we use the price per displayed token.</li>
              <li>US exchange holidays. The market clock knows weekends and hours, not holidays.</li>
              <li>Whether you are allowed to buy.</li>
            </ul>
            <p>
              Look-Through is an information tool. It is not investment advice, and it is not an offer of securities. If a figure looks wrong, the source is one click away. Check it.
            </p>
          </Section>
        </article>
      </div>
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="display mb-6 text-[1.7rem] text-fg sm:text-[2.05rem]">
        {title}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Formula({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-raised">
      {rows.map(([name, formula, note], i) => (
        <div key={name} className="grid gap-x-6 gap-y-1 p-5 sm:grid-cols-[150px_1fr]">
          <p className="text-[15px] font-medium text-fg">
            <span className="num mr-2 text-faint">0{i + 1}</span>
            {name}
          </p>
          <div>
            <p className="num text-[14px] text-lens">{formula}</p>
            <p className="mt-1 text-[14px] leading-relaxed">{note}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Input({ term, source, children }: { term: string; source: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[200px_1fr]">
      <dt>
        <p className="text-[15px] font-medium text-fg">{term}</p>
        <p className="mt-0.5 text-xs text-faint">{source}</p>
      </dt>
      <dd className="text-[15px] leading-relaxed">{children}</dd>
    </div>
  );
}

function Risk({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li className="border-l-2 border-line-strong pl-4">
      <strong>{title}</strong> {children}
    </li>
  );
}
