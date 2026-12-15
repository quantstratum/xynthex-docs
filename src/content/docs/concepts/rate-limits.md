---
title: "Rate limits"
description: "Request rate limiting on Xynthex (implemented, disabled in 1.0.0) and the hard connection, queue and session limits that always apply."
sidebar:
  order: 9
---

## Request rate limits

Xynthex has a per account request rate limiter, but in 1.0.0 it is **disabled** on every gateway:

| Area | State in 1.0.0 | When enabled, a request over the limit gets |
|---|---|---|
| Order entry (WebSocket, FIX, SBE) | Off | `RateLimited` (reject reason 6) |
| REST | Off | |
| Account service (gateway tokens, API key creation, deposits) | Off | HTTP 429 `{"error":"rate limited"}` |

Clients should still handle `RateLimited` and HTTP 429 with exponential backoff, since limits can be enabled in a later release. Be considerate: the public venue is shared, and a run's inputs are recorded for replay.

## Hard limits

These limits always apply. They protect the venue rather than meter usage.

| Limit | Value | Scope | When exceeded |
|---|---|---|---|
| Concurrent connections | 256 | Per gateway | Connection closed at accept |
| Authentication deadline | 5 s from accept | WebSocket `hello`, SBE `MdLogon` | Connection closed |
| FIXP handshake deadline | at least 10 s | SBE order entry | Negotiation or establishment rejected |
| Order sessions | 1 (Retail), 2 (Market Maker) | Per account, all gateways | `SessionLimit` |
| Order sessions per WebSocket connection | 1 | Per connection | `SessionLimit` |
| Session open confirmation | 10 s | Per open | `IngressFull:hub` (WebSocket), `SessionLimit` (FIX, SBE) |
| Account view subscriptions | 16 | Per account | `error` on the `subscribe` |
| Market data subscribers | 1,024 | Per feed | `SessionLimit:subscribers` |
| Instruments in one `subscribe` | Number of instruments the feed lists | Per request | `Unsupported:instruments` |
| Client frame size | 64 KiB | WebSocket, SBE | Connection closed |
| Outbound queue | 8,192 messages | Per connection | Connection closed; order session closed with `slowConsumer` |
| Write deadline | 5 s per frame | Per connection | Connection closed |
| Requests in flight | 256 | Per order session | `IngressFull` |
| Venue input queue | 4,096 inputs | Venue wide | `IngressFull` |
| Report replay | 1,000 reports per request (FIX `U1`); paced chunks of 1,000 (WebSocket) | Per request | FIX ends at `through` (request again); WebSocket streams to `latest` |
| Trades in `GET /api/v1/trades/{id}` | 1,000 most recent | Per instrument | `limit` above 1,000 is a 400 `Unsupported` |
| Candles per request | 2,000 | `GET /api/v1/candles/{key}` | `limit` above 2,000 is a 400 `Unsupported` |
| Heartbeat interval | 1 to 120 s | FIX `HeartBtInt (108)` | Logon refused with `Unsupported` |

`IngressFull` means the venue could not take the request now. It is not recorded and has no effect; retry after a short backoff.
