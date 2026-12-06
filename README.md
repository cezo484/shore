# Shore

Shore shows pre-swap liquidity depth and slippage before a swap.

It is a local, read-only demo for constant-product AMM pools. Shore compares spot price with effective price, estimates amount out, price impact, slippage, trade share, and a simple depth score. It does not connect a wallet, sign transactions, or call external APIs.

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
- Edge-case handling for invalid reserves, amounts, and fees
- Static app with no wallet, signing, or external API calls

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

Shore is an educational calculator. Sample pools are illustrative, not live market data. Always verify live pool state and minimum received in the actual trading interface before signing.

## License

MIT
