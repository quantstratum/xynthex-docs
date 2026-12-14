---
title: Reference data
description: GET /reference, GET /marks and GET /funding/{id}, the index, forwards, fixings, settlements, marks, open interest and funding.
sidebar:
  order: 4
---

Reference values are published by the venue, not traded: the XYZ index, option forwards, settlement fixings and settlement prices, plus per instrument marks, open interest and perpetual funding. All published values are [decimal strings](/rest/overview/#data-types), sent exactly as published; use them as received.

## GET /reference

The index, the forward of each live option expiry, the fixings of open settlement windows, and the settlement price of every settled expiry.

```http
GET /api/v1/reference
Authorization: Bearer <token>
```

**Parameters:** none.

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `reference` | object | yes | A `refSnapshot` object (below). |
| `settlements` | array | yes | Settled expiries: `{expiry, price}` (below). |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`reference` (identical to the WebSocket [`refSnapshot`](/websocket/market-data/#refsnapshot)):

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"refSnapshot"` |
| `feedSeq` | `u64` | yes | Release of the view. |
| `releaseT` | `u64` | yes | Simulated time of that release. |
| `refSeq` | `u64` | yes | Reference counter of the feed: index, forward, fixing and settlement messages up to this view. |
| `index` | object or null | yes | Last index value: `eventT` (`u64`, simulated ns), `value` (decimal), `stale` (bool, the index is stale). `null` before the first. |
| `forwards` | array | yes | One per live option expiry: `expiry` (`u64`), `eventT` (`u64`), `value` (decimal forward price). |
| `fixings` | array | yes | Fixings of every open settlement window: `expiry` (`u64`), `k` (`u64` sample number), `value` (decimal). The fixings of a settled expiry are removed. |

`settlements` element:

| Field | Type | Description |
|---|---|---|
| `expiry` | `u64` | The expiry, simulated ns. |
| `price` | decimal | Its settlement price. |

### Example

```json
{
  "reference": {
    "type": "refSnapshot",
    "feedSeq": "48211",
    "releaseT": "1799056880900000000",
    "refSeq": "2",
    "index": { "eventT": "1799056880800000000", "value": "1500.000000", "stale": false },
    "forwards": [
      { "expiry": "1806048000000000000", "eventT": "1799056880800000000", "value": "1501.000000" }
    ],
    "fixings": [
      { "expiry": "1806048000000000000", "k": "1", "value": "1498.000000" }
    ]
  },
  "settlements": [
    { "expiry": "1799056800000000000", "price": "1497.250000" }
  ],
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 401 | `NotAuthorized` | Missing or invalid token. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |

## GET /marks

The last mark of every instrument that has one.

```http
GET /api/v1/marks
Authorization: Bearer <token>
```

**Parameters:** none.

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `marks` | array | yes | One element per instrument with a mark, in instrument id order. |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`marks` element:

| Field | Type | Required | Description |
|---|---|---|---|
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | The instrument's market data counter at this view. |
| `value` | decimal | yes | Mark price. |
| `openInterest` | `u64` or null | yes | Open interest in lots; `null` for spot. |
| `status` | string | yes | Instrument status: `Active`, `Halted`, `Settling`, `Expired`. |

### Example

```json
{
  "marks": [
    { "instrument": 42, "instSeq": "10", "value": "1500.123400", "openInterest": "7", "status": "Active" }
  ],
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

As [`GET /reference`](#errors).

## GET /funding/{id}

The last funding record of a perpetual.

```http
GET /api/v1/funding/43
Authorization: Bearer <token>
```

### Path parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `id` | `u32` | yes | Instrument id. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `instrument` | `u32` | yes | Instrument id. |
| `funding` | object or null | yes | The last funding record; `null` when the instrument has none (any instrument that is not a perpetual, or before the first funding). |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`funding`:

| Field | Type | Description |
|---|---|---|
| `t` | `u64` | Simulated time of the funding record, ns. |
| `rate` | decimal | Funding rate. |
| `premium` | decimal | Premium component. |
| `interest` | decimal | Interest component. |
| `mark` | decimal | Mark price used. |

### Example

```json
{
  "instrument": 43,
  "funding": {
    "t": "1799056860000000000",
    "rate": "0.0001000000",
    "premium": "0.000050",
    "interest": "0.000050",
    "mark": "1500.200000"
  },
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 400 | none | `id` is not a `u32`. |
| 401 | `NotAuthorized` | Missing or invalid token. |
| 404 | `UnknownInstrument` | No instrument with this id in your feed. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |
