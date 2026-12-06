import assert from "node:assert/strict";
import { analyzeSwap, samplePools } from "../src/shore.js";

const deep = analyzeSwap(samplePools[0]);
assert.equal(deep.ok, true);
assert.ok(deep.amountOut > 9900);
assert.equal(deep.verdict, "Deep");

const thin = analyzeSwap(samplePools[2]);
assert.equal(thin.ok, true);
assert.ok(thin.priceImpactPct > 5);
assert.ok(["Thin", "Risky", "Avoid"].includes(thin.verdict));

const invalid = analyzeSwap({ reserveIn: 0, reserveOut: 100, amountIn: 1, feeBps: 30 });
assert.equal(invalid.ok, false);

const badFee = analyzeSwap({ reserveIn: 100, reserveOut: 100, amountIn: 1, feeBps: 10000 });
assert.equal(badFee.ok, false);

const zeroFee = analyzeSwap({ reserveIn: 1000, reserveOut: 2000, amountIn: 10, feeBps: 0 });
assert.equal(zeroFee.ok, true);
assert.ok(zeroFee.effectivePrice < zeroFee.spotPrice);
assert.ok(zeroFee.depthScore >= 0 && zeroFee.depthScore <= 100);

console.log("All Shore tests passed.");
