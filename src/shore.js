export function analyzeSwap(input) {
  const reserveIn = Number(input?.reserveIn);
  const reserveOut = Number(input?.reserveOut);
  const amountIn = Number(input?.amountIn);
  const feeBps = Number(input?.feeBps ?? 30);

  if (![reserveIn, reserveOut, amountIn, feeBps].every(Number.isFinite)) {
    return { ok: false, error: "Enter valid numbers for reserves, amount, and fee." };
  }
  if (reserveIn <= 0 || reserveOut <= 0) {
    return { ok: false, error: "Pool reserves must be greater than zero." };
  }
  if (amountIn <= 0) {
    return { ok: false, error: "Swap amount must be greater than zero." };
  }
  if (feeBps < 0 || feeBps >= 10000) {
    return { ok: false, error: "Fee must be between 0 and 9999 bps." };
  }

  const feeRate = feeBps / 10000;
  const amountInAfterFee = amountIn * (1 - feeRate);
  const amountOut = (reserveOut * amountInAfterFee) / (reserveIn + amountInAfterFee);
  const spotPrice = reserveOut / reserveIn;
  const effectivePrice = amountOut / amountIn;
  const priceImpact = Math.max(0, 1 - effectivePrice / spotPrice);
  const slippage = priceImpact;
  const tradeShare = amountIn / reserveIn;
  const depthScore = Math.max(0, Math.min(100, Math.round(100 * Math.exp(-priceImpact * 18 - tradeShare * 0.35))));
  const verdict = verdictFor(priceImpact, depthScore);
  const minReceived = amountOut * 0.995;

  return {
    ok: true,
    amountOut,
    minReceived,
    spotPrice,
    effectivePrice,
    priceImpactPct: priceImpact * 100,
    slippagePct: slippage * 100,
    tradeSharePct: tradeShare * 100,
    depthScore,
    verdict,
    warning: warningFor(priceImpact, tradeShare),
  };
}

export function verdictFor(priceImpact, depthScore) {
  if (priceImpact < 0.005 && depthScore >= 85) return "Deep";
  if (priceImpact < 0.02) return "Healthy";
  if (priceImpact < 0.05) return "Thin";
  if (priceImpact < 0.1) return "Risky";
  return "Avoid";
}

export function warningFor(priceImpact, tradeShare) {
  if (priceImpact >= 0.1) return "Price impact is severe. A smaller trade or deeper pool is safer.";
  if (priceImpact >= 0.05) return "Liquidity is thin for this size. Check the minimum received carefully.";
  if (tradeShare >= 0.25) return "This trade is large relative to the pool reserve.";
  return "No major depth warning for this calculation.";
}

export const SELECTORS = {
  getReserves: "0x0902f1ac",
  token0: "0x0dfe1681",
  token1: "0xd21220a7",
  decimals: "0x313ce567",
  symbol: "0x95d89b41",
};

export function isValidAddress(address) {
  return typeof address === "string" && /^0x[0-9a-fA-F]{40}$/.test(address.trim());
}

export function normalizeAddress(address) {
  return isValidAddress(address) ? address.trim().toLowerCase() : "";
}

function hexWords(result) {
  if (typeof result !== "string" || !/^0x[0-9a-fA-F]*$/.test(result)) return null;
  const body = result.slice(2);
  if (body.length === 0 || body.length % 64 !== 0) return null;
  return body.match(/.{64}/g);
}

export function parseReserves(result) {
  const words = hexWords(result);
  if (!words || words.length < 2) return { ok: false, error: "RPC returned malformed getReserves() data." };
  const reserve0 = BigInt(`0x${words[0]}`);
  const reserve1 = BigInt(`0x${words[1]}`);
  if (reserve0 <= 0n || reserve1 <= 0n) return { ok: false, error: "Live pool reserves must be greater than zero." };
  return { ok: true, reserve0, reserve1 };
}

export function parseAddressResult(result) {
  const words = hexWords(result);
  if (!words || words.length < 1) return { ok: false, error: "RPC returned malformed address data." };
  const address = `0x${words[0].slice(-40)}`;
  if (!isValidAddress(address) || /^0x0{40}$/i.test(address)) return { ok: false, error: "RPC returned an invalid token address." };
  return { ok: true, address: address.toLowerCase() };
}

export function parseDecimalsResult(result) {
  const words = hexWords(result);
  if (!words || words.length < 1) return { ok: false, error: "RPC returned malformed decimals() data." };
  const decimals = Number(BigInt(`0x${words[0]}`));
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 255) return { ok: false, error: "Token decimals are out of range." };
  return { ok: true, decimals };
}

