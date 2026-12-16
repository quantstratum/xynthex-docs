---
title: "Endpoints"
description: "Hosts, ports, transports and authentication of every Xynthex gateway."
sidebar:
  order: 3
---

All public endpoints are on one host, `xynthex.quantstratum.com`, and every one uses TLS. One API key authenticates every gateway; only the place where the token goes differs.

## Gateways

| Gateway | Endpoint | Transport | Authentication | Carries |
|---|---|---|---|---|
| Web application | `https://xynthex.quantstratum.com` | HTTPS, port 443 | Google sign-in or temporary account (cookie) | Trading UI, account management, API keys |
| REST API | `https://xynthex.quantstratum.com/api/v1` | HTTPS, port 443 | `Authorization: Bearer <token>` (`/api/v1/status` and `/api/v1/openapi.json` are public) | Reference data, books, trades, marks, funding, candles, run status, fills, and order/trigger entry |
| WebSocket API | `wss://xynthex.quantstratum.com/ws` | WebSocket over TLS, port 443, JSON text frames | `token` in the first frame, `hello` | Market data, order entry, account view |
| FIX 4.4 | `xynthex.quantstratum.com:9878` | FIX 4.4 over TLS | `Username (553)` = account id, `Password (554)` = token | Order entry, execution reports, report recovery |
| SBE order entry | `xynthex.quantstratum.com:9879` | SBE 1.0 over FIXP, TLS | FIXP `Credentials`: account, cancel on disconnect, token | Order entry, execution reports, report recovery |
| SBE market data | `xynthex.quantstratum.com:9880` | SBE 1.0, length prefixed frames, TLS | `MdLogon` `token` | Market data |

The FIX and SBE endpoints, and the REST and WebSocket origin, are also advertised by the public `GET /auth/config` endpoint of the web application:

~~~bash
curl -s https://xynthex.quantstratum.com/auth/config
~~~

~~~json
{
  "apiOrigin": "",
  "fixEndpoint": "xynthex.quantstratum.com:9878",
  "googleEnabled": true,
  "guestEnabled": true,
  "sbeMdEndpoint": "xynthex.quantstratum.com:9880",
  "sbeOeEndpoint": "xynthex.quantstratum.com:9879"
}
~~~

An empty `apiOrigin` means REST and WebSocket are served on the web origin itself (`https://xynthex.quantstratum.com`).

## Protocol identifiers

| Item | Value |
|---|---|
| WebSocket protocol version (`hello.protocol`) | `1` |
| FIX `BeginString (8)` | `FIX.4.4` |
| FIX `TargetCompID (56)` | `XYNTHEX` |
| FIX `SenderCompID (49)` | `ACC<account>` by convention, for example `ACC100000`; see [Authentication](/concepts/authentication/#fix-44) |
| SBE schema | id `22617`, version `3`, little endian |
| SBE templates | market data 1 to 24, order entry 100 to 129 |

## Connection limits

| Limit | Value | Applies to |
|---|---|---|
| Time to authenticate after connecting | 5 s | WebSocket (HTTP upgrade and `hello`), SBE market data (`MdLogon`) |
| FIXP handshake (Negotiate and Establish) | at least 10 s | SBE order entry |
| Largest client frame | 64 KiB | WebSocket, SBE market data |
| Outbound queue per connection | 8,192 messages | WebSocket, SBE; a full queue closes the connection (slow consumer) |
| Concurrent order sessions per account | 1 (Retail) or 2 (Market Maker) | WebSocket, FIX and SBE combined |
| Account view connections per account | 16 | WebSocket |

See [Rate limits](/concepts/rate-limits/) for every limit and what happens when it is reached.

## Simulated and wall time

Timestamps named `t`, `eventT`, `releaseT`, `startT`, `endT` and `expiry` are **simulated** time: nanoseconds since the Unix epoch on the venue's clock, sent as decimal strings. Fields named `startWall`, `endWall` and `lagNs` are wall time. The simulated clock is on the real calendar but is not the current date; never compare it with your system clock. See [Runs and sessions](/concepts/runs-and-sessions/).
