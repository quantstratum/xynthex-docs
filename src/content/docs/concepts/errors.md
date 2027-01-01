---
title: "Errors"
description: "Every reject and refusal reason on Xynthex, with its number, where it occurs, what it means and what to do."
sidebar:
  order: 10
---

Xynthex uses one set of reason names on every gateway. Each name has a stable number; numbers are only ever appended.

## How reasons are carried

| Gateway | Carries | Example |
|---|---|---|
| WebSocket | `reason` (the name), plus `subCode` and `text` on order rejects | `"reason":"BookRefused","text":"InsufficientLiquidity"` |
| REST | HTTP status and `{"reason":"<name>"}` | `401 {"reason":"NotAuthorized"}` |
| FIX 4.4 | `Text (58)` = the name, then `:` and the detail if any; `OrdRejReason (103)` or `CxlRejReason (102)` derived from it | `58=BookRefused:InsufficientLiquidity` |
| SBE | `reason` as a `uint16` number, `subCode` for the detail | `reason=12` |

A reason may carry a **detail** after a colon, for example `RunEnded:sealing` or `IngressFull:hub`. Match on the part before the colon; treat the detail as information. Treat an unknown name as a generic refusal, never as success. On FIX, `Text (58)` is authoritative; the numeric FIX codes are coarse (`OrdRejReason`: `1` unknown instrument, `2` not active, `3` insufficient collateral, `5` unknown order reference, `6` duplicate, `11` unsupported, `13` quantity; otherwise `99`).

## Reason reference

