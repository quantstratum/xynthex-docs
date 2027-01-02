---
title: "WebSocket account view"
description: Subscribe to the account view and maintain open orders, triggers, positions, settlements, collateral and equity from a snapshot and updates.
sidebar:
  label: "Account view"
  order: 5
---

The account view streams the **state** of your account: open orders, open triggers, positions, settlements, collateral and margin. It needs a token bound to a trading account but no order session, so a dashboard can follow an account that trades over FIX or SBE. Fills and order events are **reports**, delivered to order sessions ([order entry](/websocket/order-entry/#reports)); the view has no fills message.

## subscribe (account)

Client to server.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"subscribe"` |
| `id` | `u32` | yes | Request id, echoed in the snapshot. |
| `scope` | string | yes | `"account"` |
| `greeks` | bool | no | Default `false`. When `true`, includes Black 76 option Greeks on option positions and per-underlying portfolio totals in `collateral` (ADR 0024). |

No other field is allowed (an `instruments` field makes the frame unparsable).

```json
{"type":"subscribe","id":2,"scope":"account"}
```

Answer: one `accountSnapshot` with the request `id`, then updates. There is no `subscribed` frame and no `unsubscribe` for this scope; the view lasts as long as the connection.

### Errors

An `error` frame with the request `id`:

| `reason` | When |
|---|---|
| `NotAuthorized` | The token is not bound to a trading account. |
| `Unsupported` | The connection already has the account view. |
| `NotExternal` | The account has no report store on this server. |
| `SessionLimit:subscribers` | The server's account view subscriber limit is reached. Retry with backoff. |
| `IngressFull:hub` | The server did not answer in time. Retry with backoff. |
| `RunEnded`, `RunEnded:sealing` | The run is over. |

## accountSnapshot

Server to client. The account's state at one point, served at a release boundary.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"accountSnapshot"` |
| `id` | `u32` | yes | The `subscribe` request id. |
| `seq` | `u64` | yes | Core sequence number the snapshot is current to. Ignore any update with a lower `seq`. `"0"` for an account with no activity yet. |
| `t` | `u64` | yes | Simulated time of that input, ns. |
| `orders` | array | yes | Open orders of every session of the account (below), including liquidation orders (`session` `0`). |
| `triggers` | array | no | Open triggers (trigger rows, as in [`GET /triggers`](/rest/triggers/list-triggers/)). Omitted when none. |
| `positions` | array | yes | Non zero positions: `instrument` (`u32`), `lots` (`i64`, signed: positive long, negative short). |
| `collateral` | object or null | yes | The last released collateral view (below), or `null` before the first. |
| `liquidation` | object or null | yes | The last liquidation status: `state` (`started`, `ended`), `outcome`, `seq`, `t`. `null` when the account was never liquidated. |
| `equityHistory` | array | no | Equity since the run started, oldest first: `{t, equity}`, as in [`GET /equity`](/rest/account/get-equity/). Omitted when empty. |
| `settled` | array | no | The account's last 64 settlements, oldest first (as `settled` below, without `type`). Omitted when none. |

Open order (in `orders` and as the `openOrder` update):

| Field | Type | Description |
|---|---|---|
| `orderId` | `u64` | Venue order id. |
| `clOrdId` | `u64` | Client order id. |
| `session` | `u32` | Owner session; `0` for a liquidation order. |
| `instrument` | `u32` | Instrument id. |
| `side` | string | `buy` or `sell`. |
| `price` | `u128` | Limit price, ticks (the collar limit for a market order). |
| `leaves` | `u64` | Open quantity, lots. |
| `cumQty` | `u64` | Filled quantity, lots. |
| `status` | string | `new`, `partiallyFilled`, `filled` or `cancelled`. |

```json
{
  "type": "accountSnapshot",
  "id": 2,
  "seq": "121",
  "t": "1806048000000000000",
  "orders": [
    { "orderId": "5001", "clOrdId": "12", "session": 3, "instrument": 42, "side": "buy", "price": "3001", "leaves": "6", "cumQty": "4", "status": "partiallyFilled" }
  ],
  "positions": [ { "instrument": 43, "lots": "-7" } ],
  "collateral": {
    "seq": "121", "t": "1806048000000000000",
    "cash": "1000000000", "xyz": "-5", "equity": "999000000", "collateral": "990000000",
    "im": "100000000", "mm": "75000000"
  },
  "liquidation": null,
  "equityHistory": [
    { "t": "1806047999000000000", "equity": "999500000" },
    { "t": "1806048000000000000", "equity": "999000000" }
  ]
}
```

## Updates

Every update carries `seq` (`u64`) and `t` (`u64`), the input that produced it.

### openOrder

An order of the account changed: the fields of an open order, plus `seq` and `t`. An order whose `status` is `filled` or `cancelled` leaves the view: remove it.

```json
{"type":"openOrder","seq":"122","t":"1806048000500000000","orderId":"5001","clOrdId":"12","session":3,"instrument":42,"side":"buy","price":"3001","leaves":"6","cumQty":"4","status":"partiallyFilled"}
```

A rejected order never enters the view.

### openTrigger

A trigger of the account changed: `status` (`open`, `fired`, `cancelled`) plus the trigger row. A `fired` or `cancelled` trigger leaves the view.

```json
{"type":"openTrigger","seq":"340","t":"1806048000000000000","status":"open","triggerId":"4","clOrdId":"77","session":3,"instrument":42,"side":"sell","qty":"2","source":"mark","op":"atOrBelow","level":"95000","ordType":"limit","price":"94000","tif":"ioc","reduceOnly":true,"oco":"9"}
```

### position

A position changed (a fill, an auto deleveraging close, or an expiry).

| Field | Type | Description |
|---|---|---|
| `instrument` | `u32` | Instrument id. |
| `lots` | `i64` | The new position, lots, signed. `"0"` removes it. |

```json
{"type":"position","seq":"122","t":"1806048000500000000","instrument":42,"lots":"4"}
```

### settled

A position was closed by its instrument's expiry. One per position, sent before the `position` update that clears it.

| Field | Type | Description |
|---|---|---|
| `instrument` | `u32` | Instrument id. |
| `lots` | `i64` | The position closed, lots, signed. |
| `price` | decimal | Settlement price, as published. |
| `cash` | `i128` | Cash moved to the account, quanta; negative when paid. `"0"` for an option that expired out of the money. |

```json
{"type":"settled","seq":"9000","t":"1806048000000000000","instrument":42,"lots":"-7","price":"1500.000000","cash":"-35000000"}
```

### collateral

A new collateral view. Amounts are cash quanta (10^-`cashDecimals` USDC) unless noted.

| Field | Type | Description |
|---|---|---|
| `cash` | `i128` | USDC balance. Fees, funding and realized amounts are already in it. |
| `xyz` | `i128` | XYZ balance, in XYZ quanta (`xyzQuantum`). |
| `equity` | `i128` | USDC balance, plus XYZ balance at the index, plus unrealized PnL of futures and perpetuals, plus long option marks, minus short option marks. |
| `collateral` | `i128` | Cash, plus unrealized PnL of futures and perpetuals, minus short option marks: the amount margin is checked against. |
| `im` | `i128` | Initial margin required. |
| `mm` | `i128` | Maintenance margin required. |
| `margins` | array | Per position `{instrument, im, mm}`. Omitted when no position has a margin, and always under the portfolio (scenario) margin rule. Under the standard rule the entries sum to `im` and `mm`. |
| `positions` | array | Per-position economics rows (`instrument`, `lots`, `basis`, `entryPrice`, `mark`, `upnl`, `realised`, `fees`, `funding`), without `im` and `mm` (those are in `margins`). Omitted when the account holds no open positions. See [Positions and Greeks](/concepts/positions-and-greeks/) for field definitions. |
| `closed` | object | Counters summed over positions closed in this run (by a fill, an auto-deleveraging close, or an expiry), in cash quanta: `{ realised, fees, funding }`. A position carried from the previous run counts from its carried basis. Together with the rows of `positions`, these give the account's totals for the run. Optional on the wire. |

```json
{"type":"collateral","seq":"122","t":"1806048001000000000","cash":"1000000000","xyz":"0","equity":"999000000","collateral":"990000000","im":"100000000","mm":"50000000","margins":[{"instrument":43,"im":"100000000","mm":"50000000"}],"positions":[{"instrument":43,"lots":"-7","basis":"-350000000","entryPrice":"1000.000000","mark":"1001.000000","upnl":"-350000","realised":"0","fees":"100000","funding":"0"}]}
```

A collateral view is computed at the marks of its input, and is held until your feed has released those marks, so the view never shows a price before market data does.

Pass `"greeks": true` in the account `subscribe` (or on a market data `subscribe` for option `mark` Greeks) to stream Black 76 Greeks live; you can also poll [`GET /api/v1/positions?includeGreeks=true`](/rest/account/list-positions/), [`GET /api/v1/positions/{positionId}?includeGreeks=true`](/rest/account/get-position/), or [`GET /api/v1/marks?includeGreeks=true`](/rest/reference/list-marks/).

## Sequencing

- Start from `accountSnapshot`. Apply an update only if its `seq` is at or above the snapshot `seq`.
- Order each kind by `seq`, not by arrival: a `collateral` update may be written after `position` updates of a later `seq`, or before them. The server drops a collateral view older than the one it already sent.
- On one connection, an order session's report is written before the view update its event causes (`orderAccepted` before that order's `openOrder`).
- Live `adlClose` and `liquidationStatus` events are delivered to the account view even without an open order session (`adlClose` is written before the `position` update it causes). A connection holding both an order session and the account view receives each event once; if you use separate connections or replay reports, deduplicate by `acctSeq`. Snapshots carry the latest `liquidation` status and remaining `positions`, not past closes: use [`GET /api/v1/fills?adl=true`](/rest/orders/list-fills/) or session `reportReplayRequest` to recover missed `adlClose` events.
- After a reconnect, subscribe again: the new snapshot replaces the whole view.
