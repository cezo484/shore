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
  return "No major depth warning for this sample calculation.";
}

export const samplePools = [
  { name: "Deep stable pool", pair: "USDC / USDT", reserveIn: 2500000, reserveOut: 2500000, amountIn: 10000, feeBps: 5 },
  { name: "Healthy major pool", pair: "ETH / USDC", reserveIn: 12000, reserveOut: 36000000, amountIn: 25, feeBps: 30 },
  { name: "Thin new pool", pair: "NEW / USDC", reserveIn: 80000, reserveOut: 80000, amountIn: 5000, feeBps: 30 },
  { name: "Risky micro pool", pair: "MICRO / USDC", reserveIn: 12000, reserveOut: 12000, amountIn: 3000, feeBps: 30 },
];
