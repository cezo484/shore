# Security

Shore is a local, read-only calculator. It does not connect wallets, request signatures, store keys, or send transactions. Optional live mode sends JSON-RPC `eth_call` requests only to the RPC URL the user selects or enters.

## Scope

Security reports should focus on:

- Calculation errors that could mislead a user
- Unsafe rendering of user input or RPC/token metadata
- Malformed RPC responses being treated as valid reserves
- Dependency or supply-chain risks if dependencies are added later

## Reporting

Please open a private report with the project maintainer before public disclosure. Do not include private keys, seed phrases, or personal data in a report.

## Safety note

Sample pools are illustrative, and live reserves are a load-time snapshot. Shore is not financial advice and does not replace live pool verification before signing a transaction.
