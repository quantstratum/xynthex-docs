---
title: "WebSocket message reference"
description: Index of every WebSocket client and server message, and the reason codes shared by the WebSocket, REST, FIX and SBE APIs.
sidebar:
  label: "Message reference"
  order: 6
---

Every frame is a JSON object with a `type` field. Names are lower camel case. Integer types follow the [data types](/rest/overview/#data-types) table.

## Client messages

| `type` | Purpose | Answer | Reference |
|---|---|---|---|
| `hello` | Authenticate the connection; first frame | `welcome` or `error` + close | [Connection](/websocket/connection/#hello) |
| `subscribe` | Start a market data scope (`instruments`, `all`, `definitions`, `reference`) | `subscribed` + snapshot, or `error` | [Subscriptions](/websocket/subscriptions/#subscribe) |
| `subscribe` (`scope: "account"`) | Start the account view | `accountSnapshot` or `error` | [Account view](/websocket/account/#subscribe-account) |
| `unsubscribe` | Stop a market data scope | `subscribed` or `error` | [Subscriptions](/websocket/subscriptions/#unsubscribe) |
| `openSession` | Open the connection's order session | `sessionInfo` or `error` | [Order entry](/websocket/order-entry/#opensession) |
| `closeSession` | Close the order session | `sessionClosed` | [Order entry](/websocket/order-entry/#closesession) |
| `newOrder` | Submit an order | `orderAccepted`, `orderRejected` or `edgeReject` | [Order entry](/websocket/order-entry/#neworder) |
| `cancelOrder` | Cancel an order | `orderDone`, `cancelRejected` or `edgeReject` | [Order entry](/websocket/order-entry/#cancelorder) |
| `replaceOrder` | Change price and quantity | `orderReplaced`, `replaceRejected` or `edgeReject` | [Order entry](/websocket/order-entry/#replaceorder) |
| `placeTrigger` | Place a trigger order | `triggerAccepted`, `triggerRejected` or `edgeReject` | [Order entry](/websocket/order-entry/#placetrigger) |
| `cancelTrigger` | Cancel a trigger order | `triggerCancelled`, `triggerRejected` or `edgeReject` | [Order entry](/websocket/order-entry/#canceltrigger) |
| `reportReplayRequest` | Replay stored reports from an `acctSeq` | `replayGap`?, reports, `replayComplete` | [Order entry](/websocket/order-entry/#reportreplayrequest) |

## Server messages

### Connection

| `type` | Purpose | Reference |
|---|---|---|
| `welcome` | Handshake accepted; run constants | [Connection](/websocket/connection/#welcome) |
| `error` | A request or the connection was refused | [Connection](/websocket/connection/#error) |
| `heartbeat` | Liveness and current release when market data is quiet | [Connection](/websocket/connection/#heartbeats-and-keepalive) |
| `runStatus` | Run phase, speed and lag | [Connection](/websocket/connection/#runstatus) |
| `runEnded` | The run is sealed; the connection closes | [Connection](/websocket/connection/#runended) |

### Market data

| `type` | Purpose | Sequence | Reference |
|---|---|---|---|
| `subscribed` | Subscription acknowledged | none | [Subscriptions](/websocket/subscriptions/#answer) |
| `definitionsEnd` | End of the instrument list | `defSeq` | [Subscriptions](/websocket/subscriptions/#definitionsend) |
| `instrumentDefinition` | Instrument definition | `defSeq` | [Market data](/websocket/market-data/#instrumentdefinition) |
| `instrumentStatus` | Instrument status change | `defSeq` | [Market data](/websocket/market-data/#instrumentstatus) |
| `bookSnapshot` | Full depth book | `instSeq` | [Market data](/websocket/market-data/#booksnapshot) |
| `bookDelta` | Changed book levels | `instSeq` | [Market data](/websocket/market-data/#bookdelta) |
| `trade` | Public trade | `instSeq` | [Market data](/websocket/market-data/#trade) |
| `mark` | Mark price and open interest | `instSeq` | [Market data](/websocket/market-data/#mark) |
| `fundingRate` | Perpetual funding | `instSeq` | [Market data](/websocket/market-data/#fundingrate) |
| `refSnapshot` | Reference state | `refSeq` | [Market data](/websocket/market-data/#refsnapshot) |
| `indexValue` | XYZ index value | `refSeq` | [Market data](/websocket/market-data/#indexvalue) |
| `optionForward` | Forward of an option expiry | `refSeq` | [Market data](/websocket/market-data/#optionforward) |
| `fixing` | Settlement window sample | `refSeq` | [Market data](/websocket/market-data/#fixing) |
| `settlement` | Settlement price of an expiry | `refSeq` | [Market data](/websocket/market-data/#settlement) |
| `releaseEnd` | End of a release | `feedSeq` | [Market data](/websocket/market-data/#releaseend) |

### Order entry

| `type` | Purpose | Stored (`acctSeq`) | Reference |
|---|---|---|---|
| `sessionInfo` | Session opened | no | [Order entry](/websocket/order-entry/#sessioninfo) |
| `orderAccepted` | Order accepted | yes | [Order entry](/websocket/order-entry/#orderaccepted) |
| `orderRejected` | New order rejected | yes | [Order entry](/websocket/order-entry/#orderrejected) |
| `fill` | Execution | yes | [Order entry](/websocket/order-entry/#fill) |
| `orderDone` | Order filled or cancelled | yes | [Order entry](/websocket/order-entry/#orderdone) |
| `orderReplaced` | Replace applied | yes | [Order entry](/websocket/order-entry/#orderreplaced) |
| `replaceRejected` | Replace refused | yes | [Order entry](/websocket/order-entry/#replacerejected) |
| `cancelRejected` | Cancel refused | yes | [Order entry](/websocket/order-entry/#cancelrejected) |
| `edgeReject` | Request refused by the server | no | [Order entry](/websocket/order-entry/#edgereject) |
| `sessionClosed` | Session ended | yes | [Order entry](/websocket/order-entry/#sessionclosed) |
| `replayGap` | Replay starts later than asked | no | [Order entry](/websocket/order-entry/#replaygap) |
| `replayComplete` | Replay finished | no | [Order entry](/websocket/order-entry/#replaycomplete) |
| `triggerAccepted` | Trigger armed | yes | [Order entry](/websocket/order-entry/#triggeraccepted) |
| `triggerRejected` | Trigger request refused | yes | [Order entry](/websocket/order-entry/#triggerrejected) |
| `triggerFired` | Trigger fired; child order follows | yes | [Order entry](/websocket/order-entry/#triggerfired) |
| `triggerCancelled` | Trigger cancelled | yes | [Order entry](/websocket/order-entry/#triggercancelled) |
| `triggerDeferred` | Trigger fires at the next input | yes | [Order entry](/websocket/order-entry/#triggerdeferred) |
| `adlClose` | Position reduced by auto deleveraging | yes | [Order entry](/websocket/order-entry/#adlclose) |
| `liquidationStatus` | Liquidation started or ended | yes | [Order entry](/websocket/order-entry/#liquidationstatus) |

### Account view

| `type` | Purpose | Reference |
|---|---|---|
| `accountSnapshot` | Account state | [Account view](/websocket/account/#accountsnapshot) |
| `openOrder` | Order changed | [Account view](/websocket/account/#openorder) |
| `openTrigger` | Trigger changed | [Account view](/websocket/account/#opentrigger) |
| `position` | Position changed | [Account view](/websocket/account/#position) |
| `settled` | Position settled at expiry | [Account view](/websocket/account/#settled) |
| `collateral` | Collateral and margin | [Account view](/websocket/account/#collateral) |

## Reason codes

Reason names are stable and shared by every API: WebSocket `error`, `edgeReject` and reject reports; REST error bodies; FIX `Text (58)`; SBE `reason` (the number). A reason can carry a detail after a colon (`IngressFull:hub`, `BookRefused:PostOnlyWouldCross` in FIX text); match the part before it. New names may be added; treat an unknown name as a generic rejection.

| No. | Name | Meaning |
|---|---|---|
| 0 | `UnknownInstrument` | The instrument does not exist in your feed or the run. |
| 1 | `NotActive` | The instrument or order is not in a state that accepts the request (halted, settling, expired). |
| 2 | `DuplicateClOrdId` | The `clOrdId` was already used in this session. |
| 3 | `QuantityOutOfRange` | Quantity outside the instrument's `minQty` to `maxQty` (below `minQty` is admitted for an order that closes the whole position). |
| 4 | `ZeroPrice` | A limit price of zero. |
| 5 | `ZeroQuantity` | A quantity of zero (replace). |
| 6 | `RateLimited` | Refused by the venue's admission rate check. |
| 7 | `InsufficientCollateral` | A healthy account does not have the collateral the order needs. |
| 8 | `AdmissionOther` | Refused by another admission check, named in `text`. |
| 9 | `NoOppositePrice` | A market order with no opposite price to derive its collar from. |
| 10 | `CollarOverflow` | The market order's collar price is out of range. |
| 11 | `OrderIdExhausted` | The venue ran out of order ids. |
| 12 | `BookRefused` | The order book refused the order; `subCode` and `text` name why ([book codes](/websocket/order-entry/#book-reject-codes)). |
| 13 | `PriceBand` | The price is outside the instrument's price band. |
| 14 | `LeafRefused` | The instrument refused the order for another reason. |
| 15 | `UnknownOrder` | No such order. |
| 16 | `NotOwner` | The order or trigger belongs to another session (or, for a cancel by `orderId`, another account). |
| 17 | `SessionNotOpen` | The session is not open. |
| 18 | `SessionAccountMismatch` | The session does not belong to the order's account. |
| 19 | `IngressFull` | The venue or server queue is full or did not answer in time. Retry with backoff. |
| 20 | `SessionLimit` | A session or subscriber limit is reached. |
| 21 | `InvalidClOrdId` | `clOrdId` of zero. |
| 22 | `InvalidPrice` | A price the server refuses for the order type. |
| 23 | `InvalidQuantity` | A quantity of zero. |
| 24 | `UnknownOrderRef` | A `clOrdId` this session has no accepted order for. |
| 25 | `Unsupported` | Malformed or unsupported request, value or parameter. |
| 26 | `RunEnded` | The run is over. |
| 27 | `NotLoggedOn` | The request needs an open order session. |
| 28 | `NotAuthorized` | Missing, invalid, expired or revoked token, or a token without the needed account. |
| 29 | `UnknownAccount` | The account is not known to the venue in this run. |
| 30 | `NotExternal` | The account cannot use this function through the gateway. |
| 31 | `ReduceOnly` | The account is in a reduce only or default state (short of margin) and the order does not reduce risk. |

Details used after the colon include `hub` (`IngressFull:hub`), `sealing` (`RunEnded:sealing`), `subscribers` (`SessionLimit:subscribers`), `feed`, `history` and `instruments` (`Unsupported:...`).

Trigger rejects (`triggerRejected.reason`) use their own lower camel case names, listed under [`triggerRejected`](/websocket/order-entry/#triggerrejected).