export function parseSymbolResult(result) {
  const words = hexWords(result);
  if (!words) return { ok: false, error: "RPC returned malformed symbol() data." };
  try {
    if (words.length >= 2) {
      const length = Number(BigInt(`0x${words[1]}`));
      const hex = words.slice(2).join("").slice(0, length * 2);
      const bytes = Uint8Array.from(hex.match(/.{2}/g) ?? [], (byte) => parseInt(byte, 16));
      const symbol = new TextDecoder().decode(bytes).trim();
      if (symbol) return { ok: true, symbol: symbol.slice(0, 24) };
    }
    const bytes = Uint8Array.from(words[0].match(/.{2}/g) ?? [], (byte) => parseInt(byte, 16)).filter((byte) => byte !== 0);
    const symbol = new TextDecoder().decode(bytes).trim();
    if (symbol) return { ok: true, symbol: symbol.slice(0, 24) };
  } catch {
    return { ok: false, error: "RPC returned unreadable symbol() data." };
  }
  return { ok: false, error: "Token symbol is empty." };
}

export function formatUnits(value, decimals) {
  const raw = BigInt(value).toString().padStart(decimals + 1, "0");
  if (decimals === 0) return raw;
  const whole = raw.slice(0, -decimals);
  const fraction = raw.slice(-decimals).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

async function rpcEthCall(rpcUrl, to, data, fetchImpl) {
  let response;
  try {
    response = await fetchImpl(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }),
    });
  } catch {
    return { ok: false, error: "RPC request failed. Check the RPC URL and network access." };
  }
  if (!response?.ok) return { ok: false, error: `RPC request failed with HTTP ${response?.status ?? "error"}.` };
  let payload;
  try { payload = await response.json(); } catch { return { ok: false, error: "RPC returned invalid JSON." }; }
  if (payload?.error) return { ok: false, error: "RPC eth_call failed for this pool or method." };
  if (typeof payload?.result !== "string" || payload.result === "0x") return { ok: false, error: "RPC returned empty eth_call data." };
  return { ok: true, result: payload.result };
}

async function tokenMeta(rpcUrl, address, fetchImpl) {
  const fallback = { address, decimals: 18, symbol: `${address.slice(0, 6)}…${address.slice(-4)}` };
  const decimalsCall = await rpcEthCall(rpcUrl, address, SELECTORS.decimals, fetchImpl);
  const symbolCall = await rpcEthCall(rpcUrl, address, SELECTORS.symbol, fetchImpl);
  const decimals = decimalsCall.ok ? parseDecimalsResult(decimalsCall.result) : { ok: false };
  const symbol = symbolCall.ok ? parseSymbolResult(symbolCall.result) : { ok: false };
  return { ...fallback, decimals: decimals.ok ? decimals.decimals : fallback.decimals, symbol: symbol.ok ? symbol.symbol : fallback.symbol };
}

export async function fetchLivePool({ pairAddress, rpcUrl, fetchImpl = globalThis.fetch } = {}) {
  const pair = normalizeAddress(pairAddress);
  if (!pair) return { ok: false, error: "Enter a valid pool/pair address." };
  let url;
  try { url = new URL(String(rpcUrl ?? "").trim()); } catch { return { ok: false, error: "Enter a valid RPC URL." }; }
  if (!["http:", "https:"].includes(url.protocol)) return { ok: false, error: "RPC URL must start with http:// or https://." };
  if (typeof fetchImpl !== "function") return { ok: false, error: "Fetch is unavailable in this environment." };

  const reservesCall = await rpcEthCall(url.href, pair, SELECTORS.getReserves, fetchImpl);
  if (!reservesCall.ok) return reservesCall;
  const reserves = parseReserves(reservesCall.result);
  if (!reserves.ok) return reserves;
  const token0Call = await rpcEthCall(url.href, pair, SELECTORS.token0, fetchImpl);
  if (!token0Call.ok) return token0Call;
  const token1Call = await rpcEthCall(url.href, pair, SELECTORS.token1, fetchImpl);
  if (!token1Call.ok) return token1Call;
  const token0 = parseAddressResult(token0Call.result);
  const token1 = parseAddressResult(token1Call.result);
  if (!token0.ok) return token0;
  if (!token1.ok) return token1;
  const meta0 = await tokenMeta(url.href, token0.address, fetchImpl);
  const meta1 = await tokenMeta(url.href, token1.address, fetchImpl);
  const reserve0 = Number(formatUnits(reserves.reserve0, meta0.decimals));
  const reserve1 = Number(formatUnits(reserves.reserve1, meta1.decimals));
  if (!Number.isFinite(reserve0) || !Number.isFinite(reserve1) || reserve0 <= 0 || reserve1 <= 0) {
    return { ok: false, error: "Live reserves are too large or invalid for this calculator." };
  }
  return { ok: true, pairAddress: pair, token0: meta0, token1: meta1, reserve0, reserve1 };
}

export const samplePools = [
  { name: "Deep stable pool", pair: "USDC / USDT", reserveIn: 2500000, reserveOut: 2500000, amountIn: 10000, feeBps: 5 },
  { name: "Healthy major pool", pair: "ETH / USDC", reserveIn: 12000, reserveOut: 36000000, amountIn: 25, feeBps: 30 },
  { name: "Thin new pool", pair: "NEW / USDC", reserveIn: 80000, reserveOut: 80000, amountIn: 5000, feeBps: 30 },
  { name: "Risky micro pool", pair: "MICRO / USDC", reserveIn: 12000, reserveOut: 12000, amountIn: 3000, feeBps: 30 },
];
