# NaFT Market — Natural Fungible Token Market

"農業に、もう一つの収穫を。" (A second harvest for agriculture.)

[日本語](README.md) · [Demo guide (Japanese)](docs/DEMO_GUIDE.md) · [Documentation](#documentation) · [NaFT Core (dMRV research platform)](https://github.com/Takzin1/NaFT)

NaFT Market is a research project on market infrastructure that connects the environmental value produced by primary industries to trading, settlement and, eventually, revenue for producers.

The current prototype uses synthetic assets and simulated settlement units (SIM-USDC, SIM-JPYC, SIM-JPY). It tests how a market can verify the evidence behind an environmental claim, match orders, settle trades, and stop and resume trading when that evidence is revoked. P82 adds simulated revenue distribution to a cooperative and synthetic producers and simulated yen payouts; a revocation freezes only the affected asset's unpaid allocations ([P82_IMPLEMENTATION_REPORT](docs/P82_IMPLEMENTATION_REPORT.md), in Japanese).

## Status

This README describes the P82 development branch (`feat/p82-producer-distribution-japan-settlement`, not merged), stacked on P81 ([PR #3](https://github.com/Takzin1/Natural-Fungible-Token-Market/pull/3)) and P81.5 ([PR #4](https://github.com/Takzin1/Natural-Fungible-Token-Market/pull/4)), both not merged. `main` still holds the earlier CLI prototype.

> Research sandbox. Only independently generated synthetic assets are traded, and settlement happens only in simulated units on an internal ledger. No real carbon credits, legal rights, real stablecoins, blockchain transactions or financial products are involved. There is no production settlement code path, and no environment variable can enable one.

## Screens

![Market overview: synthetic assets with evidence and trading status, and the research sandbox notice](docs/screenshots/01-market-overview.png)

![Demo flow in nine frames: listing, quote, fill and simulated settlement, evidence revocation, suspension, re-verification and resumption](docs/media/demo-flow.gif)

The animation is made of real screenshots taken by the browser end-to-end test. Each frame states the step and that assets are synthetic and settlement is simulated. The UI is in Japanese.

## Problem

Environmental value such as greenhouse-gas reduction or removal is produced on farms, grasslands and seaweed beds. The amount rests on measurement, reporting and verification (MRV) and on specific versions of methodologies and coefficients. Methodologies and coefficients are revised, and observations or human attestations can be replaced later.

When the evidence changes, a market has to decide what to do with assets that are already listed or traded. Without a record of which asset depends on which evidence package and methodology version, the only options are to halt everything, including unaffected assets, or to keep trading assets whose evidence no longer holds.

NaFT Market binds every asset to its evidence package and methodology version. Using the impact analysis exported by NaFT Core, it suspends only the affected assets. A suspended asset resumes after its successor evidence is verified and, where required, a person decides. Settled trades are never rewritten; they receive a risk notice.

The second problem is getting revenue back to producers, which needs evidence checks, trading, settlement and distribution to work as one chain. P81 implements trading and settlement in simulation; distribution is planned for P82.

## Users and use cases

Sandbox personas are selected from the user menu; there are no passwords and no identity checks.

| Persona (synthetic) | What they do | Screen |
| --- | --- | --- |
| Seller (producer cooperative) | Import and verify a NaFT evidence package, register a synthetic asset, list it | Seller |
| Buyer (food company, trading house) | Get a quote, place an order, check simulated settlement and holdings | Trade, Holdings |
| Risk officer | Decide on re-verification of suspended assets and on held settlements, with a recorded reason | Risk and audit |
| Market administrator | Relay NaFT Core change events, update pricing assumptions, halt the market | Risk and audit |

Researchers can follow evidence lineage in the evidence screen and [EVIDENCE_GATEWAY](docs/EVIDENCE_GATEWAY.md). Finance readers can check ledger and settlement rules in [STABLECOIN_SETTLEMENT](docs/STABLECOIN_SETTLEMENT.md) and [LEGAL_AND_COMPLIANCE_BOUNDARIES](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md). Engineers can start with [ARCHITECTURE](docs/ARCHITECTURE.md) and [TEST_REPORT](docs/TEST_REPORT.md). These documents are in Japanese.

## What works today

Each feature below is covered by automated tests.

| Feature | Details |
| --- | --- |
| Evidence import | NaFT Core Compiler Package Envelopes and BlueCarbon Bridge v1 receipts. Checks: SHA-256 of canonical JSON, an independently pinned expected hash and source commit, methodology version, evidence manifest, provenance graph, binding of human decisions, successor lineage |
| Synthetic asset registry | Separate identifier kinds and independent state axes (certification, registry, rights, retirement, evidence, market, double counting). Quantities are declared by the registrant, never derived from research estimates. One active asset per research claim |
| Trading | Per-asset order books with price-time priority limit orders, partial fills only for divisible lots, self-trade prevention, reservations, cancellation, market halt |
| Simulated settlement | Delivery versus payment through per-settlement clearing accounts on a double-entry ledger; fees, failures and retries, idempotency keys, hold and unwind |
| Pricing | BigInt fixed point, no floating point in amounts. FX and peg values are assumptions with expiry and confidence; stale or anomalous values stop new orders and settlement |
| Evidence changes | Affected assets are found from NaFT impact classification and provenance graphs and suspended alone; open orders are cancelled and unsettled trades held. An unknown scope or a gap in the event sequence suspends all assets from that source |
| Records and recovery | Every command, including rejections, goes to a hash-chained audit log and an fsync'ed append-only journal that is replayed and compared on start. After a SIGKILL the server restarts without losing acknowledged commands |
| Producer distribution (P82) | Shares declared by the cooperative and approved by a different person; BigInt largest remainder; gross = market fee + seller receipt and seller receipt = MRV cost + coop fee + holdback + rounding + Σ allocations, exact to the minor unit; freeze on revocation, restore on resume; corrections and delisting as new records |
| Simulated yen payouts (P82) | Yen ledger, bank-transfer workflow simulation (assumed 15:00 JST cutoff, synthetic business-day calendar, T+0/T+1, arrival notice, recall, retry), simulated tokens. No bank or chain connection |
| API and UI | 65 HTTP routes (30 of them change state) with an OpenAPI document, and nine Japanese screens |

A matching hash shows that the imported bytes equal an independently pinned value. It does not prove that observations are authentic, scientifically valid or backed by legal rights.

## Relationship to NaFT Core

[NaFT Core](https://github.com/Takzin1/NaFT) is an independent dMRV research platform. It manages the evidence behind environmental claims, keeps methodology history, and identifies which claims need re-verification and why. NaFT Market does not load NaFT Core code at runtime; it reads files that NaFT Core exports (an evidence bundle and trusted pins). The export script is in [NaFT PR #136](https://github.com/Takzin1/NaFT/pull/136) (not merged). Research estimates, kept as `calculation.result = null` in NaFT Core, are never used for market quantities or prices.

## Architecture

```mermaid
flowchart LR
  subgraph Web["Browser (apps/market-web)"]
    UI["Seven screens<br/>display text in messages-ja.js"]
  end
  subgraph Api["HTTP API (apps/market-api)"]
    SRV["server.mjs<br/>Host and Origin checks, sessions,<br/>roles, body validation, rate limits"]
  end
  subgraph Core["MarketService (packages/market-core)"]
    EXE["execute()<br/>role → validation → handler → audit → journal"]
  end
  subgraph Eng["Engines (packages)"]
    E1["registry / evidence-gateway"]
    E2["matching / ledger / settlement"]
    E3["pricing / risk"]
  end
  J[("journal.jsonl<br/>hash chain, fsync")]
  N["NaFT Core (separate repository)"]
  UI -- "JSON, bearer token" --> SRV --> EXE --> Eng
  EXE --> J
  N -. "evidence bundle and trusted pins (files)" .-> E1
```

Evidence flow, settlement and state diagrams are in [ARCHITECTURE](docs/ARCHITECTURE.md).

## Quick start

No dependencies, no `npm install`, no API keys.

| Node.js | Status |
| --- | --- |
| 22, 24 | Recommended (LTS); tested locally and in CI |
| 20 | Tested locally and in CI; end of life since April 2026, not recommended |

```sh
npm test                 # unit, integration, security, race and recovery tests
npm start                # http://127.0.0.1:8790/ (journal in .nftm-data/)
npm run start:memory     # in-memory, fresh state on every start
npm run test:e2e         # browser E2E (needs Playwright and Chromium; prints SKIPPED otherwise)
npm run bench:quick      # benchmark correctness gates only
npm run demo             # pre-P81 CLI demo, kept for compatibility
npm run demo:connected   # pre-P81 NaFT BlueCarbon demo, kept for compatibility
```

For the E2E run, install Playwright outside the repository dependencies: `npm install --no-save playwright@1.63.0 && npx playwright install chromium`.

## Quality, tests and benchmarks

| Check | Result | Conditions |
| --- | --- | --- |
| `npm test` | 117 of 117 pass (including the 21 tests that predate P81 and the 86 of P81) | Node.js 20.20.2, 22.23.4, 24.22.3 (local) |
| Python oracle for distribution | 1,503 cases agree with the JavaScript engine | Python 3 `fractions` |
| `npm run test:e2e` | 16 of 16 P81 steps and 13 of 13 P82 steps pass | Chromium 153 (Playwright 1.63.0), desktop and 375 px widths |
| GitHub Actions (P81 PR #3, `76e6617`) | Tests on Node 20, 22, 24 and E2E pass; P82 is checked on its PR | — |

The E2E also checks text contrast (WCAG AA), the 375 px layout and visible keyboard focus. Firefox, Safari, real phones and screen readers are not tested.

Benchmarks use synthetic data on one cloud VM (Intel Xeon 2.30 GHz, 4 vCPUs, Node.js 22.23.4), five runs in fresh processes. They are not claims about production throughput or real-world effects.

| Measurement | Median (range over 5 runs) |
| --- | --- |
| Import and register 10,000 synthetic assets | 1,774 ms (1,637–1,889) |
| One fill with simulated settlement, 10,000 assets (p50) | 0.089 ms (0.088–0.096) |
| Revocation event to the next order being refused (HTTP, p50) | 2.16 ms (1.47–2.31) |
| 5,000 concurrent requests | 2,761 req/s (2,439–4,115); ledger conservation, no negative balances, valid audit chain |

## Not implemented and limits

| Item | Status |
| --- | --- |
| Offset of recovery claims, period-based distribution, automatic holdback release, invoice fields | Not implemented (distribution is per trade; recovery claims are records only) |
| Real bank transfers, official holiday data | Not implemented (payouts are simulated; the calendar is synthetic and unverified) |
| Node-level selective control (NaFT `eiApplyChange`) | Not implemented; design D of the research plan |
| Live link to NaFT Core | Not implemented; offline files only |
| Independent distribution of trusted pins | Not implemented; demo pins come from the same export as the bundle |
| Testnet settlement | Not implemented; the adapter only has gates and an empty allowlist |
| Identity checks, real authentication, custody, certified registries | Out of scope for the research sandbox |
| Multiple writer processes, journal snapshots | Not implemented; one process writes one journal |

| | Real environmental-asset trading | NaFT Market (research sandbox) |
| --- | --- | --- |
| Assets | Certified credits issued on a registry | Synthetic assets, always "not certified" |
| Settlement | Bank transfers, real electronic payment instruments | Simulated units on an internal ledger; producer payouts are simulated too |
| Rights | Transfer of legal rights | Mock confirmation by a synthetic registry |
| Participants | Identity and sanctions checks | Sandbox persona selection only |
| Regulation | May fall under payment and financial regulation | Research prototype that moves no real value |

## Documentation

All documents in `docs/` are in Japanese. Start with [ARCHITECTURE](docs/ARCHITECTURE.md), [P81_IMPLEMENTATION_REPORT](docs/P81_IMPLEMENTATION_REPORT.md), [TEST_REPORT](docs/TEST_REPORT.md), [BENCHMARK_REPORT](docs/BENCHMARK_REPORT.md), [CODE_AUDIT_P81](docs/CODE_AUDIT_P81.md), [SECURITY_MODEL](docs/SECURITY_MODEL.md), [LEGAL_AND_COMPLIANCE_BOUNDARIES](docs/LEGAL_AND_COMPLIANCE_BOUNDARIES.md) and [P82_PLAN](docs/P82_PLAN.md). P82: [P82_IMPLEMENTATION_REPORT](docs/P82_IMPLEMENTATION_REPORT.md), [PRODUCER_DISTRIBUTION_ENGINE](docs/PRODUCER_DISTRIBUTION_ENGINE.md), [JAPAN_NATIVE_SETTLEMENT](docs/JAPAN_NATIVE_SETTLEMENT.md), [P82_SECURITY_AND_INVARIANTS](docs/P82_SECURITY_AND_INVARIANTS.md), [P82_BENCHMARK_REPORT](docs/P82_BENCHMARK_REPORT.md), [P82_DEMO_GUIDE](docs/P82_DEMO_GUIDE.md), [MITOU_ADVANCED_2027_RESEARCH_PLAN](docs/MITOU_ADVANCED_2027_RESEARCH_PLAN.md), [RELATED_WORK_AND_NOVELTY](docs/RELATED_WORK_AND_NOVELTY.md), [CLAIMS_EVIDENCE_MATRIX](docs/CLAIMS_EVIDENCE_MATRIX.md), [RESEARCH_REPRODUCIBILITY](docs/RESEARCH_REPRODUCIBILITY.md). The API is described in [openapi.json](docs/openapi.json).

## License and related repositories

**No LICENSE file is provided intentionally.** Public visibility on GitHub does **not** mean open-source licensing. No general permission to copy, redistribute, modify or sell NFTM source code is granted by this repository. GitHub's Terms of Service still govern platform features such as viewing and forking.

NaFT upstream is separately licensed (MIT). `fixtures/naft/` contains synthetic files generated by NaFT Core; the NaFT MIT notice is preserved in [NOTICE.md](NOTICE.md). No NaFT source code is vendored.

Third-party data and methodology rights require separate checks.

This repository is a research prototype, not legal, investment or environmental certification advice.

`.claude/skills/yomiyasu/` is a copy of [nanaism/yomiyasu](https://github.com/nanaism/yomiyasu) (MIT) with its licence files.

Related: [NaFT Core](https://github.com/Takzin1/NaFT), [NaFT_BlueCarbon_MRV_Edition](https://github.com/Takzin1/NaFT_BlueCarbon_MRV_Edition), [NaFT-IEEE_Climate_Hackathon_Edition](https://github.com/Takzin1/NaFT-IEEE_Climate_Hackathon_Edition).
