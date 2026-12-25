---
title: "Rate limits"
description: "Request rate limiting on Xynthex (enabled by default) and the hard connection, queue and session limits that always apply."
sidebar:
  order: 9
---

## Request rate limits

Xynthex enforces GCRA token-bucket rate limits by default on the public venue (`XYNTHEX_RATE_LIMITS=1`, ADR 0020). One limiter instance is shared across every trading protocol of a run, so opening sessions on multiple protocols or connections does not multiply an account's allowance. Each request must pass both its per-account (`key`) bucket and its per-client-address (`IP`, `/64` for IPv6) bucket.

| Class | What counts | Per account | Per client IP | When exceeded |
|---|---|---|---|---|
| Order entry | Every WebSocket `newOrder`, `cancelOrder`, `replaceOrder`, `placeTrigger`, `cancelTrigger`; FIX `D`, `F`, `G`; SBE `NewOrder`, `CancelOrder`, `ReplaceOrder`, `PlaceTrigger`, `CancelTrigger`; and REST order writes (valid or not) | 50/s, burst 250 | 100/s, burst 500 | REST: HTTP 429 `{"reason":"RateLimited"}` with `Retry-After` (whole seconds, at least `1`); WebSocket: `edgeReject` `RateLimited` (S1 `6`); FIX: `8`/`9` with `Text (58)` `RateLimited`; SBE: `EdgeReject` reason `6` (`RateLimited`) |
| REST | Every HTTP request to the edge, including WebSocket upgrades | 20/s, burst 100 | 50/s, burst 250 | HTTP 429 `{"reason":"RateLimited"}` with `Retry-After` (whole seconds, at least `1`) |
| Account service | `/auth/*` routes (sign-in, API key management, deposits, profile changes) | Account service limiter | Account service limiter | HTTP 429 `{"error":"rate limited"}` |

Market data subscriptions, session control messages and report replay requests (`ReportReplayRequest`, FIX `U1`) do not consume the order entry buckets. Rate-limited requests never reach the matching engine or the tape; back off according to `Retry-After` (or the wait given in `text`) and retry.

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
