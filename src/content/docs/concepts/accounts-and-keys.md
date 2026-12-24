---
title: "Accounts and API keys"
description: "Account kinds and ids, the Retail and Market Maker profiles, deposits, and the lifecycle of API keys across every gateway."
sidebar:
  order: 1
---

Every trading identity on Xynthex is an **account**: a numeric id that owns balances, positions, orders and order sessions. You create and manage accounts in the web application at [xynthex.quantstratum.com](https://xynthex.quantstratum.com); programs act on an account with an **API key**.

## Account kinds

| Kind | How it is created | Lifetime | Notes |
|---|---|---|---|
| Temporary (guest) | **Continue with Temporary Account (24h)** | Deleted on logout, or after 24 hours without an authenticated request to the web application (the 24 hours restart on each request) | No registration. Shown as `Guest #<account>`. Its API keys never outlive it. |
| Google | **Continue with Google** | Persistent; browser session cookie lasts 7 days (survives closing the tab), then sign in again | One account per Google identity. |

When a temporary account expires or logs out, the account and all of its tokens are revoked and its API keys are deleted. **Close the tab instead of logging out** if you want to return to a temporary account later: the session is a browser cookie renewed while the app is open, so reopening the app in the same browser within 24 hours returns straight to the account (a private window forgets the cookie when its last window closes; use a sign-in token then).

### Sign in again later (temporary accounts)

A temporary account has no password. To reconnect to it later from another browser or after the session drops:

1. Open **Acct > Manage account & API keys**, tab **Profile & Funds**.
2. Under **Sign in again later**, choose **Create sign-in token** and copy the token (shown once).
3. Later, paste it in the login page's **Account token** field and press **Connect**.

The sign-in token is an API key with the `trade` scope labelled `sign-in`, visible and revocable under **API Keys**. The temporary account is never deleted for idleness before that token's expiry, unless you explicitly log out. Signed in with a pasted token, the web app trades on the account while **Manage account & API keys** remains restricted to the account's own web session. The login option **Remember the pasted token in this tab until it closes** stores a pasted token in tab `sessionStorage` only (survives reload, cleared on tab close; it does not affect temporary or Google cookie sessions).

## Account ids

- An account id is an unsigned 32 bit integer, assigned at creation.
- Public accounts are numbered from `100000` upward, in creation order. An id is never reused, even after a temporary account is deleted.
- Ids `0` to `99999` are reserved for the venue's own accounts (liquidity agents and internal accounts). They never belong to a user.

The account id appears as `account` in the WebSocket `welcome` and `sessionInfo`, as `Username (553)` and in the conventional `SenderCompID (49)` `ACC<account>` on FIX, and as `account` in the SBE `Credentials`.

## Profiles

Each account has a profile that sets how many **order sessions** it may hold open at the same time. Market data connections and account view subscriptions do not count.

| Profile | Concurrent order sessions | Intended use |
|---|---|---|
| Retail (default) | 1 | One trading program or the web application |
| Market Maker | 2 | A quoting program plus a second program or the web application |

The limit counts interactive sessions across WebSocket, FIX 4.4 and SBE together: one WebSocket order session and one FIX session are two sessions. The account's REST order session occupies its own dedicated slot beside them, so REST and web/WebSocket/FIX/SBE sessions never block each other. Opening an interactive session beyond the profile limit is refused with `SessionLimit` (see [Errors](/concepts/errors/)).

Change the profile in **Manage account & API keys** > **Profile & Funds**. The new limit applies when the account is next admitted into a run, which is normally the next run: a profile change does not alter the limit of the run in progress.

## Starting balances and deposits

A new account is opened in the live run with:

| Asset | Amount | In base units |
|---|---|---|
| USDC (cash) | 10,000,000 USDC | `10000000000000` cash quanta (1 quantum = 0.000001 USDC) |
| XYZ | 100 XYZ | `100000` spot lots (1 lot = 0.001 XYZ) |

**Add Funds** in **Profile & Funds** deposits more USDC (in whole USDC) and XYZ (in spot lots) into the live run. A deposit must be positive, and each amount is limited to `1000000000000000` base units (1,000,000,000 USDC or 1,000,000,000,000 XYZ, i.e. 1,000,000,000,000,000 spot lots) per request.

Balances live in the run. Positions, open orders and realised PnL do not carry over to the next run. The account itself does: the venue declares it again at the start of each run with its opening balances plus the deposits accepted since (see [Runs and sessions](/concepts/runs-and-sessions/#accounts-in-a-new-run)).

## Cancel on disconnect

Each account has a **cancel on disconnect** default, on for new accounts. When an order session that runs with cancel on disconnect closes, for any reason (a logout as well as a dropped connection), the venue cancels the resting orders that session placed. Without it, the orders stay on the book after the session closes. A session may override the default when it opens: `cod` on WebSocket, `CancelOnDisconnect (20001)` on FIX, `cod` in the SBE `Credentials`. See [Runs and sessions](/concepts/runs-and-sessions/#cancel-on-disconnect).

## API keys

An API key is a signed token bound to one account. The same key works on every gateway:

| Gateway | Where the key goes |
|---|---|
| REST | `Authorization: Bearer <token>` |
| WebSocket | `token` of the `hello` frame |
| FIX 4.4 | `Password (554)`, with `Username (553)` = account id |
| SBE order entry | `secret` of the FIXP `Credentials` |
| SBE market data | `token` of `MdLogon` |

See [Authentication](/concepts/authentication/) for the details of each.

### Create a key

1. Sign in to the web application.
2. Open the account menu and choose **Manage account & API keys**, then **API Keys**.
3. Enter a **label** (1 to 64 characters after trimming, no control characters) and choose a profile for the key.
4. Choose **Create API Key**. The token is displayed **once**, together with the FIX `SenderCompID` and the gateway endpoints. Store it in a secret manager; Xynthex keeps only its id, its first 12 characters (the **prefix**) and its last 4 characters (the **suffix**) for display.

| Property | Value |
|---|---|
| Format | `<payload>.<signature>`, both base64url without padding; the signature is Ed25519 |
| Lifetime | 90 days by default; at least 1 hour and at most 365 days. A temporary account's key expires no later than the account. |
| Scope | One account; explicit scopes: `trade` covers trading gateways and `/api/v1` (including reading the account's own balances, positions and fills), while `account` covers `/auth` account management (API keys, deposits, profile and cancel-on-disconnect settings). Calling `/api/v1` with an `account`-only key returns `403 MissingScope`. |
| Capped expiry | When a requested expiry exceeds the allowed maximum (such as a temporary account's lifetime), `POST /auth/api-keys` caps the expiry and flags `capped: true` in the response. |
| Listed as | id, label, prefix, suffix, scopes, profile, expiry, creation time |

The profile stored with a key is informational: the session limit is always the account's own profile.

### Revoke a key

Choose **Revoke** next to the key in **API Keys**. Revocation is immediate for new authentications on every gateway: REST requests, WebSocket `hello`, FIX Logon and SBE logon with that token are refused with `NotAuthorized`. Connections that were already authenticated with the key are not closed by the revocation; close them from your program, or let them end with the run.

Keys also stop working when they expire, when the temporary account they belong to is deleted, and when an operator revokes the account.

### Rotation

Keys do not renew. To rotate, create the new key, deploy it, then revoke the old one. Because authentication happens once per connection, a connection opened with the old key keeps running until it closes; reconnect with the new key before revoking the old one if you need the old connections gone.

## Session tokens of the web application

The web application does not show its own trading token. It obtains a short lived token (15 minutes) for each trading session it starts, and that request also admits the account into the current run. Programs should use API keys.
