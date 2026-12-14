---
title: Account
description: GET /triggers and GET /equity, the open trigger orders and the equity curve of the token's account.
sidebar:
  order: 8
---

Two read-only paths answer for the account the token belongs to. They need a token bound to a trading account (an API key or the web app's session token); there is no account parameter. Orders, positions, fills and collateral are streamed on the WebSocket [account view](/websocket/account/) and as [order entry reports](/websocket/order-entry/#reports); REST has no order entry.

## GET /triggers

The open trigger orders (stop and take profit orders) of the account's sessions, as the venue holds them now, in trigger id order.

```http
GET /api/v1/triggers
Authorization: Bearer <token>
```

**Parameters:** none.

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `triggers` | array | yes | Open triggers (below). Empty when none. |

`triggers` element (the same row as the WebSocket [`triggerAccepted`](/websocket/order-entry/#triggeraccepted) and [`openTrigger`](/websocket/account/#opentrigger)):

| Field | Type | Description |
|---|---|---|
| `triggerId` | `u64` | Venue trigger id. |
| `clOrdId` | `u64` | Client id of the trigger, also the client id of the order it fires. |
| `session` | `u32` | Owner session. |
| `instrument` | `u32` | Instrument id. |
| `side` | string | `buy` or `sell`. |
| `qty` | `u64` | Quantity, lots. |
| `source` | string | Price watched: `last` (last trade), `mark` or `index`. |
| `op` | string | `atOrAbove` or `atOrBelow`: fires when the source price reaches `level` from that side. |
| `level` | `u128` | Trigger level, ticks. |
| `ordType` | string | Child order type: `market` or `limit`. |
| `price` | `u128` | Child limit price, ticks; `"0"` for a market child. |
| `tif` | string | Child time in force: `gtc`, `ioc`, `fok`; empty string for a market child. |
| `reduceOnly` | bool | The child may only reduce the position; its quantity is clipped to the position at fire time. |
| `oco` | `u64` | One cancels other group within the owner session; `"0"` for none. |

### Example

```json
{
  "triggers": [
    {
      "triggerId": "4",
      "clOrdId": "77",
      "session": 3,
      "instrument": 42,
      "side": "sell",
      "qty": "2",
      "source": "mark",
      "op": "atOrBelow",
      "level": "95000",
      "ordType": "limit",
      "price": "94000",
      "tif": "ioc",
      "reduceOnly": true,
      "oco": "9"
    }
  ]
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 401 | `NotAuthorized` | Missing or invalid token. |
| 403 | `NotExternal` | The token is not bound to a trading account, or the account has no report store. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded` | The server could not answer in time, or the run is over. |

## GET /equity

The account's equity curve since the run started, oldest first, one point per simulated second (the last collateral view of that second). Past 3,600 points the curve is thinned, keeping every other point plus the first and the last.

```http
GET /api/v1/equity
Authorization: Bearer <token>
```

**Parameters:** none.

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `equity` | array | yes | Points, oldest first. Empty when the account has no collateral view yet. |

`equity` element:

| Field | Type | Description |
|---|---|---|
| `t` | `u64` | Simulated time of the collateral view, ns. |
| `equity` | `i128` | Account equity, cash quanta (10^-`cashDecimals` USDC). |

### Example

```json
{
  "equity": [
    { "t": "1799056801000000000", "equity": "10000000000000" },
    { "t": "1799056802000000000", "equity": "9999998800000" }
  ]
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 401 | `NotAuthorized` | Missing or invalid token. |
| 403 | `NotExternal` | The token is not bound to a trading account, or the account has no collateral views. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded` | The server could not answer in time, or the run is over. |