| No. | Name | Where | Meaning | What to do |
|---|---|---|---|---|
| 0 | `UnknownInstrument` | New order, trigger, REST 404, subscribe | The instrument id is not listed in this run | Resolve the symbol again for this run |
| 1 | `NotActive` | New order, replace | The instrument is `Halted`, `Settling` or `Expired` | Wait for `Active`; for an expired instrument, use the next expiry |
| 2 | `DuplicateClOrdId` | New order, trigger | The session already used this `clOrdId` in this run | Use a new `clOrdId` for every order |
| 3 | `QuantityOutOfRange` | New order, replace, trigger | Quantity outside `[minQty, maxQty]` (and not a dust close) | Size within the instrument's limits |
| 4 | `ZeroPrice` | New order, replace | A limit price of 0 | Send a positive price in ticks |
| 5 | `ZeroQuantity` | Replace | A replace to quantity 0 | Cancel instead |
| 6 | `RateLimited` | Order entry, REST (HTTP 429) | Over the per-account or per-IP request rate limit (enabled by default; see [Rate limits](/concepts/rate-limits/)) | Wait for `Retry-After` (or back off) and retry |
| 7 | `InsufficientCollateral` | New order, replace | The pre-trade check failed | Reduce size, cancel resting orders or deposit funds; see [Margin](/concepts/margin-and-liquidation/#pre-trade-checks) |
| 8 | `AdmissionOther` | New order, replace | Another admission refusal; the detail names it | Read the detail |
| 9 | `NoOppositePrice` | Market order | The opposite side of the book is empty | Use a limit order or wait for liquidity |
| 10 | `CollarOverflow` | Market order | The collared limit does not fit a price | Use a limit order |
| 11 | `OrderIdExhausted` | New order | The venue ran out of order ids | Retry in the next run |
| 12 | `BookRefused` | New order, replace | The book refused the order; the detail names why (below) | See the detail |
| 13 | `PriceBand` | New order, replace | The price is beyond the instrument's price band, or the option book refused it | Price within the band ([Orders](/concepts/orders/#price-band)) |
| 14 | `LeafRefused` | New order (options) | The option book refused the order for another reason | Retry; report it if it persists |
| 15 | `UnknownOrder` | Cancel, replace | The order is finished or never existed | Refresh your open orders (account view) |
| 16 | `NotOwner` | Cancel, replace, trigger cancel | The order or trigger belongs to another account or session | Cancel or replace only your own; replace only from the owning session |
| 17 | `SessionNotOpen` | Cancel, replace | The session is not open at the venue | Open a session |
| 18 | `SessionAccountMismatch` | Any order | FIX `Account (1)` differs from the session's account | Omit `Account (1)` or send the session's account |
| 19 | `IngressFull` | Any request, session open | The venue's input queue, or the session's in-flight limit (256), is full; `:hub` when the market data hub could not answer or the feed has released nothing yet at run start (FIX also refuses `IngressFull` before the first release) | Not recorded; retry after a short backoff |
| 20 | `SessionLimit` | Session open, subscribe | The account has its maximum of order sessions, a second `openSession` on one connection, a session open not confirmed in time (FIX, SBE), or `:subscribers` when the feed is full | Close another session, use Market Maker, or retry |
| 21 | `InvalidClOrdId` | New order, trigger | `clOrdId` is 0 or malformed | Use 1 to 18446744073709551615, as a decimal string |
| 22 | `InvalidPrice` | New order, trigger, replace | Malformed price, a FIX price off the tick, a market order with a price, a zero trigger level | Send integer ticks (FIX: a decimal on the tick) |
| 23 | `InvalidQuantity` | New order, trigger | Quantity 0 or malformed | Send a positive integer number of lots |
| 24 | `UnknownOrderRef` | Cancel, replace | The `clOrdId` is not a live order of this session | Use `orderId`, or the latest `clOrdId` (FIX) |
| 25 | `Unsupported` | Any | A value or feature that is not supported: an unknown `side`, `tif`, `ordType` or `by`, a wrong protocol version, FIX post only or iceberg, a bad Logon; with a detail: `:feed`, `:instruments` (too many in one subscribe), `:history` (history store unavailable) | Fix the request |
| 26 | `RunEnded` | Any | The run has ended; `:sealing` while it is being closed | Reconnect to the next run |
| 27 | `NotLoggedOn` | Order request | No order session is open on this connection | Send `openSession` first |
| 28 | `NotAuthorized` | Authentication, REST | Missing, malformed, expired or revoked token, or a token for another account | Create a new API key; check `Username (553)` |
| 29 | `UnknownAccount` | Session open | The account is not open in the current run | Have the account admitted (sign in to the web application), then retry; see [Runs and sessions](/concepts/runs-and-sessions/#accounts-in-a-new-run) |
| 30 | `NotExternal` | Session open, REST account endpoints | The account may not trade or has no account data in this run (venue accounts, or an account not admitted) | As for `UnknownAccount` |
| 31 | `ReduceOnly` | New order, replace | The account is not Healthy and the order would increase risk | Reduce positions or deposit funds |
| 32 | `PostOnlyWouldCross` | New order, replace | A `postOnly` limit order or replace would cross the book and take liquidity | Reprice passively or drop `postOnly` |
| 33 | `ReduceOnlyWouldIncrease` | New order, replace | A `reduceOnly` order or replace would increase the account's position instead of reducing it | Size within the opposite open position or drop `reduceOnly` |
| 34 | `UnknownPosition` | REST 404 | The requested `positionId` has no open position (unknown or flat) | Refresh open positions via `GET /api/v1/positions` |
| 35 | `PositionSide` | New order, trigger (REST 422, WS, FIX, SBE) | Missing `positionSide` on a derivative in `hedge` mode (FIX/SBE return `Unsupported` when omitted), or `positionSide` sent in `oneWay` mode or on spot | Pass `"long"` or `"short"` on derivatives in `hedge` mode only; omit it in `oneWay` mode and on spot |
| 36 | `InvalidDisplayQty` | New order, replace (REST 422, WS, FIX, SBE) | Iceberg `displayQty` (FIX `MaxFloor`) is `0`, below `minQty`, above `qty`, below `qty / 100`, or set on a market/IOC/FOK order | Use a `gtc` limit order with `displayQty` in `[max(minQty, ceil(qty / 100)), qty]` |

## BookRefused details

The detail after `BookRefused:` (WebSocket `text`; the book's code is in `subCode`):

| Detail | Meaning |
|---|---|
| `InsufficientLiquidity` | An IOC with nothing to match, or a FOK that cannot fill completely |
| `SelfTradePrevention` | The order would have matched the account's own resting order before any fill |
| `InvalidPrice`, `InvalidQuantity`, `InvalidPriceLevel`, `OrderSizeOutOfRange` | The book refused the price or size |
| `RiskMaxOpenOrders`, `RiskMaxNotional`, `RiskPriceBand`, `KillSwitchActive` | A book risk control refused the order |
| `ReserveResidualWouldBeDiscarded`, `StopOrdersUnsupported`, `StopWouldTrigger`, `InvalidStopTerms` | Book features Xynthex does not use; not expected |
| `MatchAborted`, `CapacityExceeded`, `CounterExhausted`, `FeeOverflow`, `NotionalOverflow`, `ModifyRolledBack`, `ModifyOrderLost`, `RiskRejectedAfterTrades`, `MissingUserId`, `DuplicateOrderId`, `Other` | Internal refusals; retry, and report them if they persist |

## Trigger rejects

`triggerRejected` uses its own lower case reasons:

| `reason` | Meaning |
|---|---|
| `unknownAccount` | The account is not open in this run |
| `unknownInstrument` | The instrument is not listed |
| `invalid` | Zero quantity, level or price, a level or price that does not fit, or an expired instrument |
| `duplicateClOrdId` | The session already used the `clOrdId` |
| `quantityOutOfRange` | Quantity outside `[minQty, maxQty]` |
| `unknownTrigger` | Cancel of a trigger that is gone |
| `notOwner` | Cancel of another session's trigger |
| `session` | The session is not open |

## REST errors

| Status | `reason` | Meaning |
|---|---|---|
| 400 | `Unsupported` | A bad query parameter (`limit`, `tf`, `from`, `to`, `segment`) |
| 401 | `NotAuthorized` | Missing or invalid token |
| 403 | `MissingScope` | Token lacks the `trade` scope required for `/api/v1` (for example, an `account`-only API key) |
| 403 | `NotExternal` | Account endpoint (`/account`, `/positions`, `/triggers`, `/equity`, `/orders`) for an account that has no data in this run |
| 404 | `UnknownInstrument` | The instrument id or symbol is not known |
| 404 | `UnknownPosition` | The `positionId` has no open position (unknown or flat) |
| 409 | `OpenPosition`, `LiveOrder`, `OpenTrigger` | `PUT /api/v1/account/position-mode` while the account holds an open derivative position, live derivative order, or open derivative trigger |
| 413 | `Unsupported` | Request body exceeds 2 MB (`param: "body"`, `detail: "at most 2 MB"`) |
| 429 | `RateLimited` | Per-account or per-IP rate limit exceeded; check `Retry-After` |
| 502, 504 | none (`{"error":"gateway unavailable"}`) | Public proxy could not reach the server (for a few seconds at each run change or deploy) or timed out; on direct port `8444` the body is plain text (`Bad Gateway`), so branch on status; retry reads after 1 to 2 s and check orders by `clOrdId` before resending |
| 503 | `IngressFull:hub` | The market view is not ready (for example before the feed's first release at run start); retry |
| 503 | `RunEnded`, `RunEnded:sealing` | The run has ended |
| 503 | `Unsupported:history` | The history store is unavailable |
| 503 | `Unsupported:feed` | The token's feed has no view |

## Account service errors

The web account endpoints answer JSON `{"error":"<message>"}`:

| Status | Message | Meaning |
|---|---|---|
| 400 | `label must be 1..=64 chars` | API key label empty, too long, or contains a control or text direction character |
| 400 | `deposit must be positive` | Both amounts zero, or a negative amount |
| 400 | `deposit exceeds limit` | An amount above `1000000000000000` base units |
| 401 | `not signed in`, `session expired` | Sign in again |
| 403 | `guest accounts disabled` | Temporary accounts are not available |
| 404 | `api key not found` | Revoking a key that does not exist |
| 413 | `body too large` | Request body exceeds 2 MB |
| 429 | `rate limited` | Too many requests; back off and retry |
| 500 | `logout failed` | `POST /auth/logout` when the account store fails: the session stands and the cookie is kept; retry |
| 502 | | The venue could not be reached; retry |
