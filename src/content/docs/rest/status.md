---
title: Status and run
description: GET /status and GET /run, the run's phase, clock, speed, lag and economics.
sidebar:
  order: 2
---

Two paths describe the current run. `/status` is public and needs no token; `/run` adds the run constants a trading client needs (cash scale, fee schedules, margin parameters) and requires a token.

## GET /status

The run's phase, id and times. Public: no token, no account, no feed. Use it for a login screen, a health check, or to wait for the next run after `RunEnded`.

```http
GET /api/v1/status
```

**Parameters:** none. **Auth:** none.

### Response

| Field | Type | Required | Description |
|---|---|---|---|
| `runId` | string | yes | The run's id. |
| `phase` | string | yes | `starting` (server up, the run not yet taking inputs), `live`, `sealing` (the run ended and its files are being written), `ended` (sealed; the server restarts right after). Keep an unknown value as unknown. |
| `sealed` | bool | yes | `true` once the server has seen the run's seal (its last market data release). |
| `k` | decimal | no | Speed factor: simulated nanoseconds per wall nanosecond. `"1"` is real time. |
| `t` | `u64` | no | Simulated time the run has reached (its last committed input), ns. |
| `startT` | `u64` | no | Simulated start of the run, ns. |
| `endT` | `u64` | no | Planned simulated end of the run, ns. The run ends there unless stopped earlier. |
| `startWall` | `u64` | no | Wall time when the run started taking inputs, Unix ns. |
| `endWall` | `u64` | no | While `live`: estimated wall end, `now + (endT - t) / k`, Unix ns. After: the wall time the run ended. Absent while `starting`. |
| `previous` | object | no | The run before this one and its verification (below). |
| `verifyMismatch` | number | no | Count of past runs whose replay verification failed. |
| `verifyUnverifiable` | number | no | Count of past runs that could not be verified. |
| `waitingFor` | string | no | `"verification"` while the run holds in `starting` until a past run is verified. |
| `waitingOn` | string | no | While waiting: the `runId` being verified. |
| `history` | object | no | State of the persistent history store (below), when the server has one. |

`previous`:

| Field | Type | Required | Description |
|---|---|---|---|
| `runId` | string | yes | The previous run's id. |
| `verification` | string | yes | `verifying`, `verified`, `mismatch` or `unverifiable`. |
| `outputHash` | string | no | Hex output hash, once `verified`. |
| `reason` | string | no | Why the run could not be verified, when `unverifiable`. |

`history`:

| Field | Type | Description |
|---|---|---|
| `state` | string | `ok`, `warning` (simulated time went back for several runs in a row) or `failed`. |
| `written` | `u64` | Releases written to the store. |
| `dropped` | `u64` | Releases not written because the writer's queue was full. |
| `skipped` | `u64` | Trades left out (out of order, or priced above the `u64` tick range). |
| `restartStreak` | `u64` | Restart gaps in a row (runs whose start went back in time). |
| `failed` | string or null | The writer's error once it stopped, else `null`. |

Fields whose value is unknown are omitted. Wall fields are server clock readings for display; they never enter market data or reports.

### Example

```json
{
  "runId": "5cbd807e-4399-5701-a74c-76a4774406dc",
  "phase": "live",
  "sealed": false,
  "k": "1",
  "t": "1799056880900000000",
  "startT": "1799056800000000000",
  "endT": "1799058000000000000",
  "startWall": "1797270133494659822",
  "endWall": "1797271333661712121",
  "previous": { "runId": "d639c3f2-38c6-5d0c-9da7-966f9db709f9", "verification": "verifying" },
  "verifyMismatch": 0,
  "verifyUnverifiable": 0,
  "history": { "state": "ok", "written": "4113", "dropped": "0", "skipped": "0", "restartStreak": "0", "failed": null }
}
```

A countdown to the end of the run is `endWall - now` in wall time, or `endT - t` in simulated time.

