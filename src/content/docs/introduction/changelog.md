---
title: "Changelog"
description: "Changes to the Xynthex APIs and protocols, by release."
sidebar:
  order: 9
---

Xynthex follows semantic versioning for its public protocols. Within a protocol version, the server may add optional fields to a message; clients must ignore fields they do not know and keep enumerated values they do not know as unknown, never as an error.

## 1.0.1 (2026-12-14)

Fixes from the first days of the public venue. No protocol change: every message and field of 1.0.0 is unchanged.

- Accounts are kept across runs: an account the venue has admitted is declared again at the start of each new run, with its opening balances plus the deposits accepted since, so a client that reconnects with its token opens an order session at once ([Accounts in a new run](/concepts/runs-and-sessions/#accounts-in-a-new-run)).
- An order session opened right after the `welcome` is no longer refused with `SessionLimit`: the account view and the order session have separate waits.
- Accounts opened during a run get their collateral view.
- The subscribe snapshot of an instrument carries its last mark and funding rate at the snapshot's `instSeq`.
- The API key list (`GET /auth/api-keys`) returns the last 4 characters of each token in `suffix`.

## 1.0.0 (2026-12-14)

Baseline release of the public venue and its APIs.

### Venue

- One underlying, `XYZ`, quoted and settled in `USDC`: spot `XYZ-USDC`, five dated futures, the perpetual `XYZ-PERP` and European option chains (8 expiries, 40 strikes each), 647 order books in total.
- Deterministic runs: every input is recorded, each run is closed and then verified by replay in the background, and the verification result is published in the run status.
- Fees per instrument class (linear and options), perpetual funding every 8 hours, cash settlement at the index TWAP of a 30 minute window.

### Accounts and authentication

- Self service accounts: temporary accounts (deleted on logout or after 24 hours of inactivity) and Google accounts.
- Unified Ed25519 API keys, created in the web application, valid on REST, WebSocket, FIX 4.4 and SBE.
- Account profiles Retail (one order session) and Market Maker (two concurrent order sessions).
- Deposits of USDC and XYZ into the live run from the web application.

### Protocols

- REST API `v1` (read only) at `https://xynthex.quantstratum.com/api/v1`.
- WebSocket protocol `1` at `wss://xynthex.quantstratum.com/ws`: market data, order entry, trigger orders and the account view.
- FIX 4.4 over TLS on port 9878.
- SBE schema 22617 version 3: order entry over FIXP on port 9879, market data on port 9880.
- One set of reject reason names and numbers shared by every protocol. See [Errors](/concepts/errors/).
- Rate limiting is implemented but disabled. See [Rate limits](/concepts/rate-limits/).
