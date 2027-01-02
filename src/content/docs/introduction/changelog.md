---
title: "Changelog"
description: "Changes to the Xynthex APIs and protocols, by release."
sidebar:
  order: 9
---

Xynthex follows semantic versioning for its public protocols. Within a protocol version, the server may add optional fields to a message; clients must ignore fields they do not know and keep enumerated values they do not know as unknown, never as an error.

## 1.2.127 (2027-01-02)

- **Delta-weighted option flow impact**: order-flow impact on the index now includes options traded against the run's market makers weighted by delta, and excludes momentum trader flow (ADR 0017). No public trading API schema changes.

## 1.2.126 (2027-01-02)

- **Active factory market (ADR 0035) and faster futures mark**: updated the default roster so every market maker and arbitrageur trades (median future spread ~1.4 bp, default flow impact ~8 bp per 1,000 XYZ), shortened the futures mark half-life in live presets from 60 s to 5 s (capped at 0.5% of index from carry and 1 bp/s; perpetual and funding stay at 60 s), added human-readable order cancel/reject reasons in web Order history, and made the option chain header collapse overflow stats under `+n`.

## 1.2.125 (2027-01-02)

- **Depth-scaled index impact and flow-aware quoting**: scaled index order-flow impact with market maker depth and updated market makers to quote around flow-adjusted index levels so self-moved index round-trips cannot profit (ADR 0017).

## 1.2.124 (2027-01-02)

