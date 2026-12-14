---
title: Candles and history
description: GET /candles/{symbol or id} and GET /index, OHLCV history of instruments and of the XYZ index.
sidebar:
  order: 7
---

Candles are built from the released trades of your feed: one second bars kept by the server for the current run, completed with the persistent history store for earlier runs. Coarser timeframes are folded from the one second bars per answer. Prices are integer ticks and quantities integer lots, so every figure is exact.

## GET /candles/{key}

```http
GET /api/v1/candles/XYZ-USDC?tf=1m&limit=500
Authorization: Bearer <token>
```

### Path parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `key` | string | yes | Instrument id (`u32`) of the current run, or a symbol. A symbol the current run does not list is answered from the history store alone. |

### Query parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `tf` | string | no | Timeframe: `1s`, `5s`, `15s`, `1m`, `5m`, `15m`, `1h`, `4h`, `1d`. Default `1s`. |
| `from` | `u64` | no | Bars starting at or after this simulated time, ns. Default 0. |
| `to` | `u64` | no | Bars starting before this simulated time, ns. Default: no bound. Must be greater than `from`. |
| `limit` | integer | no | Most bars returned, 1 to 2,000. Default 2,000. The newest bars of the range are returned. |
| `segment` | `u64` | no | Read an earlier segment of the history store as written (a timeline a later run abandoned). Must be lower than the current segment. `key` is then a symbol. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `instrument` | `u32` or null | yes | Instrument id; `null` for a symbol not listed in this run, and for `segment` answers. |
| `symbol` | string | no | The symbol, when `instrument` is `null`. |
| `tf` | string | yes | Timeframe of the bars. |
| `bars` | array | yes | Bars, oldest first (below). Only buckets with at least one trade are sent. |
| `older` | bool | yes | Bars of the range exist before the first one: ask again with `to` set to the first bar's `t`. |
| `instSeq` | `u64` | yes | The cut: `instSeq` of the last trade folded into the bars. Live trades with `instSeq` at or below it are already in the bars. |
| `tradeId` | `u64` | yes | Id of that last trade. |
| `sinceT` | `u64` | yes | Simulated time of the series' first trade; the totals count from it. |
| `totalVolume` | `u64` | yes | Lots traded since `sinceT`. |
| `totalPq` | `u128` | yes | Sum of price × quantity (ticks × lots) since `sinceT`. |
| `viewSeq` | `u64` | listed instruments | The REST view's `instSeq` for the instrument. If it is below the `instSeq` of your WebSocket snapshot, the view has not applied that release yet: ask again. |
| `complete` | bool | listed instruments | `false` once the server's view was rebuilt during the run and some trades may be missing. |
| `dropped` | `u64` | listed instruments | Trades the server could not keep. |
| `runId` | string | not for `segment` | The current run. |
| `runStart` | `u64` | listed instruments | Simulated start of the current run. Bars before it come from the history store. |
| `gaps` | array | yes | Periods with no data in the history store that overlap the bars (below). Empty when none. |
| `segment` | string | with `segment` | The segment read. |
| `feedSeq` | `u64` | not for `segment` | Release the answer is current to. |
| `releaseT` | `u64` | not for `segment` | Simulated time of that release. |

`bars` element:

| Field | Type | Description |
|---|---|---|
| `t` | `u64` | Bucket start, simulated ns. The bar holds the trades of `[t, t + tf)`. |
| `open` | `u128` | First trade price, ticks. |
| `high` | `u128` | Highest price, ticks. |
| `low` | `u128` | Lowest price, ticks. |
| `close` | `u128` | Last trade price, ticks. |
| `volume` | `u64` | Quantity traded, lots. |
| `pq` | `u128` | Sum of price × quantity, ticks × lots. VWAP in ticks = `pq / volume`. |
| `trades` | `u32` | Number of trades. |

`gaps` element:

| Field | Type | Description |
|---|---|---|
| `from` | `u64` | Gap start, simulated ns. |
| `to` | `u64` | Gap end, simulated ns. |
| `reason` | string | `overflow`, `crash`, `shutdown`, `resubscribe`, `relisted`, `retained`, `restart` or `skipped`. |
| `releases` | `u64` | Releases dropped, for `overflow`. |

### Example

```json
{
  "instrument": 1,
  "tf": "1m",
  "bars": [
    {
      "t": "1799056800000000000",
      "open": "150010",
      "high": "150090",
      "low": "149980",
      "close": "150042",
      "volume": "5120",
      "pq": "768204800",
      "trades": 37
    }
  ],
  "older": false,
  "instSeq": "912",
  "tradeId": "90211",
  "sinceT": "1799056800120000000",
  "totalVolume": "5120",
  "totalPq": "768204800",
  "feedSeq": "48211",
  "releaseT": "1799056880900000000",
  "viewSeq": "912",
  "complete": true,
  "dropped": "0",
  "runId": "5cbd807e-4399-5701-a74c-76a4774406dc",
  "runStart": "1799056800000000000",
  "gaps": []
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 400 | `Unsupported` | Unknown `tf`; `limit` 0 or above 2,000; `from` not below `to`; a parameter that is not a number; a `segment` that is not earlier than the current one. |
| 401 | `NotAuthorized` | Missing or invalid token. |
| 404 | `UnknownInstrument` | An id not in your feed, or a symbol neither the run nor the history store knows. |
| 503 | `Unsupported:history` | The history store could not be read. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |

### Joining candles with the live stream

A WebSocket snapshot carries no trade history. To chart an instrument from the start of the run:

1. Subscribe on the WebSocket and note the `instSeq` of the `bookSnapshot`.
2. Request `/candles/{id}`. If `viewSeq` is below that `instSeq`, request again.
3. Draw the bars, then apply only live `trade` messages whose `instSeq` is above the answer's `instSeq` cut.
4. Page back with `to` = first bar's `t` while `older` is `true`.

The server keeps 7,200 seconds of one second bars per instrument for the current run by default; older buckets are answered from the history store.
## GET /index

Candles of the XYZ index from the history store, up to the latest index value your feed has released (whole buckets only).

```http
GET /api/v1/index?tf=1h&limit=48
Authorization: Bearer <token>
```

### Query parameters

`tf`, `from`, `to`, `limit` and `segment` as for [`/candles`](#get-candleskey).

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `tf` | string | yes | The `tf` parameter as given, or `1s`. |
| `bars` | array | yes | Bars, oldest first: `t` (`u64`, bucket start), `open`, `high`, `low`, `close` (decimal index values). |
| `older` | bool | yes | Bars of the range exist before the first one. |
| `gaps` | array | yes | As for candles. |

`/index` carries no `feedSeq` or `releaseT`.

### Example

```json
{
  "tf": "1h",
  "bars": [
    { "t": "1799053200000000000", "open": "1498.250000", "high": "1503.100000", "low": "1497.800000", "close": "1500.000000" }
  ],
  "older": true,
  "gaps": []
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 400 | `Unsupported` | Invalid `tf`, `from`, `to`, `limit` or `segment`. |
| 401 | `NotAuthorized` | Missing or invalid token. |
| 503 | `Unsupported:history` | No history store, or it could not be read. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded` | The feed's view is not available. |
