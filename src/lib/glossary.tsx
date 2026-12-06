/** One definition per term, used wherever the term appears, so the product never explains the same thing two ways. */
export const GLOSSARY = {
  youPay: (
    <>
      <strong className="text-fg">Token price ÷ backing per share.</strong> At $0.80 you pay eighty cents for each dollar of backing, a 20% discount. Above $1.00 is a premium.
    </>
  ),
  backing: <>The dollar value behind one share under the selected lens. On the strictest lens it is crypto plus cash, minus debt and preferred stock, split across every share that can exist.</>,
  vsShare: <>The token&apos;s price against the last price of the listed share. When the stock market is closed that is the last close, so the gap is the token market&apos;s own view.</>,
  liquidity: <>Dollar value sitting in on-chain pools for this token across Solana. Below about $25K, even a small sale moves the price. Use the exit check for a real quote.</>,
  cryptoHeld: <>The disclosed balance of each reserve asset from CoinGecko&apos;s public treasury data, valued at the live price.</>,
  implied: <>The spot price multiplied by what you pay per $1.00. It is the price you are effectively paying for the asset when you buy it through this share.</>,
  strictest: <>The most conservative lens this company has reviewed data for. A looser lens is never shown by default when a stricter one exists.</>,
} as const;
