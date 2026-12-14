---
title: Instruments
description: GET /instruments and GET /instruments/{id}, the instrument definitions of your feed.
sidebar:
  order: 3
---

Instrument definitions carry everything needed to price, size and validate an order: tick, lot, quantity bounds, expiry and status. The same object streams on the WebSocket as [`instrumentDefinition`](/websocket/market-data/#instrumentdefinition).

Expired instruments stay in the list with status `Expired` for the rest of the run, so their last trades and settlement remain readable.

## GET /instruments

Every instrument of your feed, in id order.

```http
GET /api/v1/instruments?status=active
Authorization: Bearer <token>
```

### Query parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `status` | string | no | `active`: only instruments whose status is `Active`. `all`: every instrument of the run, plus `past`, the instruments of earlier runs that this run does not list (from the history store). Omitted or any other value: every instrument of the run. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `defSeq` | `u64` | yes | The feed's definitions counter at this release. |
| `instruments` | array | yes | Definition objects (below). |
| `past` | array | with `status=all` | Instruments of earlier runs (below). |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

Definition object:

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"instrumentDefinition"` |
| `feedSeq` | `u64` | yes | The release this definition belongs to (for a list or snapshot: the release whose view it comes from). |
| `releaseT` | `u64` | yes | Simulated time of that release, ns. |
| `defSeq` | `u64` | yes | Definitions counter of the feed: the `defSeq` of the instrument's last definition or status change. |
| `eventT` | `u64` | yes | Simulated time of the input that listed the instrument, ns. In a list or snapshot it is the release time. |
| `instrument` | `u32` | yes | Instrument id, unique within the run and never reused in it. |
| `symbol` | string | yes | Instrument symbol, for example `XYZ-USDC` or `XYZ-20270326-1500-C`. |
| `kind` | string | yes | `Spot`, `Future`, `Perpetual` or `Option`. |
| `underlying` | string | yes | Underlying asset, `XYZ`. |
| `quote` | string | yes | Quote currency, `USDC`. |
| `settlement` | string | yes | Settlement currency. |
| `contractSize` | decimal | yes | Contract size (multiplier): units of the underlying per contract. Prices are per one unit of the underlying. |
| `tick` | decimal | yes | Price increment. price = ticks × `tick`. |
| `lot` | decimal | yes | Quantity increment. quantity = lots × `lot`; spot lots are XYZ, other lots are contracts. |
| `minQty` | `u64` | yes | Minimum order quantity, lots. |
| `maxQty` | `u64` | yes | Maximum order quantity, lots. |
| `feeSchedule` | `u32` | yes | Fee schedule id. |
| `expiry` | `u64` | yes | Expiry, simulated ns. `"0"` for spot and perpetuals. |
| `listingTime` | `u64` | yes | Listing time of a future or option, simulated ns. `"0"` for spot and perpetuals. |
| `settlementWindow` | `u64` | no | Futures and options only: the settlement window `W`, simulated ns. The instrument settles in cash at the time weighted average of the index fixings in `(expiry - W, expiry]`. |
| `strike` | decimal | yes | Option strike price. `"0"` when not an option. |
| `putCall` | string | yes | `Call`, `Put`, or `None` when not an option. |
| `status` | string | yes | `Active`, `Halted`, `Settling` or `Expired`. |

`past` element (`status=all` only):

| Field | Type | Description |
|---|---|---|
| `symbol` | string | Symbol. |
| `kind`, `underlying`, `quote`, `settlement`, `putCall` | string | As in a definition. |
| `tick`, `lot`, `contractSize`, `strike` | decimal | As in a definition (`strike` `"0"` when not an option). |
| `expiry` | `u64` | Expiry, simulated ns, `"0"` when none. |
| `status` | string or null | Last known status; `null` when its last change is not yet released on your feed. |
| `statusT` | `u64` or null | Simulated time of that status; `null` as above. |
| `lastInstrument` | `u32` | The instrument id it had in the last run that listed it. Ids are per run; this one is not tradable now. |

### Example

```json
{
  "defSeq": "18",
  "instruments": [
    {
      "type": "instrumentDefinition",
      "feedSeq": "48211",
      "releaseT": "1799056880900000000",
      "defSeq": "1",
      "eventT": "1799056880900000000",
      "instrument": 1,
      "symbol": "XYZ-USDC",
      "kind": "Spot",
      "underlying": "XYZ",
      "quote": "USDC",
      "settlement": "USDC",
      "contractSize": "1",
      "tick": "0.01",
      "lot": "0.001",
      "minQty": "1",
      "maxQty": "1000000",
      "feeSchedule": 1,
      "expiry": "0",
      "listingTime": "0",
      "strike": "0",
      "putCall": "None",
      "status": "Active"
    }
  ],
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 401 | `NotAuthorized` | Missing or invalid token. |
| 503 | `Unsupported:history` | `status=all` and the history store is unavailable. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | The feed's view is not available. |

## GET /instruments/{id}

One instrument definition.

```http
GET /api/v1/instruments/42
Authorization: Bearer <token>
```

### Path parameters

| Name | Type | Required | Description |
|---|---|---|---|
| `id` | `u32` | yes | Instrument id. |

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `instrument` | object | yes | The definition object, as in [`GET /instruments`](#get-instruments). |
| `feedSeq` | `u64` | yes | Release the answer is current to. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

### Example

```json
{
  "instrument": {
    "type": "instrumentDefinition",
    "feedSeq": "48211",
    "releaseT": "1799056880900000000",
    "defSeq": "5",
    "eventT": "1799056880900000000",
    "instrument": 42,
    "symbol": "XYZ-20270326-1500-C",
    "kind": "Option",
    "underlying": "XYZ",
    "quote": "USDC",
    "settlement": "USDC",
    "contractSize": "1",
    "tick": "0.5",
    "lot": "0.01",
    "minQty": "1",
    "maxQty": "100000",
    "feeSchedule": 3,
    "expiry": "1806048000000000000",
    "listingTime": "1799056800000000000",
    "settlementWindow": "30000000000",
    "strike": "1500",
    "putCall": "Call",
    "status": "Active"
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
