# PTB Consent Copilot

**Track:** Agentic Web — Sui Overflow 2026

Understand every Programmable Transaction Block before you sign. Real Sui
`dryRunTransactionBlock` analysis, rule-based risk scoring, and on-chain
`ConsentReceipt` minting as evidence of informed consent.

## Problem

Sui PTBs are powerful but inscrutable. Users sign transactions without
understanding what assets leave their wallet, what permissions they grant,
or what the worst-case outcome could be. dApp users need a consent layer —
not more transaction builders.

## Solution

| Step | What happens |
|------|-------------|
| 1. Paste PTB | Paste any PTB JSON into the console |
| 2. Dry-Run | Real `sui dryRunTransactionBlock` on Testnet |
| 3. Risk Analysis | Rule engine scores asset flows, permission changes, gas costs |
| 4. Review | Pre-sign checklist with worst-case scenario |
| 5. Consent Receipt | Sign and mint an on-chain `ConsentReceipt` |

## Architecture

```
ptb-consent-copilot/
├── app/                          # React + TypeScript frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Landing.tsx       # Hero, wallet connect, testnet status
│   │   │   ├── Console.tsx       # PTB input, dry-run, risk, mint
│   │   │   ├── Evidence.tsx      # On-chain evidence viewer
│   │   │   └── Submission.tsx    # Hackathon submission info
│   │   ├── lib/
│   │   │   ├── sui.ts            # Sui RPC client, dry-run, tx builder
│   │   │   └── risk.ts           # Risk analysis engine
│   │   ├── theme.css             # Consent Glass theme tokens
│   │   ├── App.tsx               # Router
│   │   └── main.tsx              # Entry
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── contracts/
│   └── consent_copilot/
│       ├── Move.toml
│       └── sources/
│           └── consent_copilot.move   # ConsentReceipt module
├── scripts/
│   ├── deploy.ts                 # Publish to Testnet
│   └── seed-demo.ts              # Create demo receipts
├── deployments/
│   └── testnet.json              # Deploy output
├── doc/
│   ├── MVP.md
│   └── TECHNICAL_PLAN.md
└── README.md
```

## Smart Contract

The `ConsentReceipt` object stores:

| Field | Type | Description |
|-------|------|-------------|
| `signer` | `address` | Who signed the consent |
| `ptb_hash` | `String` | Hash of the reviewed PTB |
| `risk_score` | `u8` | 0-100 risk score from copilot |
| `accepted_at` | `u64` | Unix timestamp (ms) |
| `summary_hash` | `String` | Hash of risk summary shown to user |
| `status` | `u8` | 0 = active, 1 = revoked |

### Events

- `ConsentRecorded` — emitted on mint
- `ConsentRevoked` — emitted on revocation

## Quick Start

### Prerequisites

- Bun 1.3+
- Sui CLI 1.73+
- Node.js 24+

### Install

```bash
git clone <repo-url> ptb-consent-copilot
cd ptb-consent-copilot

# Install frontend dependencies
bun run install:app
```

### Deploy Contract

```bash
# Switch to testnet
sui client switch --env testnet

# Get testnet SUI if needed
sui client faucet

# Deploy
bun run testnet:deploy
```

### Seed Demo Data

```bash
bun run testnet:seed
```

### Run Locally

```bash
bun run dev
```

Open http://localhost:31722

## Verification

```bash
bun install
bun run build
bun run testnet:deploy
bun run testnet:seed
bun run dev
```

## Risk Analysis

The copilot's rule-based engine analyzes `DryRunTransactionBlockResponse`:

- **Asset flows**: Counts outgoing and incoming assets from balance changes
- **Permission changes**: Detects capability objects and package upgrades
- **Gas costs**: Flags transactions above 0.01 SUI
- **Pattern detection**: Scans PTB JSON for `transfer`, `public_transfer`, coin `split` patterns
- **Worst-case**: Describes the maximum downside

Score: 0-30 = Low, 31-65 = Medium, 66-100 = High

## UI Theme: Consent Glass

CSS variables define a clean, legal-doc-inspired interface:

| Token | Value |
|-------|-------|
| `--bg` | `#f0f5ff` |
| `--panel` | `rgba(255,255,255,0.75)` |
| `--accent` | `#2563eb` |
| `--danger` | `#dc2626` |
| `--success` | `#16a34a` |

## Testnet Deployment

| Resource | Value |
|----------|-------|
| Network | Sui Testnet |
| Package ID | *(run `bun run testnet:deploy`)* |
| Explorer | https://suiscan.xyz/testnet/ |

## License

MIT
