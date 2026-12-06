import { analyzeSwap, samplePools } from "./src/shore.js";

const fields = ["reserveIn", "reserveOut", "amountIn", "feeBps"];
const poolSelect = document.querySelector("#pool");

for (const [index, pool] of samplePools.entries()) {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = `${pool.name} — ${pool.pair}`;
  poolSelect.append(option);
}

function setPool(index) {
  const pool = samplePools[index];
  for (const field of fields) document.querySelector(`#${field}`).value = pool[field];
  render();
}

function fmt(value, digits = 4) {
  return Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: digits }) : "—";
}

function render() {
  const input = Object.fromEntries(fields.map((field) => [field, document.querySelector(`#${field}`).value]));
  const result = analyzeSwap(input);
  document.querySelector("#error").textContent = result.ok ? "" : result.error;
  if (!result.ok) return;
  document.querySelector("#verdict").textContent = result.verdict;
  document.querySelector("#depthScore").textContent = result.depthScore;
  document.querySelector("#amountOut").textContent = fmt(result.amountOut);
  document.querySelector("#minReceived").textContent = fmt(result.minReceived);
  document.querySelector("#spotPrice").textContent = fmt(result.spotPrice, 6);
  document.querySelector("#effectivePrice").textContent = fmt(result.effectivePrice, 6);
  document.querySelector("#priceImpact").textContent = `${fmt(result.priceImpactPct, 3)}%`;
  document.querySelector("#slippage").textContent = `${fmt(result.slippagePct, 3)}%`;
  document.querySelector("#tradeShare").textContent = `${fmt(result.tradeSharePct, 3)}%`;
  document.querySelector("#warning").textContent = result.warning;
}

poolSelect.addEventListener("change", () => setPool(Number(poolSelect.value)));
for (const field of fields) document.querySelector(`#${field}`).addEventListener("input", render);
setPool(0);
