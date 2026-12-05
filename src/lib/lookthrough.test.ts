import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, computeAllLenses, cryptoShareOfPrice, exitAdjusted, impliedAssetPrice, strictestLens } from "./lookthrough.ts";

const near = (a: number | null, b: number, eps = 1e-9) => {
  assert.notEqual(a, null);
  assert.ok(Math.abs((a as number) - b) < eps, `${a} is not within ${eps} of ${b}`);
};

test("basic lens: price over crypto per common share", () => {
  const r = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100 } });
  near(r.basic.backingPerShare, 10);
  near(r.basic.multiple, 0.5);
  near(r.basic.premium, -0.5);
  assert.equal(r.basic.complete, true);
});

test("diluted lens spreads the same crypto over more shares", () => {
  const r = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100, dilutedShares: 125 } });
  near(r.diluted.backingPerShare, 8);
  near(r.diluted.multiple, 0.625);
  assert.ok(r.diluted.multiple! > r.basic.multiple!, "dilution can only make the share look more expensive");
});

test("net lens subtracts what ranks ahead and adds cash", () => {
  const r = computeAllLenses({
    cryptoValueUsd: 1_000,
    price: 5,
    capital: { commonShares: 100, dilutedShares: 125, debtUsd: 300, preferredUsd: 100, cashUsd: 25, otherAssetsUsd: 0 },
  });
  near(r.net.backingPerShare, (1_000 + 25 - 300 - 100) / 125);
  near(r.net.multiple, 5 / 5);
  assert.equal(r.net.complete, true);
});

test("lenses are ordered: each stricter lens costs at least as much", () => {
  const r = computeAllLenses({ cryptoValueUsd: 486e6, price: 2.92, capital: { commonShares: 76_288_215, dilutedShares: 105_933_854, debtUsd: 187.5e6, cashUsd: 5.2e6, otherAssetsUsd: 26.6e6 } });
  assert.ok(r.basic.multiple! <= r.diluted.multiple!);
  assert.ok(r.diluted.multiple! <= r.net.multiple!);
});

test("liabilities larger than the crypto leave no multiple, not a negative one", () => {
  const r = computeAllLenses({ cryptoValueUsd: 145e6, price: 2.04, capital: { commonShares: 39.7e6, dilutedShares: 53.4e6, debtUsd: 168e6, preferredUsd: 16e6 } });
  assert.ok(r.net.backingPerShare < 0);
  assert.equal(r.net.multiple, null);
  assert.equal(r.net.premium, null);
  assert.equal(r.net.complete, true);
});

test("missing inputs fall back and are flagged incomplete", () => {
  const r = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100 } });
  assert.equal(r.diluted.complete, false);
  assert.equal(r.net.complete, false);
  near(r.diluted.multiple, r.basic.multiple!);
  assert.equal(strictestLens(r), "basic");
});

test("strictest lens prefers net, then diluted", () => {
  const withDebt = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100, debtUsd: 10 } });
  assert.equal(strictestLens(withDebt), "net");
  const dilutedOnly = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100, dilutedShares: 120 } });
  assert.equal(strictestLens(dilutedOnly), "diluted");
});

test("zero price, zero shares and zero crypto never divide by zero", () => {
  assert.equal(computeAllLenses({ cryptoValueUsd: 1_000, price: 0, capital: { commonShares: 100 } }).basic.multiple, null);
  assert.equal(computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 0 } }).basic.multiple, null);
  assert.equal(computeAllLenses({ cryptoValueUsd: 0, price: 5, capital: { commonShares: 100 } }).basic.multiple, null);
});

test("implied asset price scales spot by the multiple", () => {
  near(impliedAssetPrice(0.5, 56), 28);
  assert.equal(impliedAssetPrice(null, 56), null);
});

test("classification separates treasuries from operating businesses", () => {
  assert.equal(classify(0.6), "treasury");
  assert.equal(classify(1.5), "treasury");
  assert.equal(classify(2.2), "hybrid");
  assert.equal(classify(22), "operating");
  assert.equal(classify(null), "operating");
});

test("crypto share of price is capped at 100%", () => {
  const r = computeAllLenses({ cryptoValueUsd: 1_000, price: 5, capital: { commonShares: 100 } });
  near(cryptoShareOfPrice(r.basic), 1);
  const rich = computeAllLenses({ cryptoValueUsd: 1_000, price: 40, capital: { commonShares: 100 } });
  near(cryptoShareOfPrice(rich.basic), 0.25);
});

test("exit-adjusted multiple uses the realised price, not the mid", () => {
  const e = exitAdjusted({ size: 1_000, proceedsUsd: 2_700 }, 3, 6);
  near(e.realisedPrice, 2.7);
  near(e.slippage, -0.1);
  near(e.realisedMultiple, 0.45);
  assert.equal(exitAdjusted({ size: 0, proceedsUsd: 0 }, 3, 6).realisedMultiple, null);
});
