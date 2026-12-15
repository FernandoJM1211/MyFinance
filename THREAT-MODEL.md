# Threat model: MyFinance
<!-- threat-model-format: 1 -->

## System
MyFinance is a personal finance web app for exactly one owner (single-user, single-tenant). Nuxt 4 in SPA mode:
the browser bundle (`app/`) talks only to the Nitro API (`server/api/**`), which runs as Vercel serverless
functions exposed to the public internet. Data lives in one Google Sheets spreadsheet reached with a service
account; password-reset email goes out through Gmail SMTP (nodemailer + App Password). There is no public
registration: the one account is created once through `/api/setup` with a setup token.
`docs/`, `public/`, and `server/utils/data/lokal-driver.ts` (development only, refuses to start on Vercel) do not
carry production logic.

## Principals
- P1 Anonymous internet user: anyone who can reach the URL. Controls: every request path, header, query, body, and
  Origin. Trusted for: nothing except `/api/auth/status`, login, logout, forgot/reset password, and `/api/setup`.
- P2 Cross-site attacker page: a website the owner visits while logged in. Controls: requests the browser sends
  with the owner's cookie (simple forms, navigations). Trusted for: nothing.
- P3 Holder of a stolen/left-open logged-in device whose PIN lock has engaged: has the session cookie but not the
  PIN. Controls: requests with a valid session in state `terkunci`. Trusted for: only `/api/auth/pin` (5 tries).
- P4 Owner: knows email, password, and PIN. Trusted for: all data of the app.
- P5 Operator (same person as P4, acting in Vercel/Google): sets environment variables and can edit the sheet.
  Trusted for: everything; the sheet and env are the trusted configuration.

## Assets
- A1 The owner's financial records (sheet `transaksi`) and settings (sheet `pengaturan`): read or tampering.
- A2 Credentials and security state in sheet `keamanan`: scrypt `password_hash`, `pin_hash`, `session_version`,
  failure counters, reset-token hash. Leakage enables offline cracking or takeover.
- A3 The session cookie (sealed with `NUXT_APP_SECRET`) and the unlock window inside it.
- A4 Server secrets: Google service-account private key (write access to the spreadsheet), Gmail App Password,
  `NUXT_APP_SECRET`, `NUXT_SETUP_TOKEN`.

## Wanted
- W1 Any request that reads or changes A1 without a session that is valid AND PIN-unlocked. Where: S2, S3.
- W2 Account takeover: bypassing password, PIN, setup-token, or reset-token checks; replaying a used/expired reset
  token; a session that survives logout, password change, or 5 wrong PINs. Where: S1, S2.
- W3 Disclosure of A2 or A4 to the browser, logs, or error responses. Where: S1, S2, S3.
- W4 Cross-site request forgery of a state-changing API call. Where: S2, S3.
- W5 Brute-force limits (login lockout, PIN limit, reset rate limit) that can be bypassed or reset by P1/P3. Where: S1.
- W6 Spreadsheet formula/CSV injection or row confusion: a stored value executed as a formula, or an edit/delete
  that hits a row other than the one with the given `id`. Where: S3, S4.
- W7 Stored script injection in the SPA from values read back from the sheet. Where: S5. (assumed)

## Not wanted
- N1 Login lockout being triggerable by anyone (5 wrong passwords lock the single account for 15 minutes).
  Reason: accepted risk for v1, the counter is global by design. Source: docs/08-keputusan-skenario.md K-19.
- N2 Up to ~20 seconds of stale data between serverless instances because of the in-memory cache.
  Reason: accepted. Source: docs/08 K-22.
- N3 Anything that requires P5 (editing env vars or the spreadsheet by hand). Reason: trusted operator.

## Validation
- V1 A finding names the HTTP request (method, path, headers, body), the principal from Principals that can send
  it, and the path through `server/middleware/01.origin.ts`, `server/middleware/02.auth.ts`, and the handler.
- V2 An auth finding states the session state it starts from (`anonim`, `atur-pin`, `terkunci`, `terbuka`) and
  the state or data it ends with.
- V3 Static checks: `npm run typecheck`, `npm run lint`. There is no automated security test suite; the manual API
  scenarios are listed in docs/07-status-pengembangan.md.

