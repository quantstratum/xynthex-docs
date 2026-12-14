---
title: Order book
description: GET /book/{id}, a full depth order book snapshot at a release boundary.
sidebar:
  order: 5
---

## GET /book/{id}

The full depth book of one instrument, every level in one answer, at the last release of your feed. Levels are aggregated by price; the venue publishes no per order data.

```http
GET /api/v1/book/42
Authorization: Bearer <token>
```

### Path parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `id` | `u32` | yes | Instrument id. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `book` | object | yes | A `bookSnapshot` object (below), always in a single part. |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`book` (the same object as the WebSocket [`bookSnapshot`](/websocket/market-data/#booksnapshot)):

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"bookSnapshot"` |
| `feedSeq` | `u64` | yes | Release of the view. |
| `releaseT` | `u64` | yes | Simulated time of that release. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | The instrument's market data counter at this view. The next WebSocket delta for the instrument carries `instSeq + 1`. |
| `part` | `u32` | yes | Always `0` over REST. |
| `lastPart` | bool | yes | Always `true` over REST. |
| `levels` | array | yes | Bids first, best (highest price) first; then asks, best (lowest price) first. Empty for an empty book. |

`levels` element:

| Field | Type | Description |
|---|---|---|
| `side` | string | `bid` or `ask`. |
| `price` | `u128` | Price in ticks. |
| `qty` | `u64` | Total quantity at the level, lots. |

### Example

```json
{
  "book": {
    "type": "bookSnapshot",
    "feedSeq": "48211",
    "releaseT": "1799056880900000000",
    "instrument": 42,
    "instSeq": "7",
    "part": 0,
    "lastPart": true,
    "levels": [
      { "side": "bid", "price": "2999", "qty": "12" },
      { "side": "bid", "price": "2998", "qty": "40" },
      { "side": "ask", "price": "3001", "qty": "2" },
      { "side": "ask", "price": "3003", "qty": "25" }
    ]
  },
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

With `tick = "0.5"`, the best bid above is 2999 × 0.5 = 1499.5 USDC.

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 400 | none | `id` is not a `u32`. |
| 401 | `NotAuthorized` | Missing or invalid token. |
| 404 | `UnknownInstrument` | No instrument with this id in your feed. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |

### Notes

- To maintain a live book, subscribe on the WebSocket instead: the `instruments` or `all` scope sends the same snapshot followed by deltas ([subscriptions](/websocket/subscriptions/)).
- A REST snapshot can seed a WebSocket book only if you apply deltas with `instSeq` greater than the snapshot's `instSeq` and see no gap; otherwise resubscribe.
