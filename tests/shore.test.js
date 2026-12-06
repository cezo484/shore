import assert from "node:assert/strict";
import { analyzeSwap, fetchLivePool, formatUnits, isValidAddress, parseAddressResult, parseDecimalsResult, parseReserves, parseSymbolResult, samplePools } from "../src/shore.js";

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

assert.equal(isValidAddress("0x1111111111111111111111111111111111111111"), true);
assert.equal(isValidAddress("1111111111111111111111111111111111111111"), false);
assert.equal(isValidAddress("0x123"), false);

const word = (value) => BigInt(value).toString(16).padStart(64, "0");
const reserves = parseReserves(`0x${word(1000)}${word(2000)}${word(123)}`);
assert.equal(reserves.ok, true);
assert.equal(reserves.reserve0, 1000n);
assert.equal(reserves.reserve1, 2000n);
assert.equal(parseReserves("0x1234").ok, false);
assert.equal(parseReserves(`0x${word(0)}${word(1)}`).ok, false);

const parsedAddress = parseAddressResult(`0x${"0".repeat(24)}2222222222222222222222222222222222222222`);
assert.equal(parsedAddress.ok, true);
assert.equal(parsedAddress.address, "0x2222222222222222222222222222222222222222");
assert.equal(parseDecimalsResult(`0x${word(6)}`).decimals, 6);
assert.equal(formatUnits(1234500n, 6), "1.2345");

const symbolHex = Buffer.from("USDC").toString("hex").padEnd(64, "0");
assert.equal(parseSymbolResult(`0x${word(32)}${word(4)}${symbolHex}`).symbol, "USDC");

const responses = new Map([
  ["0x0902f1ac", `0x${word(1000000)}${word(2000000)}${word(1)}`],
  ["0x0dfe1681", `0x${"0".repeat(24)}1111111111111111111111111111111111111111`],
  ["0xd21220a7", `0x${"0".repeat(24)}2222222222222222222222222222222222222222`],
  ["0x313ce567", `0x${word(6)}`],
  ["0x95d89b41", `0x${word(32)}${word(4)}${symbolHex}`],
]);
const fakeFetch = async (_url, options) => {
  const body = JSON.parse(options.body);
  assert.equal(body.method, "eth_call");
  return { ok: true, status: 200, json: async () => ({ jsonrpc: "2.0", id: 1, result: responses.get(body.params[0].data) }) };
};
const live = await fetchLivePool({ pairAddress: "0x3333333333333333333333333333333333333333", rpcUrl: "https://rpc.example", fetchImpl: fakeFetch });
assert.equal(live.ok, true);
assert.equal(live.reserve0, 1);
assert.equal(live.reserve1, 2);
assert.equal(live.token0.symbol, "USDC");
assert.equal((await fetchLivePool({ pairAddress: "bad", rpcUrl: "https://rpc.example", fetchImpl: fakeFetch })).ok, false);
assert.equal((await fetchLivePool({ pairAddress: "0x3333333333333333333333333333333333333333", rpcUrl: "file:///tmp/x", fetchImpl: fakeFetch })).ok, false);

console.log("All Shore tests passed.");
