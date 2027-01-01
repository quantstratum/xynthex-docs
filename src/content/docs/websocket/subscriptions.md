---
title: "WebSocket subscriptions"
description: subscribe and unsubscribe, the instruments, all, definitions and reference scopes, acknowledgements, snapshots and errors.
sidebar:
  label: "Subscriptions"
  order: 2
---

Market data is opt in. After the [welcome](/websocket/connection/#welcome), send `subscribe` for each scope you want. Every subscription starts with a snapshot taken at a release boundary, then the live releases. The account view uses the same message with `scope: "account"`; see [Account view](/websocket/account/).

## Scopes

| Scope | Snapshot sent on subscribe | Live messages afterwards |
|---|---|---|
| `instruments` | For each listed instrument, in id order: `instrumentDefinition`, its `bookSnapshot` parts, and its last `mark` and `fundingRate` (when present) | `instrumentDefinition`, `instrumentStatus`, `bookDelta`, `trade`, `mark`, `fundingRate` of the listed instruments |
| `all` | Every `instrumentDefinition`, every instrument's `bookSnapshot` parts with its last `mark` and `fundingRate` (when present), then `definitionsEnd` | Every instrument's `instrumentDefinition`, `instrumentStatus`, `bookDelta`, `trade`, `mark`, `fundingRate`, including instruments listed later |
| `definitions` | Every `instrumentDefinition`, then `definitionsEnd` | `instrumentDefinition` and `instrumentStatus` of every instrument |
| `reference` | One `refSnapshot` | `indexValue`, `optionForward`, `fixing`, `settlement` |

Each live release that carries at least one message for your scopes ends with `releaseEnd`. Snapshot `mark` and `fundingRate` frames carry the `instSeq` of the accompanying `bookSnapshot`. Trades are not part of a snapshot: they arrive with the next release that executes them. For trade history, use [candles](/rest/market-data/get-candles/) and [`/trades`](/rest/market-data/list-trades/).

Scopes are independent flags on the connection. An instrument covered by `all` keeps streaming after an `unsubscribe` of the `instruments` scope for it, and the other way round.

## subscribe

Client to server.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"subscribe"` |
| `id` | `u32` | yes | Request id, echoed in the answer. |
| `scope` | string | yes | `instruments`, `all`, `definitions` or `reference` (or `account`, see [Account view](/websocket/account/)). |
| `instruments` | array of `u32` | for `instruments` | Instrument ids. Duplicates are removed. At most as many entries as the feed has instruments. Ignored by the other scopes. |

```json
{"type":"subscribe","id":1,"scope":"instruments","instruments":[1,42]}
```

```json
{"type":"subscribe","id":2,"scope":"all"}
```

### Answer

`subscribed` with the request `id`, then the snapshot messages:

```json
{"type":"subscribed","id":1}
```

| Field | Type | Description |
|---|---|---|
| `type` | string | `"subscribed"` |
| `id` | `u32` | The request id. |

A request for a scope or instrument you already hold is served again: it re-sends the snapshot. This is how a client resynchronizes one instrument or the reference stream after a gap. In the first seconds of a run before the feed's first release, a `subscribe` that names instruments waits for that release (with later requests on the connection queued behind it) and sends `subscribed` and the snapshots then, rather than answering `UnknownInstrument`.

### Errors

The connection stays open after these errors.

| `reason` | Extra fields | When |
|---|---|---|
| `UnknownInstrument` | `id`, `instrument` | An id in `instruments` is not in your feed. `instrument` names the first unknown id; nothing from the request is subscribed. Retry without it. |
| `Unsupported:instruments` | `id` | `instruments` has more entries than the feed has instruments. |
| `Unsupported` | `id` | Unknown `scope` value. |
| `Unsupported` | none | The frame does not parse (unknown or missing field, wrong type). |

```json
{"type":"error","reason":"UnknownInstrument","id":1,"instrument":9999}
```

## unsubscribe

Client to server. Stops the live messages of a scope from the next release on.

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | string | yes | `"unsubscribe"` |
| `id` | `u32` | yes | Request id. |
| `scope` | string | yes | `instruments`, `all`, `definitions` or `reference`. |
| `instruments` | array of `u32` | for `instruments` | Instrument ids to drop. Ids you are not subscribed to are ignored. |

```json
{"type":"unsubscribe","id":3,"scope":"instruments","instruments":[42]}
```

Answered by `subscribed` with the request `id`. Errors: `Unsupported:instruments` (list longer than the feed's instrument count) and `Unsupported` (frame does not parse).

## definitionsEnd

Server to client. Closes the instrument list of an `all` or `definitions` subscription.

| Field | Type | Description |
|---|---|---|
| `type` | string | `"definitionsEnd"` |
| `id` | `u32` | The `subscribe` request id. |
| `defSeq` | `u64` | The feed's definitions counter at the list. Every definition in the list carries a `defSeq` at or below it. |

The scope is syncing until `definitionsEnd` and live from it; check `defSeq` contiguity from this value on ([sequencing](/websocket/market-data/#sequencing)).

## Ordering guarantees

- Requests are served in the order sent, each at a release boundary. Requests sent before the connection's first snapshot is ready are queued and served then.
- `subscribed` comes before the snapshot messages of its request.
- Live messages that arrive while a snapshot is being written are held and sent after it, in release order. The first live message for an instrument after its `bookSnapshot` carries `instSeq` = snapshot `instSeq` + 1.
- A `bookSnapshot` may be split in parts of at most 2,048 levels. Apply the parts in order; the book is valid at `lastPart: true`.

## Limits

| Limit | Default |
|---|---|
| `instruments` per request | The number of instruments in the feed |
| Largest client message | 64 KiB |
| Levels per `bookSnapshot` part | 2,048 |
| Outbound queue per connection | 8,192 messages; overflow closes the connection |

A full `all` subscription sends every definition and every book at once. On a feed with many instruments, read promptly or subscribe a smaller `instruments` set.