### Errors

None specific: the path reads only server memory and always answers 200.

## GET /run

The run's constants and live speed, plus every field of `/status` except `history`. Read it once at start up to learn the cash scale and fee and margin parameters.

```http
GET /api/v1/run
Authorization: Bearer <token>
```

**Parameters:** none. **Auth:** any valid token.

### Response

All fields of [`/status`](#get-status) except `history`, and:

| Field | Type | Required | Description |
|---|---|---|---|
| `cashDecimals` | number | yes | Cash scale: 1 quantum = 10^-`cashDecimals` USDC. `6` on the public venue. |
| `xyzQuantum` | decimal | yes | Size of one XYZ quantum, the spot lot (`"0.001"`). |
| `lagNs` | `u64` | yes | How far the simulation is behind its wall schedule, wall ns. |
| `lateCount` | `u64` | yes | Events dispatched late since the run started. |
| `economics` | object | no | Fee schedules and margin parameters (below). |
| `feedSeq` | `u64` | yes | Last release of your feed's view. |
| `releaseT` | `u64` | yes | Simulated time of that release. |

`economics.fees` has one schedule per instrument class: `linear` (spot, futures, perpetuals) and `option`.

| Field | Type | Required | Description |
|---|---|---|---|
| `makerBps` | decimal | yes | Maker rate in basis points. Negative is a rebate. |
| `takerBps` | decimal | yes | Taker rate in basis points. |
| `basis` | string | yes | What the rate applies to: `notional`, `underlyingCapped` or `premium`. |
| `cap` | decimal | no | For `underlyingCapped`: the cap as a fraction of the premium. |

`economics.margin`:

| Field | Type | Required | Description |
|---|---|---|---|
| `rule` | string | yes | Margin rule id, `name/version`. |
| `imRate` | decimal | yes | Initial margin rate of futures and perpetuals. |
| `mmRate` | decimal | yes | Maintenance margin rate of futures and perpetuals. |
| `optIm` | decimal | yes | Short option rate on the index. |
| `optFloor` | decimal | yes | Short option floor on the index. |
| `pm` | object | no | Present only under the scenario (portfolio) rule: `imPriceMoves`, `mmPriceMoves`, `volMoves` (arrays of decimals), `shortOptionFloorIm`, `shortOptionFloorMm`, `linearSpreadFloorIm`, `linearSpreadFloorMm` (decimals). |

The same `economics` object arrives in the WebSocket [`welcome`](/websocket/connection/#welcome).

### Example

Values are illustrative.

```json
{
  "runId": "5cbd807e-4399-5701-a74c-76a4774406dc",
  "phase": "live",
  "sealed": false,
  "k": "1",
  "t": "1799056880900000000",
  "startT": "1799056800000000000",
  "endT": "1799058000000000000",
  "startWall": "1797270133494659822",
  "endWall": "1797271333661712121",
  "verifyMismatch": 0,
  "verifyUnverifiable": 0,
  "cashDecimals": 6,
  "xyzQuantum": "0.001",
  "economics": {
    "fees": {
      "linear": { "makerBps": "-1", "takerBps": "5", "basis": "notional" },
      "option": { "makerBps": "3", "takerBps": "3", "basis": "underlyingCapped", "cap": "0.125" }
    },
    "margin": { "rule": "xynthex-m2/2", "imRate": "0.10", "mmRate": "0.05", "optIm": "0.15", "optFloor": "0.10" }
  },
  "lagNs": "0",
  "lateCount": "0",
  "feedSeq": "48211",
  "releaseT": "1799056880900000000"
}
```

### Errors

| HTTP | `reason` | When |
|---|---|---|
| 401 | `NotAuthorized` | Missing or invalid token. |
| 503 | `IngressFull:hub`, `RunEnded:sealing`, `RunEnded`, `Unsupported:feed` | Your feed's view is not available. See [errors](/rest/overview/#errors). |
