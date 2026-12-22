---
title: "WebSocket market data"
description: Every WebSocket market data message, with releases, feedSeq, instSeq, defSeq and refSeq sequencing, snapshots and gap handling.
sidebar:
  label: "Market data"
  order: 3
---

Market data is published in **releases**. Each release moves your feed's view forward to a core sequence number and is sent as one batch of messages followed by `releaseEnd`. Your local state after applying a release equals the venue's released view at that `feedSeq`.

## Common fields

Every released message, and every snapshot message, carries:

| Field | Type | Description |
|---|---|---|
| `type` | string | Message name. |
| `feedSeq` | `u64` | The release's core sequence number. Snapshot messages carry the release their view was taken at. |
| `releaseT` | `u64` | Simulated time of the release (when the feed saw it), ns. |

Messages produced by one input also carry `eventT` (`u64`), the simulated time of that input: definitions, status changes, trades, marks, funding rates and reference values. A `bookDelta` can merge changes of several inputs and carries only `releaseT`. No market data message carries a wall clock time.

## Release structure

Within a release the server sends, in this order:

1. new `instrumentDefinition` and `instrumentStatus` messages;
2. one `bookDelta` per instrument whose book changed;
3. every `trade`, in execution order (trades are never merged);
4. `mark` and `fundingRate` messages whose value changed;
5. `fixing`, `settlement`, `indexValue` and `optionForward` messages whose value changed;
6. `releaseEnd`.

