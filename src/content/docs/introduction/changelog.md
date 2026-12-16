---
title: "Changelog"
description: "Changes to the Xynthex APIs and protocols, by release."
sidebar:
  order: 9
---

Xynthex follows semantic versioning for its public protocols. Within a protocol version, the server may add optional fields to a message; clients must ignore fields they do not know and keep enumerated values they do not know as unknown, never as an error.

## 1.1.4 (2026-12-16)

- Web terminal stability fixes for order session reopen after an operator close and Depth tab persistence across reloads.

## 1.1.2 (2026-12-15)

- REST order entry uses a dedicated session slot per account on every path, separate from web, WebSocket, FIX and SBE session limits.
- Scoped API key enforcement returns `403 MissingScope` when an account-only key calls an `orders` write endpoint.
- Trigger rejection answers over REST normalize `reason` to PascalCase while preserving the WebSocket report format.
- Strict JSON request body validation on `/auth/*` endpoints.

## 1.1.0 (2026-12-15)

- **REST order entry**: `POST /api/v1/orders`, `GET /api/v1/orders`, `DELETE /api/v1/orders` (mass cancel), `GET`/`PUT`/`DELETE /api/v1/orders/{orderId}`, `GET`/`PUT`/`DELETE /api/v1/client-orders/{clOrdId}`, `POST /api/v1/triggers`, `DELETE /api/v1/triggers/{clOrdId}`, `GET /api/v1/fills`, and `GET`/`DELETE /api/v1/session` ([Place order](/rest/orders/place-order/)).
- **Order flags and mass cancel on every gateway**: `postOnly`, `reduceOnly` on plain orders, and mass cancel across REST, WebSocket, FIX 4.4 and SBE.
- **FIX trigger OCO groups**: one-cancels-other grouping for conditional trigger orders over FIX 4.4.
- **Scoped API keys and revocation**: API keys carry explicit scopes, and revoking a key closes its active sessions.
- **Edge rate limits**: per-gateway rate limits across REST and streaming protocols.
- **Predicted funding**: added `predicted` (`PredictedFunding`) to `GET /api/v1/funding/{id}` and `predictedFunding` to WebSocket `mark`.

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
