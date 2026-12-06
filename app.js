import { analyzeSwap, fetchLivePool, samplePools } from "./src/shore.js";

const fields = ["reserveIn", "reserveOut", "amountIn", "feeBps"];
const poolSelect = document.querySelector("#pool");
const rpcPreset = document.querySelector("#rpcPreset");
const rpcUrl = document.querySelector("#rpcUrl");
const pairAddress = document.querySelector("#pairAddress");
const direction = document.querySelector("#direction");
const loadLive = document.querySelector("#loadLive");
const liveStatus = document.querySelector("#liveStatus");
let livePool = null;
let autoRefreshTimer = null;
const AUTO_REFRESH_MS = 30 * 60 * 1000;

function stopAutoRefresh() {
  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  autoRefreshTimer = null;
}

function startAutoRefresh() {
  stopAutoRefresh();
  autoRefreshTimer = setInterval(loadLivePool, AUTO_REFRESH_MS);
}

for (const [index, pool] of samplePools.entries()) {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = `${pool.name} — ${pool.pair}`;
  poolSelect.append(option);
}

function setPool(index) {
  stopAutoRefresh();
  const pool = samplePools[index];
  for (const field of fields) document.querySelector(`#${field}`).value = pool[field];
  liveStatus.textContent = "Sample pool active. Load live reserves to replace these values.";
  render();
}

function applyLivePool() {
  if (!livePool) return;
  const forward = direction.value === "0to1";
  document.querySelector("#reserveIn").value = forward ? livePool.reserve0 : livePool.reserve1;
  document.querySelector("#reserveOut").value = forward ? livePool.reserve1 : livePool.reserve0;
  const inSymbol = forward ? livePool.token0.symbol : livePool.token1.symbol;
  const outSymbol = forward ? livePool.token1.symbol : livePool.token0.symbol;
  liveStatus.textContent = `Live reserves loaded: ${inSymbol} → ${outSymbol}. Verify again before signing anywhere.`;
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

async function loadLivePool() {
  const rpc = rpcPreset.value === "custom" ? rpcUrl.value : rpcPreset.value;
  loadLive.disabled = true;
  liveStatus.textContent = "Loading live reserves with read-only eth_call…";
  const result = await fetchLivePool({ pairAddress: pairAddress.value, rpcUrl: rpc });
  loadLive.disabled = false;
  if (!result.ok) {
    liveStatus.textContent = `${result.error} Sample values remain active.`;
    return;
  }
  livePool = result;
  applyLivePool();
  startAutoRefresh();
  liveStatus.textContent += " Auto-refresh every 30 minutes is on.";
}

poolSelect.addEventListener("change", () => setPool(Number(poolSelect.value)));
for (const field of fields) document.querySelector(`#${field}`).addEventListener("input", render);
rpcPreset.addEventListener("change", () => { rpcUrl.disabled = rpcPreset.value !== "custom"; });
direction.addEventListener("change", applyLivePool);
loadLive.addEventListener("click", loadLivePool);
rpcUrl.disabled = true;
setPool(0);
