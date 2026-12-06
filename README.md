# Shore

Shore shows pre-swap liquidity depth and slippage before a swap.

It is a local, read-only checker for constant-product AMM pools. Shore compares spot price with effective price, estimates amount out, price impact, slippage, trade share, and a simple depth score. It can load live pool reserves with read-only JSON-RPC `eth_call` requests, or fall back to sample pools. It does not connect a wallet, sign transactions, or send transactions.

![Shore cover](assets/cover.webp)

## Why Shore

A swap can look cheap until pool depth moves the price. Shore makes that gap visible before a user signs anything: amount out, minimum received, spot price, effective price, price impact, slippage, and a clear verdict.

## Features

- Constant-product AMM calculations
- Spot price and effective price
- Amount out and minimum received estimate
- Price impact and slippage
- Depth score from 0 to 100
- Verdicts: Deep, Healthy, Thin, Risky, Avoid
- Sample pools for quick demos
- Optional live reserves from a constant-product pair address via `eth_call` (`getReserves`, `token0`, `token1`, ERC20 `decimals`/`symbol` when available)
- RPC presets plus custom RPC URL, with clear errors and sample fallback
- Edge-case handling for invalid reserves, amounts, fees, addresses, and RPC responses
- Static app with no wallet, signing, private keys, or transaction sending

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server.

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Tests

```bash
node tests/shore.test.js
node --check app.js
node --check src/shore.js
```

## Project structure

```text
.
├── index.html
├── styles.css
├── app.js
├── src/shore.js
├── tests/shore.test.js
├── assets/
│   ├── logo.webp
│   └── cover.webp
└── docs/form.md
```

## Safety

Shore is an educational calculator. Live mode reads reserves at load time only; reserves can move immediately after. Sample pools are illustrative. Always verify live pool state and minimum received in the actual trading interface before signing.

## License

MIT
