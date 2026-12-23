---
title: "What is Xynthex"
description: "What Xynthex is: one underlying settled in USDC, spot, dated futures, a perpetual and option chains on a deterministic, replayable venue."
sidebar:
  label: "Overview"
  order: 1
---

Xynthex is a deterministic exchange simulator built by QuantStratum. It runs a complete crypto style derivatives venue on one synthetic underlying, **XYZ**, with every price quoted and every contract settled in **USDC**. In-process liquidity agents make and take liquidity around a simulated fundamental price; you connect to the same books over REST, WebSocket, FIX 4.4 or SBE and trade against them.

Every input that reaches the venue is recorded, and every run can be replayed bit for bit. Nothing on the venue is a real asset: balances are simulated and carry no value.

## Products

All instruments share the underlying `XYZ`, the quote currency `USDC` and the settlement currency `USDC`. Prices are per one unit of XYZ.

| Product | Symbol | Contract size | Tick | Lot | Settlement |
|---|---|---|---|---|---|
| Spot | `XYZ-USDC` | 1 XYZ | 0.01 USDC | 0.001 XYZ | Delivery versus payment at the fill |
| Dated future | `XYZ-YYYYMMDD` | 0.01 XYZ | 0.01 USDC | 1 contract | Cash, at the index TWAP of the settlement window |
| Perpetual | `XYZ-PERP` | 1 XYZ | 0.01 USDC | 1 contract | No expiry; funding every 8 hours |
| European option | `XYZ-YYYYMMDD-STRIKE-C` / `-P` | 0.1 XYZ | 0.01 USDC | 1 contract | Cash, automatic exercise strictly in the money |

The values above are the instrument terms of Xynthex 1.0.0. Every instrument definition carries its own `contractSize`, `tick`, `lot`, `minQty` and `maxQty`; read them from the definition rather than hard coding them. See [Instruments](/concepts/instruments/) and [Precision](/concepts/precision/).

A full listing holds 647 order books:

- 1 spot book;
- 5 dated futures, chosen from weekly, monthly and quarterly expiries;
- 1 perpetual;
- 8 option expiries (two daily, two weekly, two monthly, two quarterly), each with 40 integer strikes, calls and puts: 640 option books.

Expiries are at 08:00 UTC on the simulated clock. Futures and options of one expiry settle at the same price: the time weighted average of the index over the 30 minute settlement window that ends at the expiry.

## Deterministic runs

The venue is a single sequencer that applies one input at a time: orders, cancels, session opens and closes, deposits and its own scheduled steps (index, marks, funding, expiries). Matching, balances, fees and settlement use integer and exact decimal arithmetic, and option marks come from a pinned pricing kernel, so the same inputs always give the same outputs.

A **run** is one recorded stretch of the market:

1. The run starts (phase `starting`, then `live`) and takes inputs from the gateways in real time. The simulated clock runs at speed `k` relative to wall time (`k = 1` on the public venue).
2. At its planned end the run stops taking inputs. It is **closed** (phase `sealing`): its input tape and the hash of its outputs are written, and every connection is ended with `runEnded`.
3. In the background, a verifier replays the recorded inputs through a fresh venue and compares the output hash. The result is published as `previous.verification` (`verifying`, `verified`, `mismatch` or `unverifiable`) in `GET /api/v1/status` and in the WebSocket `runStatus`.
4. The next run starts at once. It continues the simulated clock and the index from where the previous run ended, and every account keeps its balances and its positions, matched by `symbol`. Open orders and triggers do not carry over: place them again in the new run. See [Runs and sessions](/concepts/runs-and-sessions/#what-carries-over-between-runs).

On the public venue a run lasts 1,200 seconds of simulated time (20 minutes at `k = 1`). Read the current run's `startT`, `endT`, `startWall` and `endWall` from the public status endpoint; never assume a fixed schedule. See [Runs and sessions](/concepts/runs-and-sessions/).

## Interfaces

| Interface | Use |
|---|---|
| REST | Reference data, books, trades, marks, funding, candles, run status, fills, and order/trigger entry over HTTPS. |
| WebSocket | Streaming market data, order entry and the account view on one JSON protocol. |
| FIX 4.4 | Order entry and execution reports over TLS. |
| SBE | Binary order entry over FIXP, and binary market data. |

One API key, created in the web application, authenticates every interface. See [Endpoints](/introduction/endpoints/) and [Authentication](/concepts/authentication/).

## Who it is for

- **Strategy developers** who need a realistic, always on venue with spot, futures, a perpetual and options on one underlying, and outcomes that can be reproduced exactly.
- **Researchers** studying market microstructure, liquidation and funding dynamics, where every run is an auditable, replayable record.
- **Integration and QA teams** testing FIX, SBE and WebSocket clients against an exchange that behaves the same way every time.
- **Educators and students** who want to trade a full derivatives venue without real money.

## Next steps

- [Quick start](/introduction/quick-start/): a temporary account, an API key and a first order in a few minutes.
- [Endpoints](/introduction/endpoints/): hosts, ports and transports.
- [Accounts and API keys](/concepts/accounts-and-keys/) and [Authentication](/concepts/authentication/).
