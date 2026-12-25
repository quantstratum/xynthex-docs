---
title: "Use the REST API with curl"
description: "Use the REST API from the command line with curl and jq: run status, instruments, books, trades, candles, marks, funding, account data and order entry."
sidebar:
  label: "curl"
  order: 7
---

The [REST API](/rest/overview/) covers reference data, market data, run status, account data and order entry over HTTPS. This guide uses `curl` and `jq`.

~~~bash
export XYNTHEX_TOKEN='paste-the-token-here'
API=https://xynthex.quantstratum.com/api/v1
AUTH="Authorization: Bearer $XYNTHEX_TOKEN"
~~~

Every endpoint except `/status` and `/openapi.json` needs the token. Errors are `{"reason":"<name>"}` with an HTTP status; see [Errors](/concepts/errors/#rest-errors).

## Run status

Public; use it to know whether a run is live and when it ends.

~~~bash
curl -s $API/status | jq '{runId, phase, t, endT, endWall, previous}'
~~~

~~~json
{
  "runId": "5cbd807e-4399-5701-a74c-76a4774406dc",
  "phase": "live",
  "t": "1799057312480000000",
  "endT": "1799058000000000000",
  "endWall": "1797271333559192963",
  "previous": { "runId": "d639c3f2-0f5e-5b6f-9a8e-2c4f1f0d7b11", "verification": "verified", "outputHash": "9c1e..." }
}
~~~

Seconds of wall time left in the run:

~~~bash
curl -s $API/status | jq '((.endWall | tonumber) / 1e9 - now) | floor'
~~~

`GET /run` (with the token) adds `cashDecimals`, `xyzQuantum` and `economics` (fees and margin rule):

~~~bash
curl -s -H "$AUTH" $API/run | jq '{runId, cashDecimals, xyzQuantum, economics}'
~~~

## Instruments

~~~bash
curl -s -H "$AUTH" "$API/instruments?status=active" \
  | jq -r '.instruments[] | [.instrument, .symbol, .kind, .tick, .lot, .contractSize] | @tsv' | head
~~~

| Parameter | Values | Default |
|---|---|---|
| `status` | `active` (only `Active`), `all` (adds `past`: instruments of earlier runs) | every instrument of the run |

Resolve a symbol to this run's id (ids change every run; see [Instruments](/concepts/instruments/#instrument-ids-are-per-run)):

~~~bash
PERP=$(curl -s -H "$AUTH" $API/instruments \
  | jq -r '.instruments[] | select(.symbol == "XYZ-PERP") | .instrument')
echo $PERP
~~~

One definition: `GET /instruments/{id}` returns `{"instrument": {...}}`.

## Order book

~~~bash
curl -s -H "$AUTH" $API/book/$PERP \
  | jq -r '.book.levels[] | [.side, .price, .qty] | @tsv' | head -20
~~~

The answer is one complete snapshot, `{"book": {instrument, instSeq, levels}, "feedSeq", "releaseT"}`: bids best first, then asks best first. `price` is in ticks and `qty` in lots; with a tick of 0.01, divide the price by 100 for USDC:

~~~bash
curl -s -H "$AUTH" $API/book/$PERP \
  | jq -r '.book.levels[] | "\(.side) \((.price | tonumber) / 100) x \(.qty)"' | head
~~~

## Trades

~~~bash
curl -s -H "$AUTH" "$API/trades/$PERP?limit=10" | jq -c '.trades[]'
~~~

~~~json
{"tradeId":"88213","price":"123456","qty":"2","takerSide":"bid"}
~~~

Most recent first, at most 1,000. `takerSide` is `bid` when the buyer was the taker and `ask` when the seller was.

## Candles

By symbol or id:

~~~bash
curl -s -H "$AUTH" "$API/candles/XYZ-PERP?tf=1m&limit=5" | jq -c '.bars[]'
~~~

| Parameter | Values | Default |
|---|---|---|
| `tf` | `1s`, `5s`, `15s`, `1m`, `5m`, `15m`, `1h`, `4h`, `1d` | `1s` |
| `from`, `to` | Simulated time, ns | The whole series |
| `limit` | 1 to 2,000 | 2,000 |

Each bar has `t` (bucket start, ns), `open`, `high`, `low`, `close` (ticks), `volume` (lots), `pq` (sum of price × quantity) and `trades`. `older: true` means more bars exist before the first one returned. Candles of earlier runs come from the history store, so a symbol listed in an earlier run still has its bars.

The index has its own candles: `GET /index?tf=1m`, with `open`, `high`, `low`, `close` as decimal USDC strings.

## Marks, reference and funding

~~~bash
# Every instrument's mark (decimal USDC) and open interest (lots)
curl -s -H "$AUTH" $API/marks | jq -c ".marks[] | select(.instrument == $PERP)"

# Index, option forwards, fixings and settlement prices
curl -s -H "$AUTH" $API/reference | jq '{index: .reference.index, settlements}'

# The last funding of the perpetual (null before the first funding of the run)
curl -s -H "$AUTH" $API/funding/$PERP | jq .funding
~~~

## Account data

~~~bash
# Account summary: balances, equity, collateral, margin totals, liquidation and position count
curl -s -H "$AUTH" $API/account | jq '{seq, positionCount, collateral}'

# Open positions (add ?includeGreeks=true for option Greeks and per-underlying totals)
curl -s -H "$AUTH" "$API/positions?includeGreeks=true" | jq -c '.positions[]'

# Open orders across all sessions of the account
curl -s -H "$AUTH" $API/orders | jq -c '.orders[]'

# Equity curve since the run started, one point per simulated second (quanta)
curl -s -H "$AUTH" $API/equity | jq -c '.equity[-3:]'

# Open trigger orders of the account
curl -s -H "$AUTH" $API/triggers | jq -c '.triggers[]'
~~~

These answer 403 `NotExternal` while the account is not open in the current run; see [Runs and sessions](/concepts/runs-and-sessions/#accounts-in-a-new-run). Balances, positions and open orders are also streamed live on the [WebSocket account view](/websocket/account/).

## Orders

Order writes require an API key with the `trade` scope and use a dedicated REST order session per account; see [Place order](/rest/orders/place-order/) and [Get REST session](/rest/session/get-session/).

~~~bash
# Place a post-only limit buy order (price in ticks, qty in lots)
curl -s -X POST "$API/orders" \
  -H "$AUTH" -H "Content-Type: application/json" \
  -d "{\"clOrdId\":\"1001\",\"instrument\":$PERP,\"side\":\"buy\",\"qty\":\"1\",\"ordType\":\"limit\",\"price\":\"10000\",\"tif\":\"gtc\",\"postOnly\":true}" \
  | jq '{outcome, orderId, status, leaves}'

# List open orders across all sessions of the account
curl -s -H "$AUTH" "$API/orders" | jq -c '.orders[]'

# Replace price and quantity by client order id
curl -s -X PUT "$API/client-orders/1001" \
  -H "$AUTH" -H "Content-Type: application/json" \
  -d '{"price":"10050","qty":"2"}' | jq '{outcome, orderId, status}'

# Cancel by client order id
curl -s -X DELETE -H "$AUTH" "$API/client-orders/1001" | jq '{outcome, status}'

# Mass cancel all open orders of your REST session (add ?triggers=true to include triggers)
curl -s -X DELETE -H "$AUTH" "$API/orders" | jq '{outcome, orders, triggersCancelled}'
~~~

## Handling errors

~~~bash
curl -s -o /dev/null -w '%{http_code}\n' -H "$AUTH" $API/book/999999
# 404, body {"reason":"UnknownInstrument"}
~~~

A 503 with `IngressFull:hub` just after a run starts means the market view is not ready yet: retry after a second. `RunEnded` means the run is over: wait for the next `live` run and resolve ids again.