- **30-second bankruptcy bound (`liq.bankrupt_wait`) and web ADL banner**: on the live venue, an account with open positions stays below zero for at most 30 s before auto-deleveraging closes it at the mark (`atMark: true`) with the insurance fund covering the shortfall; when the fund cannot cover all bankrupt accounts together, they close at once and share it proportionally ([Margin and liquidation](/concepts/margin-and-liquidation/#liquidation)). The web app now shows a persistent dismissible banner on every screen whenever ADL closes a position.

## 1.2.123 (2027-01-01)

- **WebSocket account view live `adlClose` and `liquidationStatus`**: a WebSocket connection subscribed to `scope: "account"` without an open order session now receives live `adlClose` (before the resulting `position` update) and `liquidationStatus` events; connections with both receive each event once ([WebSocket account view](/websocket/account/#sequencing)).

## 1.2.122 (2027-01-01)

- **Liquidation order splitting**: liquidation sales of XYZ holdings and forced position closes exceeding an instrument's maximum order size are now split across multiple orders (up to 10 per pass per position) instead of failing in a single oversized order ([Margin and liquidation](/concepts/margin-and-liquidation/#liquidation)).

## 1.2.121 (2027-01-01)

- **Tighter linear liquidation slippage cap**: on the live venue, liquidation IOC orders on futures, perpetual and spot XYZ now cap slippage at 1% from the mark (`liq.max_slippage`), while options keep 5% via `liq.option_max_slippage` ([Margin and liquidation](/concepts/margin-and-liquidation/#liquidation)).

## 1.2.116 to 1.2.120 (2027-01-01)

- **Live actor changes in admin panel (ADR 0033), 250-level ladders and full-depth web order book**: added live actor roster updates (`PUT /api/v1/admin/roster` with `now`, `POST /api/v1/admin/roster/close`), raised market maker ladder depth to 250 levels per side, made the web order book scroll through every level of the feed with stable price anchoring and keyboard navigation, and improved simulator throughput at high depth.

## 1.2.115 (2027-01-01)

- **Factory options liquidity (`mm-options-2`) and mark-driven requotes**: the default build roster adds a second hedged options market maker (`mm-options-2`, tightening median option spreads from ~4.0% to ~0.8% of mark), and multi-book market makers now requote option series when a series' own mark moves by half of its half spread (manifest v22). No public trading API schema changes.

## 1.2.114 (2027-01-01)

- **Multi-book market makers (ADR 0034) and venue order-rate cap**: added multi-book market makers that quote across spot, futures, perpetual and options from a single inventory while hedging net delta (manifest v21), a ~7,300 orders/s aggregate actor rate cap in the admin roster, and admin panel alerts for history gaps, unverifiable previous runs and invalid saved rosters.

## 1.2.104 to 1.2.113 (2026-12-31)

- **Operator admin panel and live roster (ADR 0033)**: introduced the `/admin` operator panel (separate administrator accounts, immutable audit log with CSV export, live run overview/control, and persistent actor roster via operator-only `/api/v1/admin/*` and `/auth/admin/*` routes) and removed the legacy `/auth/admin/config` and `/internal/admin-config` routes (`isAdmin` remains in `GET /auth/me`, always `false`).
- **Direct port `8444` plain-text `502` note (1.2.104)**: documented in OpenAPI and [Runs and sessions](/concepts/runs-and-sessions/#the-end-of-a-run) that between runs, direct port `8444` returns a plain-text `502 Bad Gateway` body rather than the public proxy's JSON `{"error":"gateway unavailable"}`.

## 1.2.103 (2026-12-30)

- **Proxy `502`/`504` responses in OpenAPI and FIX/SBE shutdown reset**: declared `502` and `504` (`{"error":"gateway unavailable"}`, key `error` rather than `reason`) on every route in `openapi/xynthex.json` ([Errors](/concepts/errors/#rest-errors), [REST overview](/rest/overview/#errors)); FIX and SBE now close idle connections accepted during run shutdown with a TCP reset (`RST`) so the TLS proxy propagates the close, and clients are advised to put a 5 to 10 second timeout on logons ([FIX session](/fix/session/#logon-checks), [SBE market data](/sbe/market-data/#connect-and-authenticate)).

## 1.2.102 (2026-12-30)

- **Run-start first release handling**: in the first seconds of a run before the feed's first release, WebSocket and SBE `subscribe` requests that name instruments now wait for that release instead of failing `UnknownInstrument`; REST returns `503 IngressFull:hub` and FIX refuses `IngressFull` so clients retry ([Runs and sessions](/concepts/runs-and-sessions/#phases)).

## 1.2.101 (2026-12-30)

- **SBE session takeover termination**: an SBE order-entry session displaced by another logon of the same account now sends `SessionClosed` followed by FIXP `Terminate` with reason `SessionTakenOver` instead of staying connected ([Runs and sessions](/concepts/runs-and-sessions/#opening-a-websocket-session)). Messages sent while a session is being taken over may receive no answer; use report recovery to check whether they were accepted.

## 1.2.100 (2026-12-30)

- **FIX takeover Logout, WS `closeSession` and trigger `orderRejected`**: a FIX session displaced by takeover now receives `Logout (35=5)` with `Text (58)` `SessionTakenOver` (and refuses in-flight messages during close with `SessionNotOpen`); WebSocket `closeSession` with no session open now answers `NotLoggedOn`; WebSocket `orderRejected` for a trigger child now carries the trigger's instrument, side and leg instead of `0`; and clarified that keeping WebSocket `reqId` unique is the client's responsibility ([WebSocket connection](/websocket/connection/#message-envelope)).
- **Web Stop ticket, option ticket and instrument search**: Stop ticket now reports fired triggers whose child order was rejected and closes the "Already across" confirmation when order fields change; option ticket max loss and break-even apply only to opening contracts; and instrument search matches formatted strikes (`1,300`, `1300C`) and pairs (`XYZ/USDC`, `XYZUSDC`).

## 1.2.99 (2026-12-30)

- **Google sign-in browser binding**: `GET /auth/google` now sets a 10-minute `HttpOnly` cookie tying the OAuth flow to the originating browser, and `GET /auth/google/callback` returns `400` if the `state` came from a different browser.

## 1.2.98 (2026-12-30)

- **FIX burst handling without silent disconnect**: writing more than 1,024 FIX messages in one burst no longer closes the session without a Logout; each message now receives its answer (`IngressFull` or `RateLimited` when over a limit), matching SBE and WebSocket.

## 1.2.97 (2026-12-29)

- **Consistent JSON `413` over 2 MB on public host**: raised the public proxy limit from 1 MB to match the services' 2 MB cap so oversized bodies return JSON `413` instead of an HTML proxy page, aligned `/auth` to return `413` (not `400`) for bodies over 2 MB, and documented `413` on every route with a request body ([Errors](/concepts/errors/#rest-errors)).

## 1.2.96 (2026-12-29)

- **Consistent JSON errors for bad paths, bodies and `/auth` query flags**: `DELETE /auth/api-keys/{id}` with an invalid `allow_self` (and the Google callback) now return JSON `400` instead of plain text; REST bodies over 2 MB (`413`) and non-UTF-8 paths (`400`) now return `{"reason":"Unsupported"}` (with `param` and `detail` on `413`).

## 1.2.95 (2026-12-29)

- **`GET /api/v1/runs` large `before` cursor**: passing a `before` value of `2^63` or higher to [`GET /api/v1/runs`](/rest/run/list-runs/) now returns the newest page of runs instead of `503 Unsupported:history`.

## 1.2.94 (2026-12-29)

- **Web liquidation fill and order labels**: Account events, Fills, Order history and exported CSVs now distinguish liquidation orders and fills from the account's own. No API schema changes.

## 1.2.93 (2026-12-29)

- **SBE `EdgeReject` request ids and between-run hedged settlement**: SBE `EdgeReject` for `RateLimited`, `IngressFull` and `RunEnded` now echoes the request's `clOrdId` and `orderId` (previously `0`); documented that hedged legs whose instrument expired between runs settle as a single net `atRunStart` row with no `positionSide` (or no row when equal in size) ([Account summary](/rest/account/get-account/)).

## 1.2.92 (2026-12-29)

- **Liquidation spot XYZ sale reporting and hedge margin note**: liquidation sales of held XYZ are now reported on every protocol with `session: 0` (accept, fills and done) and included in `GET /api/v1/fills`, positions and `positionCount`; the web liquidation notice mentions XYZ sales; and documented that a hedged account with equal long and short legs and no cash must deposit before closing either leg ([Orders](/concepts/orders/#position-modes-one-way-and-hedge)).

## 1.2.91 (2026-12-29)

- **Documentation clarifications (hedged positions and FIX tag 77)**: clarified that `GET /api/v1/positions` rows do not carry a liquidation price (the web shows its own estimate), and that FIX `PositionEffect (77)` values outside the dictionary receive a session `Reject (35=3)` while `R` and `F` return `Unsupported` ([FIX order entry](/fix/order-entry/#newordersingle-d)).

## 1.2.90 (2026-12-28)

- **Web focus retention when an order ends**: when an order ends while keyboard focus is in its row (such as after a Modify that fills it), focus now moves to the next order's Modify button or the panel instead of falling to the page. No API schema changes.

## 1.2.89 (2026-12-28)

- **Web Modify self-trade notice and alert colors**: when a Modify is cancelled because its new price meets your own resting order, the UI now displays the reason; Account events name the book's refusal reason on Modify; and liquidation-in-progress and failed report-recovery notices render in red. No API schema changes.

## 1.2.88 (2026-12-28)

- **Replace quantity and `BookRefused` documentation**: clarified across REST docs and OpenAPI that replace `qty` (and `orderReplaced.qty`) is the new open quantity excluding already-filled lots (send `leaves` to change price only), that a replace refused with `BookRefused` (e.g. self-trade prevention) cancels the order ([Orders](/concepts/orders/#replace)), and that SBE and FIX carry trigger orders since SBE schema version 3.

## 1.2.87 (2026-12-28)

- **Web Chain accessible mark status and guest deletion logs**: Chain mark accessible names now include status (e.g. `mark 62.21 Expired`), and the auth service logs guest account deletions with reason (sign-out or 24-hour idle). No API schema changes.

## 1.2.86 (2026-12-28)

- **Web Chain settled expiry display**: once an expiry settles, the Chain header displays **Settled** with the settlement price instead of the last forward, strikes and term structure show **Settle**, and pages opened after expiry load strikes immediately. No API schema changes.

## 1.2.85 (2026-12-28)

- **WebSocket timeout and slow-consumer close codes**: server closes now send explicit close codes `4008` (`HeartbeatTimeout`) and `4009` (`SlowConsumer`) ([WebSocket connection](/websocket/connection/)); web Modify errors in Open orders wrap cleanly on narrow rows with concise iceberg limit text.

## 1.2.84 (2026-12-28)

- **WebSocket `runEnded` close code, REST `/book` duplicate `orders` and FIX session checks**: WebSocket closes after `runEnded` now carry code `1001` (`the run is over`); [`GET /api/v1/book/{id}`](/rest/market-data/get-book/) rejects repeated `orders` query parameters with `400 Unsupported`; FIX rejects `TestRequest` missing `TestReqID (112)` and `PossDupFlag (43)=Y` with missing or future `OrigSendingTime (122)`; and web Open orders shows iceberg display quantity only while part is hidden.

## 1.2.83 (2026-12-28)

- **Iceberg orders across all protocols (ADR 0031)**: `gtc` limit orders now accept `displayQty` on REST ([Place order](/rest/orders/place-order/)), WebSocket (`newOrder`), SBE schema version `6` ([SBE schema](/sbe/schema/)), and FIX `MaxFloor (111)` ([FIX order entry](/fix/order-entry/#newordersingle-d)), plus the web ticket. Hidden lots are excluded from public depth and marks; invalid values reject with `InvalidDisplayQty` (S1 `36`, [Errors](/concepts/errors/)).
- **L3 book by orders on request (ADR 0032)**: request per-level resting order queues (`[{ orderId, qty }]` in priority order) via [`GET /api/v1/book/{id}?orders=true`](/rest/market-data/get-book/), WebSocket `"orders": true` on market data `subscribe`, or SBE `Subscribe.orders` (`BookOrders`, template `25`, schema v6).

## 1.2.82 (2026-12-28)

- **RL execution environment, FIX validation, 4,096 carried accounts and guest rate limits**: added `xynthex/Execution1-v1` RL environment (ADR 0030); FIX rejects unsupported execution-modifying fields (`MinQty`, `ExpireTime`, `EffectiveTime`, `MaxShow`, peg/discretion/percentage/foreign currency) and mismatched `ExecInst` on `G` with `Unsupported`; runs now carry up to 4,096 accounts; `POST /auth/guest` rate-limits to 30 burst then 1/min per address (`429` with `Retry-After`); and repeated query parameters return `400` across `/instruments`, `/trades/{id}`, `/candles/{key}`, `/index`, `/fills` and `/runs`.

## 1.2.81 (2026-12-28)

- **Value agents (ADR 0029) and `bookDelta` note**: added eight simulated value agents trading against order-flow impact, and documented that `bookDelta` may carry levels with no net change or `0` for unseen levels.

## 1.2.80 (2026-12-28)

- **Live WebSocket option Greeks, `/marks?includeGreeks=true` and typed OpenAPI reports**: pass `"greeks": true` on WebSocket account `subscribe` ([Account view](/websocket/account/#subscribe-account)) or market data `subscribe` to stream Black 76 Greeks live; added `includeGreeks=true` on [`GET /api/v1/marks`](/rest/reference/list-marks/); typed every OpenAPI order report and fill schema by `type`; added `arbitrage` counters to `GET /api/v1/status`; and fixed `POST /api/v1/orders` right after `DELETE /api/v1/session` waiting for session close instead of returning `409 SessionLimit`.

## 1.2.79 (2026-12-28)

- **WebSocket binary frame errors and explicit close codes**: after `hello`, a binary client frame now receives `{"type":"error","reason":"Unsupported"}` instead of being silently dropped; frame-level disconnects now send explicit WebSocket close codes (`1009` over 64 KiB, `1007` non-UTF-8 text, `1002` invalid frame, `1003` binary `hello`) ([WebSocket connection](/websocket/connection/)).
- **Web Fills keyboard scroll and tab scroll reset**: made Fills in the account panel a keyboard Tab stop for scrolling, and reset scroll position to the top when switching tabs in the account panel, Portfolio orders, and the account dialog.

## 1.2.78 (2026-12-28)

- **Mass cancel duplicate query filter rejection**: [`DELETE /api/v1/orders`](/rest/orders/mass-cancel/) now rejects repeated query parameters (as well as unknown query parameters) with `400 Unsupported` (`param` and `detail`) and cancels nothing instead of silently using only the last value.
- **Documentation and web keyboard scroll**: clarified `acctSeq` gaps for protocol-unrepresented events and FOK self-trade rejection (`BookRefused:InsufficientLiquidity`) ([Orders](/concepts/orders/)), and made Order history and Account events keyboard Tab stops for scrolling.

## 1.2.77 (2026-12-27)

- **Web hedge mode Stop TP/SL and chart/event leg labels**: in hedge mode, the Stop tab's TP/SL now picks Long or Short instead of Open/Close, and chart order/trigger tags and Account events fills indicate which leg they open or close. No API schema changes.

## 1.2.76 (2026-12-27)

- **Hedge mode on FIX and SBE (schema v5)**: FIX now accepts `PositionEffect (77)` (`O` open, `C` close) on `NewOrderSingle (D)` for orders and triggers in hedge mode and echoes it on `ExecutionReport (8)` ([FIX order entry](/fix/order-entry/#newordersingle-d)). SBE schema bumped to version `5` ([SBE schema](/sbe/schema/)), adding `NewOrder.execInst` bits 2 (`long`) and 3 (`short`), `PlaceTrigger.positionSide`, `OrderDone.reqRef`/`reqSession`, and `positionSide` on order reports, `AdlClose` and `TriggerAccepted` (older clients keep working by advancing by `blockLength`). Naming a leg in `oneWay` mode or on spot now rejects with `PositionSide` (S1 `35`); omitting a leg on a derivative in `hedge` mode rejects with `Unsupported` on FIX/SBE.
- **REST settled forward and simultaneous order close**: [`GET /api/v1/reference`](/rest/reference/get-reference/) no longer returns the forward of an already settled expiry, and [`POST /api/v1/orders`](/rest/orders/place-order/) now always returns the state of the submitted order even when it immediately triggers the cancellation of another resting reduce-only order.

## 1.2.75 (2026-12-27)

- **Hedge mode over REST, WebSocket and web (ADR 0028, issue #35)**: added [`GET /api/v1/account/position-mode`](/rest/account/get-position-mode/), [`PUT /api/v1/account/position-mode`](/rest/account/set-position-mode/), WebSocket `setPositionMode`, and **Account > Position mode** to switch between `oneWay` (default) and `hedge` (persisting across runs; requires no open derivative position, live derivative order, or open derivative trigger). In `hedge` mode, derivative orders and triggers name `positionSide` (`long` or `short`), [`GET /api/v1/positions`](/rest/account/list-positions/) returns one row per open leg (`<instrument>:long`, `<instrument>:short`) with margin on the net, and [`GET /api/v1/account`](/rest/account/get-account/) exposes `positionMode` ([Orders](/concepts/orders/#position-modes-one-way-and-hedge)).
- **Deposit balance cap and web focus/height**: `POST /auth/deposit` now refuses with `400` any deposit that would push a balance above `10^15` quanta; fixed keyboard focus after Cancel during loading and ticket fit up to 759 px height.

## 1.2.74 (2026-12-27)

- **Web short-window layout and sign-in focus**: gave two book levels per side to the ticket on 640 to 719 px high windows, kept book prices visible on wide windows under 640 px high, and preserved keyboard focus across the sign-in button and connecting card. No API schema changes.

## 1.2.73 (2026-12-27)

- **REST Bearer header, `orderDone` cancel ids and FIX trigger replace**: REST accepts the `Bearer` authorization scheme case-insensitively and returns `WWW-Authenticate: Bearer` on `401`; `orderDone` on WebSocket and REST now includes `reqRef` and `reqSession` for requested cancels; FIX `OrderCancelReplaceRequest (G)` targeting an open trigger now returns `Unsupported` as documented.
- **Web landscape mobile Trade, instrument keyboard scroll and login transition**: stacked Trade panels with scrolling under 640 px height, fixed arrow-key scrolling in the instrument list, kept the login card visible until the trading screen finishes loading, and standardized "API key" wording.

## 1.2.72 (2026-12-27)

- **Core hedge mode foundation (ADR 0028, issue #35)**: added core, tape, checkpoint and run-carry support for holding both a long and a short leg in the same derivative with margin on the net. No protocol or UI exposes hedge mode yet, and one-way accounts are unchanged. No OpenAPI schema changes.

## 1.2.71 (2026-12-27)

- **Web header contract format and ticket refusal wrapping**: extended compact dated-contract headers up to 720 px so option prices do not run under the run pill at 640 to 655 px, kept three lines for ticket refusals up to 1360 px, and shortened the reduce-only refusal text so neither clips. No API schema changes.

## 1.2.70 (2026-12-27)

- **Web header strike visibility up to 640 px**: extended compact dated-contract headers up to 640 px so options no longer lose their strike between 540 and 595 px. No API schema changes.

## 1.2.69 (2026-12-27)

- **Web full ticket refusal text**: ticket rejections now wrap across two lines (three on narrow screens) with the reason and action first and `ClOrdId` last instead of truncating into a hover-only tooltip. No API schema changes.

## 1.2.68 (2026-12-27)

- **Web mobile option send button, dated headers and run pill popover**: option send buttons now include the expiry (`BUY 1 · 22 Jan 1300-C @ 20.00`), mobile headers format dated contracts by day (`XYZ 25 Jun`, `22 Jan 1300-C`), and the run pill opens its time-remaining popover even when all past runs are verified. No API schema changes.

## 1.2.67 (2026-12-27)

- **Self-trade prevention visibility on REST and web**: updated [`POST /api/v1/orders`](/rest/orders/place-order/) and OpenAPI `422` documentation for `BookRefused` (`SelfTradePrevention`) when an order meets your own resting order (or partial fills followed by `cancelReason: "selfTradePrevention"`), and displayed the book's reason beside `BookRefused` in the web ticket and Order history.

## 1.2.66 (2026-12-27)

- **Web large-phone header, account panel tabs and folded Chain charts**: kept instrument names readable on 420 to 480 px phones by moving run countdown into the run pill popover (except in the final minute), moved account panel actions to a second row up to 540 px so selected tabs are never clipped, and fixed ARIA references on folded Chain chart tabs. No API schema changes.

## 1.2.65 (2026-12-26)

- **Order latency optimization (self-trade check and ledger zero-sum)**: scoped self-trade prevention checks to the account's own side of the book and simplified the ledger zero-sum check to plain integer arithmetic, cutting per-order latency with no output changes. No API schema changes.

## 1.2.64 (2026-12-26)

- **Expired API keys close open sessions**: an API key whose `exp` passes now closes its open WebSocket, FIX and SBE sessions within about a second with `NotAuthorized:expired`, matching revocation ([Accounts and API keys](/concepts/accounts-and-keys/#revoke-a-key), [Authentication](/concepts/authentication/#verification)).
- **Account `positionCount` and new-account startup endpoints**: clarified on [`GET /api/v1/account`](/rest/account/get-account/) that `positionCount` is not known while `collateral` is `null` during the first seconds of a run; [`GET /api/v1/positions`](/rest/account/list-positions/) returns `503 IngressFull:hub` (instead of `403 NotExternal`) during a new account's first tenths of a second until its first view, and [`GET /api/v1/equity`](/rest/account/get-equity/) returns an empty curve; `POST /auth/deposit` and guest sign-up no longer leak internal venue addresses when unreachable.
- **Web Portfolio, Chain, Order book and Account events**: neutral Portfolio equity curve line, aligned tablet/phone order book grouping, second-row account panel actions on 760 to 900 px tablets, fixed `SESSION` timestamp ordering in Account events, and fixed 280 px Chain chart height with scrollable strikes centered on ATM.

## 1.2.63 (2026-12-26)

- **Order latency optimization (option marks and parity arbitrageurs)**: option marks now compute effective time to expiry once per expiry instead of once per option (eliminating up to 0.3 s per-second queuing behind mark updates), and parity arbitrageurs skip exact evaluation of strikes with no pre-fee edge. No output or API schema changes.

## 1.2.62 (2026-12-26)

- **REST JSON parameter errors**: non-numeric instrument `id` path parameters now return `400 Unsupported` as JSON with `param: "id"` and `detail` instead of plain text, and [`GET /api/v1/trades/{id}`](/rest/market-data/list-trades/) also returns `param` and `detail` for invalid `limit`.
- **Positions `503` before the first view**: [`GET /api/v1/positions`](/rest/account/list-positions/) and [`GET /api/v1/positions/{positionId}`](/rest/account/get-position/) now return `503 IngressFull:hub` (retry with backoff) during the first seconds of a run or new account until the account's first collateral view is out, instead of returning an empty list or `404`.
- **WebSocket unreadable frame ids**: an `error` frame for an unparseable client message now echoes `id`, `reqId` and `clOrdId` when they can be read from the frame ([WebSocket connection](/websocket/connection/#error)).
- **API key label and `ttl_days` validation**: labels are counted in Unicode characters (up to 64, requiring at least one visible character) rather than bytes, and `ttl_days: 0` is now rejected with `400` instead of minting a 1-hour key ([Accounts and API keys](/concepts/accounts-and-keys/#create-a-key)).
- **Web Chain and Trade**: 25D risk reversal and butterfly now include every strike of the expiry regardless of the strikes filter; the compare selector appears only on the IV smile chart; the IV smile axis fits strikes with a mark IV and reports omitted strikes; vertical swipes on mobile candles scroll the page; and order book side icons are distinguished by shape as well as color (with high-contrast support).

## 1.2.61 (2026-12-26)

- **FIX run-end Logout and unknown-instrument recovery**: an open FIX session now answers any undispatched commands with `RunEnded` and sends `Logout (35=5)` with `Text (58)` `RunEnded` before closing at the end of a run ([Runs and sessions](/concepts/runs-and-sessions/#the-end-of-a-run)); fixed a bug where a rejected order on an unknown instrument halted subsequent reports and prevented report recovery (`U1`) from completing with `U2`.
- **Web Portfolio 320 px quantity fit**: Modify and Cancel no longer cover the end of a three-figure quantity beside a price of 1,000 or more at 320 px. No OpenAPI schema changes.

## 1.2.60 (2026-12-26)

- **Web mobile Portfolio overlap and run-change focus**: prevented Modify and Cancel from covering order quantity and Close from covering refused TP/SL text at 320 px in Portfolio, and restored focus after a run change to the previously focused control instead of jumping to the top of the page. No API schema changes.

## 1.2.59 (2026-12-26)

- **Web chain header forward, compact account panel toggle and key focus**: placed the forward under **Strike** in the chain header (leaving the forward line clear of text), turned Expand/Collapse into an arrow under 1680 px so mobile tabs fit without clipping, kept stacked sign-in backdrop candles behind no text, moved focus to the new key or list after creating/revoking an API key, and kept TP/SL levels and order prices visible beside Close and Cancel at 320 px. No API schema changes.

## 1.2.58 (2026-12-26)

- **Web design and copy pass across Chain, Portfolio, Account and Login**: gave the options chain full width until a contract is selected, moved past-run verification notices into the run pill menu with a dot indicator, unified Expand/Collapse into one stationary button, standardized copy ("API key", "margin data", "speed", "Tap" on touch), improved phone/tablet layouts for endpoints, Portfolio and Login, fixed Close button overlap on liquidation price (1440 px) and refused TP/SL text on phones, preserved expiry focus when closing a contract, and enabled keyboard scrolling on the fills table in every browser. No API schema changes.

## 1.2.57 (2026-12-26)

- **Web Portfolio TP/SL, Chain touch ticket bar and Stop prompts**: enabled placing and editing TP/SL directly from Portfolio, added a touch bar on phones/tablets when tapping any chain price cell to jump straight to its ticket, improved Stop tab missing/invalid field prompts, hid inactive book controls on the Trades tab, dropped milliseconds on narrowest phone trade times instead of clipping the last digit, reported lone TP/SL refusals on the position row, and matched mobile TP/SL button naming and height to Close. No API schema changes.

## 1.2.56 (2026-12-25)

- **Web TP/SL button, refusals, live firing and mobile layout**: restored button styling on the position TP/SL trigger (showing **TP/SL** when none is set), stacked TP over SL on phones with `+n` for extra triggers of the same kind, displayed full venue refusal reasons in plain words on the position row, announced fired levels inside an open TP/SL dialog while tracking position size until edited, returned focus to **Save changes** after dismissing **Save anyway**, aligned accessible button names with visible labels, and included position side, size, entry and mark in the dialog header even with no existing levels. No API schema changes.

## 1.2.55 (2026-12-25)

- **Web TP/SL editing, Triggers tab and chart styling**: open TP/SL levels can now be edited (or a missing side added) from the TP/SL dialog by placing the replacement triggers first and cancelling the old ones only after the venue accepts them; added a dedicated **Triggers** tab with live counts in Trade and Portfolio; moved position TP/SL into its own column (`1,010.00 / 990.00` or **Add**); and styled chart trigger lines solid (buy color for take profit, sell color for stop loss, neutral for standalone stops) with dashed lines for resting orders. No API schema changes.

## 1.2.54 (2026-12-25)

- **Web TP/SL and stop trigger visibility**: newly placed stops and TP/SL brackets now appear immediately on the chart with level tags and cancel buttons, show on the position row, increment the open triggers count, and list open triggers with individual Cancel buttons inside the TP/SL dialog. No API schema changes.

## 1.2.53 (2026-12-25)

- **Web starting dialog keyboard scroll and margins**: the run-starting dialog keeps its progress bar visible on short screens, supports keyboard scrolling of its steps, and preserves 16 px side margins at every width on both start and end dialogs. No API schema changes.

## 1.2.52 (2026-12-25)

- **Web run dialog sizing and skip link**: centered run start/end dialogs so their text scrolls while buttons remain visible on short screens, added margins to the unlisted-instrument card, and hid "Skip to order ticket" while those dialogs block the ticket. No API schema changes.

## 1.2.51 (2026-12-25)

- **Web mobile sealing dialog and Cancel all outline**: stacked dialog buttons vertically on phones with wrapping subtitles so **Notify me when live** stays inside the dialog, and outlined **Cancel all** in Trade's open orders with the error color to match Portfolio. No API schema changes.

## 1.2.50 (2026-12-25)

- **Web unanswered-order notice and tactile button styling**: displayed the full unanswered-order warning above Send with a Dismiss button, styled buttons as tactile raised keys with two-line wrapping for long labels, outlined Cancel in open triggers with the error color, switched Portfolio filters and price shortcuts to the interface font, and made Modify gray. No API schema changes.

## 1.2.49 (2026-12-25)

- **Web row button sizing and neutral Account events**: matched Modify button height to Cancel in open orders (26 px desktop, 44 px touch target on mobile with 32 px drawn height so adjacent rows do not touch), standardized buttons on the interface font, and restricted colored highlights in Account events to rejections, forced closes, liquidations and run changes. No API schema changes.

## 1.2.48 (2026-12-25)

- **Web sign-in during restart and neutral badges**: signing in while the venue restarts now waits, reports delays, and resumes an already created temporary account instead of creating a duplicate; refined button hover/active/focus states and made informational badges neutral. No API schema changes.

## 1.2.47 (2026-12-25)

- **Accounts created during run change preserved**: fixed a race where an account created while the venue transitioned between runs was missing from the next run until a new token was issued. No API schema changes.

## 1.2.46 (2026-12-25)

- **Web sign-in during sealing and login accessibility**: signing in while a run is sealing now opens an order session automatically in the next run; the login connecting card distinguishes steps by mark and text rather than color alone and announces each retry once without reading every countdown tick; and the **Reload needed** card moves focus to its button with the reason attached. No API schema changes.

## 1.2.45 (2026-12-25)

- **Web reload card and retry wording**: titled the login version card **Reload needed** and updated the connecting card retry line to explain timing and cause in venue terms without reporting a normal run end as a fault. No API schema changes.

## 1.2.44 (2026-12-25)

- **Web venue-oriented login cards**: updated the connecting, rejected-token and version-mismatch login cards to use venue language instead of protocol terms, and ticked **Signed in** only once the venue accepts the token (rather than when sent). No API schema changes.

## 1.2.43 (2026-12-25)

- **Web run-start card wording and mobile margins**: renamed run-start steps in market terms (Connected, Signed in, Run found, Instruments, Order books, Account), stopped reporting run end as a fault on reconnect notices, and fixed margins and run-id clipping on mobile **Connecting to the run** cards. No API schema changes.

## 1.2.42 (2026-12-25)

- **Web version notice and Chain waiting text**: fixed Reload button text contrast on the new-version notice and stale-build screen, placed the new-version notice above the mobile Buy/Sell bar with 44 px buttons, and aligned the Chain's waiting message cleanly on narrow windows. No API schema changes.

## 1.2.41 (2026-12-25)

- **Web session auto-open, VWAP reset and sealing figures**: automatically opens a new account's order session if initially refused with `UnknownAccount` before admission; fixed a false VWAP spike and stale carry after run changes; preserved sealing-screen fills, realized PnL, equity and CSV when the orders socket enters the next run first; fixed Chain startup text, mobile API key revoke confirmation visibility, 44 px confirmation buttons and Buy/Sell landmark region. No API schema changes.

## 1.2.40 (2026-12-25)

- **Web Chain single OTM IV per strike**: the Options Chain now displays one implied volatility per strike derived from its out-of-the-money option mark (computing call and put Greeks, contract panel, ATM IV and position deltas from that IV; the Skew tab continues to compare each option from its own mark). No API schema changes.

## 1.2.39 (2026-12-25)

- **Web login, account window, mobile and chain polish**: the login page now highlights one primary action at a time with concise run duration and verification figures; on mobile, Trade keeps Buy/Sell action buttons at the bottom until the ticket is visible, Chain labels Calls and Puts, and controls are 44 px tall; the account menu states session and cancel-on-disconnect status in one line and names temporary logout **Log out and delete account**.
- **Web new-account balance delivery and account view retries**: fixed a race where a newly created account could show missing balances until reload, added automatic backoff retries when the account view subscription is busy, ensured starting a temporary account after a failed logout retries logout first, and fixed screen-reader logout confirmation, quick deposit button labels, and Fills/Order history Instrument headers.

## 1.2.38 (2026-12-25)

- **`POST /auth/logout` error handling and API key label validation**: `POST /auth/logout` now returns `500` (`{"error":"logout failed"}`) and preserves the session cookie when the account store fails so logout can be retried; `POST /auth/api-keys` now also rejects labels containing Unicode text direction characters ([Accounts and API keys](/concepts/accounts-and-keys/#create-a-key), [Errors](/concepts/errors/#account-service-errors)).
- **Web auth error messages and print layout**: failed logouts now warn on the login page with Retry/Resume actions; `/auth` network/timeout/rate-limit errors display plain messages (timing out after 15 s); and portrait printing of the Chain IV chart no longer overlaps figures or term structure.

## 1.2.37 (2026-12-24)

- **Web missed-report notices and cancelled triggers**: notices for fills and orders that did not reach the page no longer attribute a cause (so orders cancelled when the page's own session closed are not blamed on REST or another tab); Account events lists every cancelled trigger with its reason, and Order history no longer prompts to load orders when only a trigger is missing.

## 1.2.36 (2026-12-24)

- **Web Realized card count and non-filling REST orders**: Portfolio's Realized card now counts all fills of the run rather than capping at the 50 kept in a list; with an open order session, an order or trigger placed over REST or from another tab that ends without filling now catches up into Order history and Account events without waiting for the next fill (and with the session closed, both note that some reports did not reach the page).

## 1.2.35 (2026-12-24)

- **Web REST order catch-up beside an open session**: when an order is sent over REST or from another tab while the web order session is open, Fills, Order history, Account events and the tape now fetch the missed fills about a second later instead of asking to open a session that is already open.

## 1.2.34 (2026-12-24)

- **Closed-position totals on `GET /api/v1/account`**: [`GET /api/v1/account`](/rest/account/get-account/) now includes `collateral.closed` (`{ realised, fees, funding }` in cash quanta), matching the WebSocket account view; combined with the rows of [`GET /api/v1/positions`](/rest/account/list-positions/) at the same `seq`, it gives the account's totals for the run.
- **Web notices for unseen REST orders**: when orders are placed over REST while the web app has no open order session, Fills, Order history, Account events and the tape now indicate that some records did not reach the page and how to load them.

## 1.2.33 (2026-12-24)

- **Closed-position totals on WebSocket `collateral`**: the WebSocket account view's `collateral` payload ([Account view](/websocket/account/#collateral)) now carries optional `closed` (`{ realised, fees, funding }`), summing realised PnL, fees and funding over positions closed in the run (including carried positions counted from their carried basis).
- **Web server-backed realized total and clock sync**: "Realized this run" now uses the server's own count (holding across reloads, expiries, carried closes and REST orders), and the web app re-reads the server clock every two minutes and when returning to the tab.

## 1.2.32 (2026-12-24)

- **Named `segment` errors and API key label validation**: [`GET /api/v1/candles/{key}`](/rest/market-data/get-candles/) and [`GET /api/v1/index`](/rest/market-data/get-index/) now include `param: "segment"` and `detail` on `400 Unsupported` for invalid `segment` values; `POST /auth/api-keys` now rejects labels containing control characters with `400` ([Accounts and API keys](/concepts/accounts-and-keys/#create-a-key)).
- **Web multi-fill realized total, server clock and 320 px chart**: fixed "Realized this run" after multi-fill orders, synced run countdowns, sealing times and API key relative times to the server clock, and fixed the `1d` chart timeframe button at 320 px width.

## 1.2.31 (2026-12-24)

- **Web uPnL sync, run-join banner and Stop validation**: Portfolio's Unrealized PnL card, the collapsed Trade summary line and the margin panel now update with each position's mark alongside the table rows; joining an active run shows **Connecting to the run** instead of "Next run is starting"; and the Stop tab uses the same quantity validation messages as the order ticket. No API schema changes.

## 1.2.30 (2026-12-24)

- **Web focus rings and large quantity validation**: focus rings inside scrollable panels (Chain term structure, collateral rows, tape and Portfolio side column) now render inset without clipping, and oversized quantities report instrument size limits consistently across the ticket, Stop tab, Modify and TP/SL. No API schema changes.

## 1.2.29 (2026-12-23)

- **Limit order missing/zero price validation**: [`POST /api/v1/orders`](/rest/orders/place-order/) with `ordType: "limit"` and missing or `"0"` `price` now returns `400 InvalidPrice` (`param: "price"`) at the REST edge instead of `422 ZeroPrice` from the venue.
- **OpenAPI `PreviousRunStatus` schema fix**: separated `PreviousRunStatus` (`runId`, `verification`, `outputHash`, `reason`) on `GET /api/v1/status` and `GET /api/v1/run` from `PreviousRun` (`runId`, `realised`, `fees`, `funding`) on `GET /api/v1/account`, eliminating a schema name collision for strict OpenAPI clients.
- **Web accessibility**: fixed `aria-controls` on collapsed Trade bottom-panel tabs and made Chain term-structure rows keyboard-focusable.

## 1.2.28 (2026-12-23)

- **Reliable web order session reopen across runs**: the web app now preserves its reopen intent across sealing reconnects and socket drops, retries busy/`SessionLimit` refusals with backoff (never auto-taking over), triggers reopen from the orders stream's own `runStatus` in every view, and displays **No order session: you cannot trade** with the reopen/takeover button on Portfolio and Chain when no ticket is visible.
- **1% margin cushion on Max and narrow mobile tabs**: the web ticket's **Max** button now keeps 1% of available margin free (`1% kept`) when margin moves with the mark or book (no cushion for reduce-only, spot, or capped-fee limit buys), and bottom-panel tabs wrap cleanly under 420 px. No API schema changes.

## 1.2.27 (2026-12-23)

- **Web order ticket accuracy (price band, Max and Reduce only)**: the order ticket now previews exact venue price-band behavior (reject for GTC, edge clipping for IOC/FOK/market), aligns the **Max** button and 25/50/75% shortcuts with the margin-computed Max size (including market order collar reserves), and caps **Max** to the open reducible position when **Reduce only** is checked.
- **Run-change notice and mobile layout**: the run-change notice and Account events now explicitly count cancelled stops and take-profits and warn when a carried position continues without its stop; fixed mobile stacking for preferences and chart pane separators, 320 px instrument picker fit, and narrow-screen options chain initial scroll (centering on Bid, Mark, Ask and strike). No API schema changes.

## 1.2.26 (2026-12-23)

- **Closing at a loss (`xynthex-m2/4`) and option price band**: default margin rule updated to `xynthex-m2/4` (`MarginRule::M2V4`): risk-reducing orders priced through the mark must fit their loss plus fee (with resting orders' losses) inside collateral (or equity when selling a held option), else `422 InsufficientCollateral` for GTC/replace or clipped for market/IOC/FOK. Price band (ADR 0027) now also applies to options (larger of 5% of the index or 10% of the option mark) ([Orders](/concepts/orders/#price-band), [Margin and liquidation](/concepts/margin-and-liquidation/#pre-trade-checks)).
- **Liquidation cushion, worthless options and live status**: live liquidation now targets `MaintenanceBuffer` (`1.1x` maintenance margin), closes worthless short options using an allowance of `max(5% mark, 0.1% index, 2 ticks)`, preserves closing orders when a pass can close nothing, and reports in-progress passes as `state: "started"` with `outcome` `open` or `planUnavailable` (reporting `state: "ended"` with `outcome: "recovered"` when healthy again). The same liquidation state change applies to SBE (`state` `0`) and FIX (`20008=0`, now with `20009`) ([Account summary](/rest/account/get-account/)).
- **Bounded live order-flow impact**: capped the decaying log impact level in live presets to `+/-0.03` (`+3.05%` / `-2.96%`) so chained large orders cannot push the index unboundedly.

## 1.2.25 (2026-12-22)

- **Live liquidation and transient order-flow impact**: enabled live liquidation (`1,000,000` USDC insurance fund, `largest-mm` order, `adl.max_shift` `0.10`, [Margin and liquidation](/concepts/margin-and-liquidation/#liquidation)) and transient linear order-flow impact on the live index (1-minute half-life) in the live `serve` presets, with a liquidation notice above the web Positions table.

## 1.2.24 (2026-12-22)

- **Crawlable web landing page and real 404s**: the web app prerenders its description, links, canonical URL and JSON-LD into `index.html`, serves `sitemap.xml`, `llms.txt` and the IndexNow key, clarifies that Xynthex is a simulated deterministic exchange settled in simulated USDC, and returns real `404` pages for unknown paths.

## 1.2.23 (2026-12-21)

- **Resting order margin (`xynthex-m2/3`)**: default margin rule switched to `xynthex-m2/3` (`MarginRule::M2V3`): resting orders on futures, perpetuals and options always reserve initial margin at the mark (a favorable limit never offsets IM), and non-risk-reducing resting orders on accounts below maintenance margin are automatically cancelled (`cancelReason: "reduceOnly"`) at the next mark ([Orders](/concepts/orders/#resting-order-margin-and-closing-at-a-loss-xynthex-m24)).
- **Mass cancel unknown instrument**: [`DELETE /api/v1/orders`](/rest/orders/mass-cancel/) with an unlisted `instrument` now returns `422 UnknownInstrument` (`massCancelRejected` across REST, WebSocket, FIX and SBE) instead of `200` with `0` cancelled.
- **Spot `reduceOnly` validation and PascalCase REST reasons**: `POST /api/v1/orders` with `reduceOnly: true` on the spot book returns `400 Unsupported` (`param: "reduceOnly"`), and all REST reject reasons are PascalCase in both top-level `reason` and nested `reports` (including `triggerRejected`).
- **Web security and CORS**: removed `.js.map` source maps from production builds, announced `GET, POST, PUT, DELETE, OPTIONS` in `/api/v1` `Access-Control-Allow-Methods`, restricted `ws://` in web CSP to localhost only, and added real `/robots.txt` and `/favicon.ico`.

## 1.2.22 (2026-12-20)

- **Live arbitrageur packages**: updated the live taker population (`TakerProfile::arbitrage`, `ArbitrageSpec`) with a dedicated 1 bp arbitrage taker tier and multi-level sweep evaluation so live relation arbitrageurs actively execute calendar, perpetual basis and cash-and-carry packages.

## 1.2.21 (2026-12-20)

- **Reject `tif` on REST market orders**: [`POST /api/v1/orders`](/rest/orders/place-order/) now refuses a `tif` field on a market order with `400 Unsupported` (`param: "tif"`) instead of ignoring it (WebSocket, SBE and FIX continue to ignore TIF on market orders).
- **Named 400 errors on candles and index**: [`GET /api/v1/candles/{key}`](/rest/market-data/get-candles/) and [`GET /api/v1/index`](/rest/market-data/get-index/) now include `param` and `detail` on `400 Unsupported` for `tf`, `from`, `to` and `limit` (listing the supported timeframes for `tf`).
- **Web deploy notice**: the "A new version is available" banner now also detects CSS-only deploys by comparing the entry stylesheet hash alongside the entry script.

## 1.2.20 (2026-12-19)

- **Order session takeover**: WebSocket `openSession` accepts an optional `"takeover": true` flag (default `false`). When the account is at its interactive session limit, the gateway closes the oldest open interactive session of the same account as a `logout` (applying its cancel-on-disconnect rule; never closing a REST session) and opens the new session once the close completes. The displaced connection receives `sessionClosed` with `closeReason: "takenOver"` (stored reports record `logout`). In the web app, `SessionLimit` now offers **Take over session** in the order ticket, and a displaced tab stays closed until manually reopened ([WebSocket order entry](/websocket/order-entry/#opensession), [Runs and sessions](/concepts/runs-and-sessions/#opening-a-websocket-session)).

## 1.2.19 (2026-12-19)

- **Web deploy update notice and chart bar fitting**: open web tabs check every 5 minutes (and on focus) for a newer deployed build and show a non-intrusive **A new version is available** banner with Reload/Dismiss; switching to timeframes with few bars (such as `1d`) now fits bars cleanly across the chart width (up to 48 px per bar) while preserving manual zoom.

## 1.2.18 (2026-12-19)

- **API key scope help text**: clarified in the web API keys panel that a `trade` key reads its own account (balances, positions, fills) on `/api/v1`, while `account` is for managing the account (keys, deposits, profile, cancel on disconnect) ([Accounts and API keys](/concepts/accounts-and-keys/#create-a-key)). No API schema changes.

## 1.2.17 (2026-12-19)

- **Time-varying live market activity**: added a deterministic market activity factor (`ActivitySpec::live`) scaling noise trader and limit-taker order rates on live runs (combining a log-space Ornstein-Uhlenbeck regime, Hawkes-like bursts after large index moves or prints, and UTC hour seasonality, bounded between `0.15x` and `6x` base rate while preserving hourly average volume). No public API schema changes.

## 1.2.16 (2026-12-19)

- **Automatic web order session reopen across runs**: the web app now automatically reopens its order session in the new run (with the same cancel-on-disconnect choice) once the run is `live`, provided the session was open when the previous run ended. If reopening is refused, the order ticket displays **Reopen order session** directly in place of Buy/Sell, and the run-change notice is informational with Dismiss only ([Runs and sessions](/concepts/runs-and-sessions/#what-carries-over-between-runs)).

## 1.2.15 (2026-12-19)

- **Aggregated chart fill markers**: fills on the web chart are grouped into one marker per bar and side (`B` or `S` plus the total filled quantity in that bar) instead of stacking one arrow per fill.

## 1.2.14 (2026-12-19)

- **Multi-timeframe chart history on instrument switch**: switching instruments on a timeframe above 1s now retains and applies the timeframe candle history request even before the instrument's first stream message arrives.

## 1.2.13 (2026-12-19)

- **Layered market makers and varied taker population**: the live market now runs multiple distinct market makers on every linear book (`MarketProfile::LAYERED`: six extra makers on `XYZ-PERP`, three on spot and each future, resting deeper liquidity inside the 5% price band with rapid replenishment) alongside a varied taker population (`TakerProfile::live`: noise, momentum, mean-reverting, limit-order and parity/relation arbitrage agents).
- **Historical fills validation and `latest` alignment**: [`GET /api/v1/fills?runId=`](/rest/orders/list-fills/) returns `400 Unsupported` (`param: "runId"`) when `runId` is not a valid UUID and `404 UnknownRun` for an unknown UUID. For an earlier `ended` run, `latest` now matches the account's last report `acctSeq` as served live (rather than only its last stored fill).
- **Settlement TWAP window carry across runs** (ADR 0025 addendum): an expiry whose 30-minute `settlementWindow` spans a run boundary now carries its fixings across runs and settles at the full-window TWAP ([Runs and sessions](/concepts/runs-and-sessions/#expiries-settle-inside-a-run)).
- **Web chart multi-timeframe history**: timeframes above 1s read their own candle history from `GET /api/v1/candles/{id}?tf=<tf>` across runs (up to 10,000 bars per timeframe), and the timeframe selector adds `1h`, `4h` and `1d`.

## 1.2.12 (2026-12-17)

- **Historical fills across runs** (ADR 0026 addendum): added [`GET /api/v1/runs`](/rest/run/list-runs/) (newest-first paged list of runs with `before` cursor and `status`: `running`, `ended`, `interrupted`) and `runId` query parameter on [`GET /api/v1/fills`](/rest/orders/list-fills/) to read earlier runs' fills and ADL closes with the same `acctSeq`s and paging (`404 UnknownRun` for unknown ids; 100,000 fills per account retained across runs by default). `/api/v1/status` reports `history.accountDropped`.
- **Previous run totals**: [`GET /api/v1/account`](/rest/account/get-account/) includes `previousRun` (`{ runId, realised, fees, funding }`) for accounts carried from the prior run.
- **Replace order semantics**: clarified that [`PUT /api/v1/orders/{orderId}`](/rest/orders/replace-order/) and [`PUT /api/v1/client-orders/{clOrdId}`](/rest/orders/replace-client-order/) perform a full cancel-and-replace requiring both `price` and `qty`.

## 1.2.11 (2026-12-17)

- **Round option strike steps**: option strike spacing derived from a carried index now snaps to round steps (`1`, `2`, `5`, then `{1, 2, 2.5, 5} x 10^k`), while carried off-lattice strikes stay listed.

## 1.2.10 (2026-12-17)

- **5% linear price band** (ADR 0027): orders on spot, futures and perpetual books are banded within 5% of the last mark (`mark * 1.05` for buys, `mark * 0.95` for sells). Resting orders and replaces beyond the band reject with `PriceBand`; market, IOC and FOK orders clip to the band with remainder cancelled as `priceBand` (FIX `PriceBand`, SBE `cancelReason` `12`) or reject `PriceBand` if nothing can trade ([Orders](/concepts/orders/#price-band)).

## 1.2.9 (2026-12-17)

- **Run-change settlement visibility**: carried positions whose expiry passed between runs now appear in `settled` on [`GET /api/v1/account`](/rest/account/get-account/) and WebSocket account view with `instrument: 0` and `atRunStart: "<symbol>"`, and are counted in the web run-change notice.

## 1.2.8 (2026-12-17)

- **Carried option strikes stay listed**: when a new run re-centers option chains, carried option strikes (call and put) remain listed in their expiry's chain so open positions carry over rather than settling early.

## 1.2.7 (2026-12-16)

- **Accounts carry balances and positions across runs** (ADR 0026): continuing runs carry each account's cash (floored at `0`), XYZ and open positions (`lots`, `basis`, `entryPrice`, matched by `symbol`); open orders and triggers still cancel at run end ([Runs and sessions](/concepts/runs-and-sessions/)).
- **Order entry by `symbol` and `runId` on instruments**: [`POST /api/v1/orders`](/rest/orders/place-order/) accepts `symbol` in place of `instrument`, and [`GET /api/v1/instruments`](/rest/instruments/list-instruments/) returns `runId`.

## 1.2.6 (2026-12-16)

- **Expiries settle inside a run** (ADR 0025): runs now list and settle expiries falling within their span at `08:00 UTC` simulated time (TWAP over `settlementWindow`), cancelling resting orders/triggers with `expired` (FIX `Expired`, SBE `cancelReason` `11`), settling open positions, transitioning expired instruments to `Expired` (`NotActive` on new orders), and listing the next expiry immediately ([Runs and sessions](/concepts/runs-and-sessions/#expiries-settle-inside-a-run)).

## 1.2.5 (2026-12-16)

- **Web "Realized this run" fallback**: when web fills are missing (e.g. REST orders or closed web session), the account store detects unexplained position changes and falls back to open positions' `rPnL net` (labelled "open positions only") or `n/a`.

## 1.2.4 (2026-12-16)

- **Runs lifecycle documentation and notices**: documented default run length, what resets vs carries over at each new run (balances reset to opening funds plus deposits; positions, orders, triggers and fills clear; candles and API keys persist), why no series expires inside a run (series whose `08:00 UTC` expiry falls in the run window are not listed), and per-run instrument id renumbering ([Runs and sessions](/concepts/runs-and-sessions/)). The web's "New run started" notice and login page reflect the balance reset.
- **Web sealing summary**: the rPnL tile color now matches the rounded value (losses under half a cent no longer render `0.00` in red).

## 1.2.3 (2026-12-16)

- **Named 400 errors on REST order routes**: every `400` on REST order and trigger routes now includes optional `param` and `detail` fields while keeping `outcome` and `reason` unchanged, returning the order answer shape on write routes (`reports: []` for malformed JSON or schema errors). Enum values (`side`, `ordType`, `tif`, `source`, `op`) are accepted in any case, and non-numeric order or client path ids return JSON `400` ([REST overview](/rest/overview/#errors)).
- **Web terminal**: Positions panel columns fit at 1054 px with horizontal scroll for wider tables, ticket state restores after a position Close, "Realized this run" falls back to open positions' `rPnL net` when fills are absent, and the TP/SL form names invalid fields (such as off-tick prices).

## 1.2.2 (2026-12-16)

- **Web Positions panel and rPnL net**: the web terminal's Positions panel reads average entry (`entryPrice`), uPnL and realized PnL directly from the WebSocket `collateral.positions` view (with fills derivation as fallback) and labels the realized PnL column **rPnL net** (`realised` minus `fees`, before funding; see [Positions and option Greeks](/concepts/positions-and-greeks/)).
- **Web position Close button**: prepares a Market `reduceOnly` order on the opposite side for the full position size from any ticket mode (including the Stop tab).

## 1.2.1 (2026-12-16)

- **Portfolio Greeks totals**: [`GET /api/v1/positions?includeGreeks=true`](/rest/account/list-positions/) now includes the linear `delta` (`lots * lot * contractSize`) of spot, future and perpetual positions in per-underlying `greeks` totals (with `gamma`, `vega`, `theta` = `0`); pass `kind=option` for options alone.
- **Named bad parameters and `positionId` validation**: `400 Unsupported` on `/positions`, `/positions/{positionId}` and `/fills` now includes optional `param` and `detail` fields; `kind` is accepted in any case; an invalid `positionId` format on [`GET /api/v1/positions/{positionId}`](/rest/account/get-position/) returns `400 Unsupported` (`param: "positionId"`) instead of `404`. Unknown query parameters are ignored.
- **Per-position margins**: under M2 margin rules, every REST position row carries `im` and `mm` (`"0"` for spot and long options).
- **Reduce-only trigger auto-cancel**: a `reduceOnly` trigger is cancelled (`ReduceOnly`) across every protocol as soon as a trade closes its position or flips it to the trigger's own side.
- **Two `seq` clocks and units**: documented the distinction between top-level `seq` and `collateral.seq` on [`GET /api/v1/account`](/rest/account/get-account/), plus a full units reference table in [Positions and option Greeks](/concepts/positions-and-greeks/) and updated web session/cookie descriptions in [Accounts and API keys](/concepts/accounts-and-keys/).

## 1.2.0 (2026-12-16)

- **REST account view and positions** (issue #38, ADR 0024): added [`GET /api/v1/account`](/rest/account/get-account/), [`GET /api/v1/positions`](/rest/account/list-positions/) (with `instrument`, `underlying`, `kind`, `positionId`/`ids` up to 200, keyset paging `limit`/`cursor`/`next`, and `includeGreeks=true`) and [`GET /api/v1/positions/{positionId}`](/rest/account/get-position/) (`404 UnknownPosition`, S1 code 34).
- **Position economics and option Greeks**: added `positionId`, `basis`, `entryPrice`, `mark`, `upnl`, `realised`, `fees`, `funding`, `im` and `mm` on REST positions (and `collateral.positions` on WebSocket account view), plus on-demand undiscounted Black 76 option Greeks (`forward`, `iv`, `unit`, `position`, and per-underlying `greeks` totals) on REST ([Positions and option Greeks](/concepts/positions-and-greeks/)).
- **ADL closes over REST**: [`GET /api/v1/fills`](/rest/orders/list-fills/) accepts `adl=true` to include `adlClose` reports alongside fills.

## 1.1.6 (2026-12-16)

- Documented one-way netted positions (one signed net position per account and instrument; hedge mode tracked in issue #35) and REST order entry walkthroughs.

## 1.1.5 (2026-12-16)

- Temporary accounts can mint a reusable sign-in token (**Account > Profile & Funds > Sign in again later**; `trade` scope, labelled `sign-in`) to reconnect via the login page's **Account token** field. Logging out still deletes a temporary account and its keys; close the tab instead to keep it active.

## 1.1.4 (2026-12-16)

- Web terminal stability fixes for order session reopen after an operator close and Depth tab persistence across reloads.

## 1.1.2 (2026-12-15)

- REST order entry uses a dedicated session slot per account on every path, separate from web, WebSocket, FIX and SBE session limits.
- Scoped API key enforcement returns `403 MissingScope` when an `account`-only key calls `/api/v1` (which requires the `trade` scope).
- Strict JSON request body validation on `/auth/*` endpoints with JSON error responses, and `capped` flag on `POST /auth/api-keys` when a requested expiry is capped.
- Trigger rejection answers over REST normalize `reason` to PascalCase while preserving the WebSocket report format.

## 1.1.0 (2026-12-15)

- **REST order entry**: `POST /api/v1/orders`, `GET /api/v1/orders`, `DELETE /api/v1/orders` (mass cancel), `GET`/`PUT`/`DELETE /api/v1/orders/{orderId}`, `GET`/`PUT`/`DELETE /api/v1/client-orders/{clOrdId}`, `POST /api/v1/triggers`, `DELETE /api/v1/triggers/{clOrdId}`, `GET /api/v1/fills`, and `GET`/`DELETE /api/v1/session` ([Place order](/rest/orders/place-order/)).
- **Order flags and mass cancel on every gateway**: `postOnly`, `reduceOnly` on plain orders, and mass cancel across REST, WebSocket, FIX 4.4 and SBE.
- **FIX trigger OCO groups**: one-cancels-other grouping for conditional trigger orders over FIX 4.4.
- **Scoped API keys and revocation**: API keys carry explicit scopes, and revoking a key closes its active sessions.
- **Edge rate limits**: per-gateway rate limits across REST and streaming protocols.
- **Predicted funding**: added `predicted` (`PredictedFunding`) to `GET /api/v1/funding/{id}` and `predictedFunding` to WebSocket `mark`.

## 1.0.1 (2026-12-14)

Fixes from the first days of the public venue. No protocol change: every message and field of 1.0.0 is unchanged.

- Accounts are kept across runs: an account the venue has admitted is declared again at the start of each new run, with its opening balances plus the deposits accepted since, so a client that reconnects with its token opens an order session at once ([Accounts in a new run](/concepts/runs-and-sessions/#accounts-in-a-new-run)).
- An order session opened right after the `welcome` is no longer refused with `SessionLimit`: the account view and the order session have separate waits.
- Accounts opened during a run get their collateral view.
- The subscribe snapshot of an instrument carries its last mark and funding rate at the snapshot's `instSeq`.
- The API key list (`GET /auth/api-keys`) returns the last 4 characters of each token in `suffix`.

## 1.0.0 (2026-12-14)

Baseline release of the public venue and its APIs.

### Venue

- One underlying, `XYZ`, quoted and settled in `USDC`: spot `XYZ-USDC`, five dated futures, the perpetual `XYZ-PERP` and European option chains (8 expiries, 40 strikes each), 647 order books in total.
- Deterministic runs: every input is recorded, each run is closed and then verified by replay in the background, and the verification result is published in the run status.
- Fees per instrument class (linear and options), perpetual funding every 8 hours, cash settlement at the index TWAP of a 30 minute window.

### Accounts and authentication

- Self service accounts: temporary accounts (deleted on logout or after 24 hours of inactivity) and Google accounts.
- Unified Ed25519 API keys, created in the web application, valid on REST, WebSocket, FIX 4.4 and SBE.
- Account profiles Retail (one order session) and Market Maker (two concurrent order sessions).
- Deposits of USDC and XYZ into the live run from the web application.

### Protocols

- REST API `v1` (read only) at `https://xynthex.quantstratum.com/api/v1`.
- WebSocket protocol `1` at `wss://xynthex.quantstratum.com/ws`: market data, order entry, trigger orders and the account view.
- FIX 4.4 over TLS on port 9878.
- SBE schema 22617 version 3: order entry over FIXP on port 9879, market data on port 9880.
- One set of reject reason names and numbers shared by every protocol. See [Errors](/concepts/errors/).
- Rate limiting is implemented but disabled. See [Rate limits](/concepts/rate-limits/).
