---
title: "Fees and funding"
description: "Maker and taker fee schedules, how fees are computed and reported, and the perpetual funding interval, rate formula and payment."
sidebar:
  order: 8
---

## Fee schedules

Fees are set per instrument class and published in `economics.fees` of the WebSocket `welcome` and of `GET /api/v1/run`:

~~~json
{"linear":{"makerBps":"-1","takerBps":"5","basis":"notional"},"option":{"makerBps":"3","takerBps":"3","basis":"underlyingCapped","cap":"0.125"}}
~~~

| Class | Instruments | Maker | Taker | Basis |
|---|---|---|---|---|
| `linear` | Spot, futures, perpetual | −1 bp (rebate) | 5 bps | Cash notional of the fill |
| `option` | Options | 3 bps | 3 bps | Underlying notional, capped at 12.5% of the premium |

These are the 1.0.0 values; read `economics.fees` for the run in force. There are no fee tiers and no settlement or exercise fee.

| Field | Type | Description |
|---|---|---|
| `makerBps` | decimal string | Maker rate, basis points; negative is a rebate |
| `takerBps` | decimal string | Taker rate, basis points |
| `basis` | string | `notional`, `underlyingCapped` or `premium` |
| `cap` | decimal string | Cap as a fraction of the premium, `underlyingCapped` only |

## Fee formulas

Per fill, per side, in cash quanta, **truncated toward zero**:

| Basis | Formula |
|---|---|
| `notional` | `fee = trunc(price_ticks × qty_lots × k_cash × bps / 10000)` |
| `underlyingCapped` | `fee = trunc(min(bps × I × contracts × M / 10000, cap × premium))`, computed in USDC and truncated to quanta, where `contracts = qty_lots × lot` and `premium = price × contracts × M` |
| `premium` | The `notional` formula on the premium cash |

`I` is the index at the fill. Option fees are never negative.

Example: a taker buys 3 lots of `XYZ-PERP` at 1,234.56 USDC. The cash notional is `123456 × 3 × 10000 = 3703680000` quanta; the fee is `trunc(3703680000 × 5 / 10000) = 1851840` quanta = 1.85184 USDC. The maker on the other side receives `trunc(3703680000 × −1 / 10000) = −370368` quanta, a rebate of 0.370368 USDC.

Each `fill` report carries the fee of its side in `fee` (signed quanta; negative is a rebate). The pre-trade check deducts the maximum fee the order could pay (see [Margin and liquidation](/concepts/margin-and-liquidation/#pre-trade-checks)).

## Funding

The perpetual `XYZ-PERP` exchanges funding between longs and shorts every 8 hours of simulated time, at 00:00, 08:00 and 16:00 UTC.

### Premium samples

Every 60 seconds of the funding interval, the venue samples the premium of the perpetual book over the index:

~~~text
P_k = [ max(0, IBP − I) − max(0, I − IAP) ] / I
~~~

`IBP` and `IAP` are the impact bid and ask prices: the volume weighted prices of a market sell and a market buy of the impact quantity (1 lot) in the perpetual book. A sample is valid only when both exist. The premium index `Pbar` is the mean of the valid samples of the interval, or 0 when there are none.

### Rate

~~~text
i        = (r − q) × H / 365 days          with r = 0.04, q = 0, H = 8 hours
rate_raw = Pbar + clamp(i − Pbar, −0.0005, +0.0005)
rate     = clamp(rate_raw, −0.0075, +0.0075)   rounded to 10 decimals
~~~

With no premium, the perpetual funds at the interest rate `i` (about 0.0000365 per interval).

### Payment

At each funding instant, every account with a perpetual position pays:

~~~text
payment = round_half_even(Qc × M × mark × rate)     in cash quanta
~~~

A positive payment is paid, a negative one received. When `rate > 0`, longs pay shorts. Funding is a snapshot: a position open at the funding instant pays or receives the whole interval, however long it was held. Payments are always booked, even when they make cash negative.

### Publication

| Where | Content |
|---|---|
| WebSocket `fundingRate` | `instrument`, `rate`, `premium`, `interest`, `mark` (decimal strings), at each funding instant and on subscribe snapshot |
| WebSocket `mark` | `predictedFunding` (`rate`, `premium`, `interest`, `nextFundingT`) on perpetual marks |
| `GET /api/v1/funding/{id}` | The last funding (`funding`: `t`, `rate`, `premium`, `interest`, `mark`; `null` before the first) and `predicted` (`rate`, `premium`, `interest`, `nextFundingT`) |

A run lasts 20 minutes of simulated time, so most runs contain no funding instant. Runs whose simulated span crosses 00:00, 08:00 or 16:00 UTC pay funding once.
