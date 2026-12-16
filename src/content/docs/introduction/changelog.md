---
title: "Changelog"
description: "Changes to the Xynthex APIs and protocols, by release."
sidebar:
  order: 9
---

Xynthex follows semantic versioning for its public protocols. Within a protocol version, the server may add optional fields to a message; clients must ignore fields they do not know and keep enumerated values they do not know as unknown, never as an error.

## 1.2.4 (2026-12-16)

- **Runs lifecycle documentation and notices**: documented default run length, what resets vs carries over at each new run (balances reset to opening funds plus deposits; positions, orders, triggers and fills clear; candles and API keys persist), why no series expires inside a run (series whose `08:00 UTC` expiry falls in the run window are not listed), and per-run instrument id renumbering ([Runs and sessions](/concepts/runs-and-sessions/)). The web's "New run started" notice and login page reflect the balance reset.
- **Web sealing summary**: the rPnL tile color now matches the rounded value (losses under half a cent no longer render `0.00` in red).

## 1.2.3 (2026-12-16)

- **Named 400 errors on REST order routes**: every `400` on REST order and trigger routes now includes optional `param` and `detail` fields while keeping `outcome` and `reason` unchanged, returning the order answer shape on write routes (`reports: []` for malformed JSON or schema errors). Enum values (`side`, `ordType`, `tif`, `source`, `op`) are accepted in any case, and non-numeric order or client path ids return JSON `400` ([REST overview](/rest/overview/#errors)).
- **Web terminal**: Positions panel columns fit at 1054 px with horizontal scroll for wider tables, ticket state restores after a position Close, "Realized this run" falls back to open positions' `rPnL net` when fills are absent, and the TP/SL form names invalid fields (such as off-tick prices).

## 1.2.2 (2026-12-16)

- **Web Positions panel and rPnL net**: the web terminal's Positions panel reads average entry (`entryPrice`), uPnL and realized PnL directly from the WebSocket `collateral.positions` view (with fills derivation as fallback) and labels the realized PnL column **rPnL net** (`realised` minus `fees`, before funding; see [Positions and option Greeks](/concepts/positions-and-greeks/)).
- **Web position Close button**: prepares a Market `reduceOnly` order on the opposite side for the full position size from any ticket mode (including the Stop tab).

## 1.2.1 (2026-12-16)

- **Portfolio Greeks totals**: [`GET /api/v1/positions?includeGreeks=true`](/rest/account/list-positions/) now includes the linear `delta` (`lots * lot * contractSize`) of spot, future and perpetual positions in per-underlying `greeks` totals (with `gamma`, `vega`, `theta` = `0`); pass `kind=option` for options alone.
- **Named bad parameters and `positionId` validation**: `400 Unsupported` on `/positions`, `/positions/{positionId}` and `/fills` now includes optional `param` and `detail` fields; `kind` is accepted in any case; an invalid `positionId` format on [`GET /api/v1/positions/{positionId}`](/rest/account/get-position/) returns `400 Unsupported` (`param: "positionId"`) instead of `404`. Unknown query parameters are ignored.
- **Per-position margins**: under M2 margin rules, every REST position row carries `im` and `mm` (`"0"` for spot and long options).
- **Reduce-only trigger auto-cancel**: a `reduceOnly` trigger is cancelled (`ReduceOnly`) across every protocol as soon as a trade closes its position or flips it to the trigger's own side.
- **Two `seq` clocks and units**: documented the distinction between top-level `seq` and `collateral.seq` on [`GET /api/v1/account`](/rest/account/get-account/), plus a full units reference table in [Positions and option Greeks](/concepts/positions-and-greeks/) and updated web session/cookie descriptions in [Accounts and API keys](/concepts/accounts-and-keys/).

## 1.2.0 (2026-12-16)

- **REST account view and positions** (issue #38, ADR 0024): added [`GET /api/v1/account`](/rest/account/get-account/), [`GET /api/v1/positions`](/rest/account/list-positions/) (with `instrument`, `underlying`, `kind`, `positionId`/`ids` up to 200, keyset paging `limit`/`cursor`/`next`, and `includeGreeks=true`) and [`GET /api/v1/positions/{positionId}`](/rest/account/get-position/) (`404 UnknownPosition`, S1 code 34).
- **Position economics and option Greeks**: added `positionId`, `basis`, `entryPrice`, `mark`, `upnl`, `realised`, `fees`, `funding`, `im` and `mm` on REST positions (and `collateral.positions` on WebSocket account view), plus on-demand undiscounted Black 76 option Greeks (`forward`, `iv`, `unit`, `position`, and per-underlying `greeks` totals) on REST ([Positions and option Greeks](/concepts/positions-and-greeks/)).
- **ADL closes over REST**: [`GET /api/v1/fills`](/rest/orders/list-fills/) accepts `adl=true` to include `adlClose` reports alongside fills.

## 1.1.6 (2026-12-16)

- Documented one-way netted positions (one signed net position per account and instrument; hedge mode tracked in issue #35) and REST order entry walkthroughs.

## 1.1.5 (2026-12-16)

- Temporary accounts can mint a reusable sign-in token (**Account > Profile & Funds > Sign in again later**; `trade` scope, labelled `sign-in`) to reconnect via the login page's **Account token** field. Logging out still deletes a temporary account and its keys; close the tab instead to keep it active.

## 1.1.4 (2026-12-16)

- Web terminal stability fixes for order session reopen after an operator close and Depth tab persistence across reloads.

## 1.1.2 (2026-12-15)

- REST order entry uses a dedicated session slot per account on every path, separate from web, WebSocket, FIX and SBE session limits.
- Scoped API key enforcement returns `403 MissingScope` when an `account`-only key calls `/api/v1` (which requires the `trade` scope).
- Strict JSON request body validation on `/auth/*` endpoints with JSON error responses, and `capped` flag on `POST /auth/api-keys` when a requested expiry is capped.
- Trigger rejection answers over REST normalize `reason` to PascalCase while preserving the WebSocket report format.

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
