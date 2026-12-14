---
title: "Precision"
description: "Ticks, lots, contract size and cash quanta, and how prices, quantities and amounts are encoded on REST, WebSocket, FIX and SBE."
sidebar:
  order: 4
---

Xynthex computes in integers. Every price is a whole number of **ticks**, every quantity a whole number of **lots**, and every cash amount a whole number of **cash quanta**. Clients should not use binary floating point for these values.

## Units

| Unit | Definition | Where it is published |
|---|---|---|
| Tick | Smallest price increment of an instrument, USDC per 1 XYZ | `tick` of the instrument definition (`"0.01"` for every 1.0.0 instrument) |
| Lot | Smallest quantity increment: contracts, or XYZ for spot | `lot` of the definition |
| Contract size (`M`) | XYZ per contract | `contractSize` of the definition |
| Cash quantum | Smallest USDC amount: 0.000001 USDC | `cashDecimals` = `6` in `welcome`, `sessionInfo`, `GET /api/v1/run`, FIX `CashDecimals (20017)`, SBE `cashDecimals` |
| XYZ quantum | Smallest XYZ balance amount: 0.001 XYZ (one spot lot) | `xyzQuantum` = `"0.001"` in the same places; FIX `XyzQuantum (20018)` |

## Conversions

~~~text
price (USDC per XYZ)   = ticks × tick
quantity (contracts)   = lots × lot
exposure (XYZ)         = lots × lot × M
k_cash (quanta)        = tick × lot × M / 0.000001
fill cash (quanta)     = price_ticks × qty_lots × k_cash
cash (USDC)            = quanta / 10^cashDecimals
~~~

| Kind | Tick | Lot | M | `k_cash` |
|---|---|---|---|---|
| Spot | 0.01 | 0.001 | 1 | 10 |
| Future | 0.01 | 1 | 0.01 | 100 |
| Perpetual | 0.01 | 1 | 1 | 10,000 |
| Option | 0.01 | 1 | 0.1 | 1,000 |

Example: buying 3 lots of `XYZ-PERP` at 1,234.56 USDC is `123456` ticks × `3` lots × `10000` = `3703680000` quanta = 3,703.68 USDC. The same price and quantity on a future is `37036800` quanta = 37.0368 USDC.

## Encoding by protocol

### WebSocket and REST (JSON)

| Value | JSON type | Unit | Example |
|---|---|---|---|
| Order and book price, trade price, trigger level | string of digits | ticks | `"123456"` |
| Order and book quantity, trade quantity | string of digits | lots | `"3"` |
| Order and trade ids, `clOrdId`, `reqId`, sequence numbers | string of digits | none | `"41873"` |
| Cash amounts: `cumCash`, `fee`, `cash`, `equity`, `collateral`, `im`, `mm` | signed string of digits | cash quanta | `"-3703680000"` |
| XYZ balance (`xyz` of `collateral`) | signed string of digits | XYZ quanta (0.001 XYZ) | `"100000"` |
| Position (`lots`) | signed string of digits | lots; negative is short | `"-2"` |
| Mark, index, forward, fixing, settlement price, funding rate, strike, instrument terms | decimal string | USDC, or a plain number | `"1234.5678"` |
| Timestamps | string of digits | ns since the Unix epoch | `"1799056800000000000"` |
| `instrument`, `session`, `account` | number | none | `6` |

Large integers are strings because they can exceed the 53 bit integer range of JSON numbers in many parsers. Parse them with arbitrary precision integers (Python `int`, JavaScript `BigInt`). A price is up to 128 bits; quantities, ids and `clOrdId` are up to 64 bits.

Decimal strings match `-?[0-9]+(\.[0-9]+)?`: no exponent, no leading `+`. Read them with a decimal type, never a float, when you compute with them.

Signs: `cumCash` and `fill.fee` are from the account's point of view. A buy's `cumCash` is negative (cash paid), a sell's positive. A positive `fee` is paid; a negative `fee` is a rebate.

### FIX 4.4

| Field | Encoding |
|---|---|
| `Price (44)`, `StopPx (99)` | Decimal USDC price; must be an exact multiple of the instrument's tick, else `InvalidPrice` |
| `OrderQty (38)` | Integer lots |
| Execution report prices and quantities | Decimal USDC prices; integer lots |

The gateway converts FIX prices to ticks exactly, without floating point. `1234.56` and `1234.560` are the same price; `1234.565` is refused.

### SBE

| Composite or type | Layout | Used for |
|---|---|---|
| `Ticks128` | `lo: uint64`, `hi: uint64`; value = `hi × 2^64 + lo` | Prices and trigger levels in ticks |
| `uint64` | | Quantities in lots, ids, `clOrdId` |
| `Quanta128` | `lo: uint64`, `hi: int64`; signed 128 bit two's complement | Cash amounts in quanta |
| `Dec128` | `lo: uint64`, `hi: int64`, `scale: uint8`; value = mantissa × 10^-scale | Published decimals: marks, index, rates, `xyzQuantum` |

All SBE integers are little endian. See the [SBE overview](/sbe/overview/).

## Rounding rules

| Quantity | Rule |
|---|---|
| Fees | Truncated toward zero per fill, in quanta |
| Funding payments | Rounded half to even, in quanta, per position |
| Margin requirements | Rounded up to the quantum, per position |
| Published marks and index | Rounded to the published decimals |
| Settlement price | Exact mean of the index fixings of the settlement window, rounded half to even to the index decimals |

See [Fees and funding](/concepts/fees-and-funding/) and [Margin and liquidation](/concepts/margin-and-liquidation/).
