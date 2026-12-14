---
title: Trades
description: GET /trades/{id}, the most recent trades of an instrument, newest first.
sidebar:
  order: 6
---

## GET /trades/{id}

The most recent trades of one instrument kept in your feed's view, newest first. The view keeps the last 1,000 trades per instrument. For older history use [candles](/rest/candles/).

```http
GET /api/v1/trades/42?limit=100
Authorization: Bearer <token>
```

### Path parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `id` | `u32` | yes | Instrument id. |

### Query parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `limit` | integer | no | Most trades returned, 0 to 1,000. Default 1,000. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `instrument` | `u32` | yes | Instrument id. |
| `trades` | array | yes | Trades, newest first. |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`trades` element:

| Field | Type | Description |
|---|---|---|
| `tradeId` | `u64` | Trade id, unique in the run. |
| `price` | `u128` | Price in ticks. |
| `qty` | `u64` | Quantity in lots. |
| `takerSide` | string | Side of the aggressor: `bid` (the taker bought) or `ask` (the taker sold). |

REST trades carry no time and no `instSeq`. The WebSocket [`trade`](/websocket/market-data/#trade) message carries both.

### Example

```json
{
  "instrument": 42,
  "trades": [
    { "tradeId": "90211", "price": "3001", "qty": "2", "takerSide": "bid" },
    { "tradeId": "90207", "price": "2999", "qty": "5", "takerSide": "ask" }
  ],
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 400 | `Unsupported` | `limit` is not a non-negative integer, or is above 1,000. |
| 400 | none | `id` is not a `u32`. |
| 401 | `NotAuthorized` | Missing or invalid token. |
| 404 | `UnknownInstrument` | No instrument with this id in your feed. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |

### Notes

- Deduplicate by `tradeId` when merging REST trades with the WebSocket stream.
