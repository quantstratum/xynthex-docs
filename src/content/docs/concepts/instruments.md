---
title: "Instruments"
description: "Symbology, instrument kinds, the listing grid, instrument definitions and status, and why programs must key on symbols rather than ids."
sidebar:
  order: 3
---

Every instrument has the underlying `XYZ`, the quote currency `USDC` and the settlement currency `USDC`.

## Symbology

| Kind | Pattern | Example | Notes |
|---|---|---|---|
| Spot | `XYZ-USDC` | `XYZ-USDC` | One spot book |
| Perpetual | `XYZ-PERP` | `XYZ-PERP` | One perpetual; funding every 8 hours |
| Future | `XYZ-YYYYMMDD` | `XYZ-20270326` | Date of expiry (UTC) |
| Option | `XYZ-YYYYMMDD-STRIKE-C`, `XYZ-YYYYMMDD-STRIKE-P` | `XYZ-20270326-1500-C` | Strike in whole USDC; `C` call, `P` put; European |

Expiries are at 08:00 UTC of the date in the symbol, on the simulated clock.

## Instrument ids are per run

Each instrument also has a numeric **instrument id** (u32), which order entry and market data use on the wire. Ids are assigned by the run's listing and are **not stable across runs**: the same symbol can have a different id in the next run, and an id can name a different instrument. Within one run an id is never reused.

Always resolve symbols to ids at the start of each run (and after every reconnect that reports a new `runId`):

- WebSocket: subscribe with `scope: "definitions"` and read `instrumentDefinition` frames until `definitionsEnd`.
- REST: `GET /api/v1/instruments`.
- FIX: `SecurityID (48)` with `SecurityIDSource (22) = 8` carries the id; `Symbol (55)` carries the symbol.

Never persist an id between runs.

## Terms by kind

| Kind | `kind` | Contract size | Tick | Lot | Min qty | Max qty | Cash per tick per lot |
|---|---|---|---|---|---|---|---|
| Spot | `Spot` | 1 XYZ | 0.01 USDC | 0.001 XYZ | 1 lot | 1,000,000 lots | 0.00001 USDC (10 quanta) |
| Future | `Future` | 0.01 XYZ | 0.01 USDC | 1 contract | 1 lot | 1,000,000 lots | 0.0001 USDC (100 quanta) |
| Perpetual | `Perpetual` | 1 XYZ | 0.01 USDC | 1 contract | 1 lot | 1,000,000 lots | 0.01 USDC (10,000 quanta) |
| Option | `Option` | 0.1 XYZ | 0.01 USDC | 1 contract | 1 lot | 1,000,000 lots | 0.001 USDC (1,000 quanta) |

Prices of every kind are in USDC per 1 XYZ; an option premium is also quoted per 1 XYZ. The cash of a fill is `price (ticks) × quantity (lots) × cash per tick per lot`. See [Precision](/concepts/precision/).

These are the terms of the 1.0.0 listing. Read `contractSize`, `tick`, `lot`, `minQty` and `maxQty` from each definition instead of hard coding them.

## The listing

A run lists 647 order books:

| Group | Count | Expiries |
|---|---|---|
| Spot | 1 | None |
| Futures | 5 | The next two weekly, the next monthly and the next two quarterly expiries |
| Perpetual | 1 | None |
| Options | 640 | 8 expiries: the next two daily, two weekly, two monthly and two quarterly; 40 strikes each, calls and puts |

Instrument ids follow the listing order: the spot book, the futures by expiry, the perpetual, then the options by expiry, strike and call before put. Do not rely on this order; resolve symbols.

### Option strikes

Each option expiry is listed with 40 strikes on a fixed spacing:

| Days to expiry at listing | Spacing |
|---|---|
| Up to 7 | 10 USDC |
| 8 to 35 | 25 USDC |
| More than 35 | 50 USDC |

The strike window is centered on the model forward of the expiry at listing: 20 strikes at or below it and 20 above, every strike a multiple of the spacing and at least one spacing above zero.

## Instrument definition

Sent as `instrumentDefinition` on WebSocket and returned by `GET /api/v1/instruments`:

| Field | Type | Description |
|---|---|---|
| `instrument` | integer (u32) | Instrument id, valid for this run |
| `symbol` | string | Symbol |
| `kind` | string | `Spot`, `Future`, `Perpetual` or `Option` |
| `underlying` | string | `XYZ` |
| `quote` | string | `USDC` |
| `settlement` | string | `USDC` |
| `contractSize` | decimal string | XYZ per contract |
| `tick` | decimal string | Price increment, USDC |
| `lot` | decimal string | Quantity increment, in contracts (XYZ for spot) |
| `minQty` | integer string | Smallest order, lots |
| `maxQty` | integer string | Largest order, lots |
| `feeSchedule` | integer | Fee schedule id; the schedules are in `economics` of the `welcome` (see [Fees and funding](/concepts/fees-and-funding/)) |
| `expiry` | integer string | Expiry, simulated ns since the Unix epoch; `"0"` for spot and perpetual |
| `listingTime` | integer string | Listing instant, simulated ns; `"0"` for spot and perpetual |
| `settlementWindow` | integer string | Futures and options only: length of the settlement window, ns (30 minutes) |
| `strike` | decimal string | Strike, USDC; `"0"` when not an option |
| `putCall` | string | `Call`, `Put` or `None` |
| `status` | string | `Active`, `Halted`, `Settling` or `Expired` |
| `defSeq` | integer string | Sequence number of definition and status changes |
| `eventT` | integer string | Simulated time of the change |
| `feedSeq`, `releaseT` | integer string | Release sequence and time of the feed |

~~~json
{"type":"instrumentDefinition","feedSeq":"18","releaseT":"1799056800000000000","defSeq":"7","eventT":"1799056800000000000","instrument":6,"symbol":"XYZ-PERP","kind":"Perpetual","underlying":"XYZ","quote":"USDC","settlement":"USDC","contractSize":"1","tick":"0.01","lot":"1","minQty":"1","maxQty":"1000000","feeSchedule":0,"expiry":"0","listingTime":"0","strike":"0","putCall":"None","status":"Active"}
~~~

Values are illustrative. Clients must ignore fields they do not know.

## Instrument status

| Status | Meaning | Orders |
|---|---|---|
| `Active` | Trading | New orders, cancels and replaces accepted |
| `Halted` | Trading paused | New orders and replaces refused with `NotActive`; cancels accepted |
| `Settling` | At expiry, before the settlement price is final; resting orders have been canceled | New orders refused with `NotActive` |
| `Expired` | Settled; positions closed at the settlement price | New orders refused with `NotActive` |

A status change is sent as `instrumentStatus` (`instrument`, `status`, `defSeq`, `eventT`). See [Runs and sessions](/concepts/runs-and-sessions/) and [Margin and liquidation](/concepts/margin-and-liquidation/#settlement) for expiry.