## Surfaces
### S1 Public authentication endpoints
- paths: `server/api/auth/**`, `server/api/setup.post.ts`, `server/utils/auth.ts`, `server/utils/pin.ts`, `server/utils/email.ts`
- reached by: P1, P2, P3
- input: JSON bodies (email, password, PIN, setup token, reset token), cookies, Origin/Host headers.
- invariants:
  - I1 Session validity requires `sv` equal to `session_version` and `loginAt` within 7 days. Enforced: `server/utils/auth.ts` `bacaStatusAuth`.
  - I2 Secrets and tokens are compared in constant time and reset tokens are stored only as SHA-256. Enforced: `server/utils/auth.ts` `samaAman`, `hashToken`.
  - I3 5 failed logins lock login with doubling duration up to 24 h. Enforced: `server/api/auth/login.post.ts`, `server/utils/auth.ts` `durasiKunciLogin`.
  - I4 5 wrong PINs bump `session_version` (all sessions end). Enforced: `server/utils/pin.ts` `verifikasiPin`.
  - I5 A reset token is single-use, expires after 30 minutes, at most 3 requests per hour. Enforced: `server/api/auth/lupa-password.post.ts`, `server/api/auth/reset-password.post.ts`.
  - I6 `/api/setup` refuses once an account exists or when the token is missing/wrong. Enforced: `server/api/setup.post.ts`.
- sinks: `replaceUserSession`, writes to sheet `keamanan`, outgoing email.

### S2 API gatekeeping middleware
- paths: `server/middleware/*.ts`
- reached by: P1, P2, P3, P4
- input: every `/api/**` request.
- invariants:
  - I7 Every `/api/*` route not in `PUBLIK` requires state `terbuka`, else 401/423. Enforced: `server/middleware/02.auth.ts` `PUBLIK`.
  - I8 POST/PUT/PATCH/DELETE under `/api/` need an Origin whose host matches the request host or `appUrl`. Enforced: `server/middleware/01.origin.ts`.
- sinks: `event.context.auth`, header `x-terbuka-sampai`.

### S3 Data API
- paths: `server/api/transaksi/**`, `server/api/pengaturan/**`, `server/api/ringkasan.get.ts`, `server/api/dashboard.get.ts`, `server/utils/validasi.ts`, `shared/utils/skema.ts`, `server/utils/analitik.ts`
- reached by: P4 (after S2)
- input: JSON bodies, query strings, route param `id`.
- invariants:
  - I9 Bodies are parsed with `z.strictObject` schemas; unknown fields are rejected. Enforced: `server/utils/validasi.ts` `bacaBodyValid`, `shared/utils/skema.ts`.
  - I10 Text fields cannot start with `= + - @`. Enforced: `shared/utils/skema.ts` `POLA_AWALAN_FORMULA`.
  - I11 Money is an integer within ±1e12. Enforced: `shared/utils/skema.ts` `skemaNominal`.
  - I12 Route `id` matches `^[A-Za-z0-9-]{6,64}$`. Enforced: `server/utils/validasi.ts` `paramId`.
  - I13 Changing PIN/password re-verifies the old secret; password change bumps `session_version`. Enforced: `server/api/pengaturan/pin.put.ts`, `server/api/pengaturan/password.put.ts`.
- sinks: repository writes in `server/utils/sheets.ts`.

### S4 Data repository and drivers
- paths: `server/utils/sheets.ts`, `server/utils/data/**`
- reached by: P4 (indirectly), P5 (sheet contents)
- input: validated records from S3; raw cell values read back from Google Sheets.
- invariants:
  - I14 All writes use `valueInputOption=RAW`. Enforced: `server/utils/data/sheets-driver.ts`.
  - I15 Columns are read by header name and rows are located by `id`, never by position from the client. Enforced: `server/utils/sheets.ts` `cariTransaksi`, `ubahTransaksi`, `hapusTransaksi`.
  - I16 The local JSON driver refuses to run on Vercel. Enforced: `server/utils/data/lokal-driver.ts` `buatDriverLokal`.
- sinks: Google Sheets REST API with the service-account key.

### S5 Browser SPA
- paths: `app/**`
- reached by: P2 (via rendered data), P4
- input: API responses (values that originated in the sheet), URL query (`token` on `/reset-password`).
- invariants:
  - I17 No `v-html`; all values render as text. Enforced: `eslint.config.mjs` rule `vue/no-v-html`.
  - I18 CSP with nonce + `strict-dynamic`, `frame-ancestors 'none'`, `connect-src 'self'`. Enforced: `nuxt.config.ts` `security.headers`.
- sinks: DOM rendering, navigation.

## Global invariants
- G1 Secrets are read only on the server through private `runtimeConfig`; nothing in `runtimeConfig.public`. Enforced: `nuxt.config.ts` `runtimeConfig`.
- G2 No API response contains `password_hash`, `pin_hash`, reset-token data, or the `keamanan` sheet. Enforced: handlers under `server/api/**`.
- G3 Session cookie is HttpOnly, SameSite=Lax, Secure in production. Enforced: `nuxt.config.ts` `runtimeConfig.session.cookie`.