You receive only the messages your [scopes](/websocket/subscriptions/#scopes) select. `releaseEnd` is sent only for releases that carried at least one message for you. Apply a release atomically at its `releaseEnd` if you need a consistent cross instrument view.

## Sequencing

Three counters, all `u64` strings, each contiguous per feed:

| Counter | Scope | Carried by |
|---|---|---|
| `instSeq` | Per instrument | `bookSnapshot` (current value), `bookDelta`, `trade`, `mark`, `fundingRate` |
| `defSeq` | Per feed | `instrumentDefinition`, `instrumentStatus`, `definitionsEnd` |
| `refSeq` | Per feed | `refSnapshot` (current value), `indexValue`, `optionForward`, `fixing`, `settlement` |

Rules a client applies:

- **instSeq.** A snapshot delivers `bookSnapshot` at `instSeq = n`, followed by the instrument's last `mark` and `fundingRate` (when present) at the same `instSeq = n`; apply those snapshot frames, then for live messages apply a message only if its `instSeq` is `n + 1` (then hold `n + 1`). Drop a live message at or below the held value (a duplicate). A higher value is a gap: mark the instrument syncing and send `subscribe` for it again, which delivers a fresh snapshot.
- **New listings.** A definition implies an empty book at `instSeq` 0. Under `all`, apply the first delta of a newly listed instrument (`instSeq` 1) with no snapshot.
- **refSeq.** Same rule against the `refSnapshot`; on a gap, subscribe to `reference` again.
- **defSeq** under `all` or `definitions`: start from the `definitionsEnd` value. Apply a live definition or status only if its `defSeq` is the held value + 1; drop one at or below it. A gap: subscribe to the scope again.
- **defSeq** under `instruments`: you receive the definitions and status changes of your instruments only, so jumps are normal. Apply a status when its `defSeq` is above the last one held for that instrument; never treat a jump as a gap.
- Drop a delta for an instrument with no snapshot and no definition held.
- Deduplicate trades by `tradeId` across a resync.
- Clear all counters on reconnect: the snapshots sent after it are authoritative.

The server never skips a message on a live connection: when a client cannot keep up it is disconnected instead. A gap therefore indicates a client or server fault; resubscribing makes the client correct either way.

## instrumentDefinition

Server to client. An instrument's full definition: on subscribe (`instruments`, `all`, `definitions`) and when the venue lists a new instrument.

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
| `contractSize` | decimal | yes | Contract size in units of the underlying. |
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

```json
{"type":"instrumentDefinition","feedSeq":"48211","releaseT":"1799056880900000000","defSeq":"5","eventT":"1799056880900000000","instrument":42,"symbol":"XYZ-20270326-1500-C","kind":"Option","underlying":"XYZ","quote":"USDC","settlement":"USDC","contractSize":"1","tick":"0.5","lot":"0.01","minQty":"1","maxQty":"100000","feeSchedule":3,"expiry":"1806048000000000000","listingTime":"1799056800000000000","settlementWindow":"30000000000","strike":"1500","putCall":"Call","status":"Active"}
```

A definition in a snapshot or list carries the `defSeq` of the instrument's last definition or status change, so it is never older than a status you already hold.

## instrumentStatus

Server to client. An instrument's status changed. Futures and options move to `Settling` and then `Expired` at expiry.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"instrumentStatus"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `defSeq` | `u64` | yes | Definitions counter. |
| `eventT` | `u64` | yes | Simulated time of the change, ns. |
| `instrument` | `u32` | yes | Instrument id. |
| `status` | string | yes | `Active`, `Halted`, `Settling` or `Expired`. |

```json
{"type":"instrumentStatus","feedSeq":"48300","releaseT":"1806048000000000000","defSeq":"6","eventT":"1806048000000000000","instrument":42,"status":"Settling"}
```

## definitionsEnd

Server to client. Ends the instrument list of an `all` or `definitions` subscription: `id` (`u32`, the request), `defSeq` (`u64`). See [subscriptions](/websocket/subscriptions/#definitionsend).

## bookSnapshot

Server to client. The full depth book of one instrument, sent on subscribe and on resubscribe.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"bookSnapshot"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release the view was taken at. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | The instrument's counter at the snapshot. The next message for it carries `instSeq + 1`. |
| `part` | `u32` | yes | Part number, from 0. |
| `lastPart` | bool | yes | `true` on the last part; the book is complete and valid only then. |
| `levels` | array | yes | Bids best first (descending price), then asks best first (ascending price). At most 2,048 levels per part. An empty book is one part with no levels. |

`levels` element: `side` (`bid` or `ask`), `price` (`u128` ticks), `qty` (`u64` lots, total at the level).

```json
{"type":"bookSnapshot","feedSeq":"48211","releaseT":"1799056880900000000","instrument":42,"instSeq":"7","part":0,"lastPart":true,"levels":[{"side":"bid","price":"2999","qty":"12"},{"side":"ask","price":"3001","qty":"2"}]}
```

Replace the instrument's book with the parts, in order. All parts carry the same `instSeq`, `feedSeq` and `releaseT`.

## bookDelta

Server to client. The levels of one instrument that changed in a release.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"bookDelta"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | Instrument counter. |
| `levels` | array | yes | Changed levels: every changed bid, then every changed ask, each in ascending price. |

`levels` element: `side` (`bid` or `ask`), `price` (`u128` ticks), `qty` (`u64` lots): the **resulting** quantity at the level. `"0"` removes the level. Several changes to one level within a release appear once, so applying a delta twice is harmless.

```json
{"type":"bookDelta","feedSeq":"48212","releaseT":"1799056881000000000","instrument":42,"instSeq":"8","levels":[{"side":"bid","price":"2999","qty":"0"},{"side":"ask","price":"3001","qty":"5"}]}
```

Every book change is published, whoever owns the order (other participants, the venue's market makers, liquidations, expiry and cancel on disconnect).

## trade

Server to client. One execution.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"trade"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | Instrument counter. |
| `eventT` | `u64` | yes | Simulated time of the execution, ns. |
| `tradeId` | `u64` | yes | Trade id. |
| `price` | `u128` | yes | Price, ticks. |
| `qty` | `u64` | yes | Quantity, lots. |
| `takerSide` | string | yes | `bid`: the taker bought. `ask`: the taker sold. |

```json
{"type":"trade","feedSeq":"48212","releaseT":"1799056881000000000","instrument":42,"instSeq":"9","eventT":"1799056880950000000","tradeId":"90212","price":"3000","qty":"5","takerSide":"ask"}
```

## mark

Server to client. A new mark price, or a new open interest (the mark is then repeated).

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"mark"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | Instrument counter. |
| `eventT` | `u64` | yes | Simulated time of the mark, ns. |
| `value` | decimal | yes | Mark price, as published. |
| `openInterest` | `u64` | no | Open interest in lots at this release. Absent for spot. |
| `predictedFunding` | object | no | Perpetuals only: predicted next funding (`rate`, `premium`, `interest` as decimal strings, and `nextFundingT` as `u64` simulated ns). An estimate, never a settled record. |

```json
{"type":"mark","feedSeq":"48212","releaseT":"1799056881000000000","instrument":42,"instSeq":"10","eventT":"1799056880950000000","value":"1500.123400","openInterest":"7"}
```

## fundingRate

Server to client. A perpetual's funding record.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"fundingRate"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `instrument` | `u32` | yes | Instrument id. |
| `instSeq` | `u64` | yes | Instrument counter. |
| `eventT` | `u64` | yes | Simulated time of the funding, ns. |
| `rate` | decimal | yes | Funding rate. |
| `premium` | decimal | yes | Premium component. |
| `interest` | decimal | yes | Interest component. |
| `mark` | decimal | yes | Mark price used. |

```json
{"type":"fundingRate","feedSeq":"48212","releaseT":"1799056881000000000","instrument":43,"instSeq":"3","eventT":"1799056880950000000","rate":"0.0001000000","premium":"0.000050","interest":"0.000050","mark":"1500.200000"}
```

## refSnapshot

Server to client. The reference state, on subscribe to `reference`.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"refSnapshot"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release the view was taken at. |
| `refSeq` | `u64` | yes | Reference counter at the snapshot. |
| `index` | object or null | yes | Last index value: `eventT` (`u64`), `value` (decimal), `stale` (bool). `null` before the first. |
| `forwards` | array | yes | Per live option expiry: `expiry` (`u64`), `eventT` (`u64`), `value` (decimal). |
| `fixings` | array | yes | Fixings of open settlement windows: `expiry` (`u64`), `k` (`u64` sample number), `value` (decimal). |

```json
{"type":"refSnapshot","feedSeq":"48211","releaseT":"1799056880900000000","refSeq":"2","index":{"eventT":"1799056880800000000","value":"1500.000000","stale":false},"forwards":[{"expiry":"1806048000000000000","eventT":"1799056880800000000","value":"1501.000000"}],"fixings":[]}
```

Settlement prices of past expiries are not in the snapshot; read them from [`GET /reference`](/rest/reference/get-reference/).

## indexValue

Server to client. A new XYZ index value.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"indexValue"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `refSeq` | `u64` | yes | Reference counter. |
| `eventT` | `u64` | yes | Simulated time of the value, ns. |
| `value` | decimal | yes | Index value. |
| `stale` | bool | yes | The index is stale. |

```json
{"type":"indexValue","feedSeq":"48212","releaseT":"1799056881000000000","refSeq":"3","eventT":"1799056880950000000","value":"1500.000000","stale":false}
```

## optionForward

Server to client. A new forward price for an option expiry.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"optionForward"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `refSeq` | `u64` | yes | Reference counter. |
| `eventT` | `u64` | yes | Simulated time, ns. |
| `expiry` | `u64` | yes | Option expiry, simulated ns. |
| `value` | decimal | yes | Forward price. |

```json
{"type":"optionForward","feedSeq":"48212","releaseT":"1799056881000000000","refSeq":"4","eventT":"1799056880950000000","expiry":"1806048000000000000","value":"1501.250000"}
```

## fixing

Server to client. One index sample inside a settlement window.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"fixing"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `refSeq` | `u64` | yes | Reference counter. |
| `eventT` | `u64` | yes | Simulated time, ns. |
| `expiry` | `u64` | yes | The expiry being settled, simulated ns. |
| `k` | `u64` | yes | Sample number within the window. |
| `value` | decimal | yes | Sampled index value. |

```json
{"type":"fixing","feedSeq":"48212","releaseT":"1799056881000000000","refSeq":"5","eventT":"1799056880950000000","expiry":"1806048000000000000","k":"12","value":"1499.000000"}
```

## settlement

Server to client. The settlement price of an expiry, the time weighted average of its fixings. Instruments of that expiry settle in cash at this price.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"settlement"` |
| `feedSeq`, `releaseT` | `u64` | yes | Release. |
| `refSeq` | `u64` | yes | Reference counter. |
| `eventT` | `u64` | yes | Simulated time, ns. |
| `expiry` | `u64` | yes | The expiry, simulated ns. |
| `price` | decimal | yes | Settlement price. |

```json
{"type":"settlement","feedSeq":"48300","releaseT":"1806048000000000000","refSeq":"6","eventT":"1806048000000000000","expiry":"1806048000000000000","price":"1500.000000"}
```

## releaseEnd

Server to client. The end of a release: every message of `feedSeq` for your scopes has been sent.

| Field | Type | Description |
|---|---|---|
| `type` | string | `"releaseEnd"` |
| `feedSeq` | `u64` | The release. |
| `releaseT` | `u64` | Its simulated time. |

```json
{"type":"releaseEnd","feedSeq":"48212","releaseT":"1799056881000000000"}
```

## Connection level messages

`heartbeat`, `runStatus` and `runEnded` are described in [Connection](/websocket/connection/#heartbeats-and-keepalive). `heartbeat` carries the current `feedSeq` and `releaseT` and does not start a release.

## Unknown values

Enumerated fields (`side`, `takerSide`, `kind`, `putCall`, `status`) may gain values within protocol 1. Keep an unknown value as unknown instead of failing the whole message; for an unknown level `side` show the instrument as in error until the next snapshot.

## Candles

There is no candle stream on the WebSocket. Build bars from `trade` messages, and load history from [`GET /candles`](/rest/market-data/get-candles/), joining at its `instSeq` cut.
