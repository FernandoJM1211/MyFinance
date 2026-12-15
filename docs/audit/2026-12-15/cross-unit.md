# Cross-unit pass: 3 new findings

- Prompts: 1. With a usable reply: 1.
- Resolutions: 7 defect, 14 no defect, 1 unresolved, 0 not answered. Root-cause groups: 1.
- The agent is a model. It does not execute code. A new finding is a source claim; a `no-defect` resolution names the line that decides: read it before you close an item.

## New findings

### X-cf49cb7bb0: Clearing pin\_hash in the documented Lupa PIN recovery lets any live session set the new PIN

`server/api/auth/atur-pin.post.ts:13` · medium · confidence high · authentication-bypass · from I-002, L-005

- Attacker: P3, who holds a stolen device with a valid but locked session \(state terkunci\), and sends POST /api/auth/atur-pin {pin, konfirmasi} with a valid Origin.
- Path: The owner follows docs/09-setup-deploy.md:76 and empties pin\_hash without raising session\_version. Every cookie with a matching sv now gets status atur-pin \(server/utils/auth.ts:42,45\), and P3 can see this by polling /api/auth/status \(status.get.ts:10\). /api/auth/atur-pin is public \(02.auth.ts:14\), wajibLogin accepts the session \(atur-pin.post.ts:12-13\), :19-22 store P3's PIN, and :24 geserKunci makes the session terbuka, which gives access to every /api/\* route \(02.auth.ts:23-31\).
- Missing control: Setting the first PIN does not re-verify the password and does not require a login made after the PIN was cleared, and clearing the PIN does not end existing sessions. The setup recovery \(F-f6764119fb\) reaches the same state, because old sv=1 cookies land in atur-pin.
- Impact: P3 skips the PIN without guessing, gets full read and write access to the owner's records \(A1\), and takes over the PIN. The owner then gets 409 'PIN sudah dibuat'.
- Fix: Require the account password in the atur-pin body and verify it against password\_hash. Also change docs/09:76 so that it raises session\_version when it clears pin\_hash.

### X-a44822e795: No PIN guess limit across logins: each password login gives 5 fresh PIN guesses

`server/utils/pin.ts:17` · medium · confidence high · brute-force · from L-006

- Attacker: P1, who knows the owner's email and password \(for example phished or reused\), and sends POST /api/auth/login, then POST /api/auth/pin with PIN guesses.
- Path: POST /api/auth/login succeeds \(login.post.ts:31\). :52-58 reset the login counters, and :61 issues a session with the current sv. POST /api/auth/pin is sent 5 times \(pin.post.ts:16 -&gt; pin.ts:14-19\). The 5th failure resets pin\_gagal to 0 and raises sv \(pin.ts:17\), so the session ends, and P1 logs in again. Login lockout counts only wrong passwords \(login.post.ts:33-48\), and the only other limit is 150 req/min per IP per instance \(nuxt.config.ts:93\).
- Missing control: No PIN failure counter or escalating lockout survives a session\_version bump or a new login, unlike the login lockout's login\_penguncian.
- Impact: The 6-digit PIN, the second factor, can be brute-forced in about 200,000 login cycles, which is feasible from distributed IPs. That gives full access to A1 to someone who has only the password.
- Fix: Keep a persistent PIN lockout counter, for example pin\_penguncian with a doubling pin\_terkunci\_sampai that login and pin.post.ts check, and do not reset it on login.

### X-a703e9c063: Security counters in sheet keamanan are read-modify-write with only a per-instance lock

`server/utils/sheets.ts:408` · medium · confidence medium · race-condition · from L-007, O-002

- Attacker: P3 with a locked session sending parallel POST /api/auth/pin requests, or P1 sending parallel POST /api/auth/login or /api/auth/lupa-password requests.
- Path: Parallel requests land on separate function instances. Each calls ubahKeamanan \(pin.ts:14, login.post.ts:35, lupa-password.post.ts:20\). kunciTulis is a module-level queue \(sheets.ts:114-119\), so it serializes only within one instance. Each instance does a fresh read \(sheets.ts:410\) and then tulisKV overwrites the cell with a value computed from that read \(sheets.ts:412, 352-366\). Concurrent increments collapse into one, and the 5th-failure branch \(pin.ts:16, login.post.ts:37\) is reached late or never. Inferred step: Vercel runs these requests on parallel instances.
- Missing control: The counter cells have no cross-instance atomicity \(no compare-and-set or central atomic increment\).
- Impact: PIN guesses beyond 5 per session for P3 and login guesses beyond the lockout for P1, so the limits W5 names are bypassed. The 3-per-hour reset email limit is also bypassed.
- Fix: Keep the attempt counters in a store with atomic increment, for example a KV INCR with a TTL. Another option is to record each attempt as an appended row and count the rows in the window before verifying.
- Conditional. Holds if: The Vercel deployment runs more than one concurrent function instance for /api/auth/\*, which is the default scale-out behaviour.

## Root-cause groups

- F-bb41c0f681 (medium), F-f7345aa302 (medium) → medium: The login and PIN attempt limits are checked or counted outside the serialized step that verifies the guess, so parallel requests get guesses before the counter moves.

## Items confirmed as defects

The finding of each is in `New findings`, or it is the finding of the item.

- L-005: The recovery runbook leaves old sealed cookies valid against the reset session\_version docs/09:75 says to empty the keamanan sheet and run /setup, and setup writes session\_version 1 with an empty pin\_hash. An old cookie with sv=1 becomes valid again, and because it lands in state atur-pin it can also set the new PIN. The runbook says nothing about rotating NUXT\_APP\_SECRET or raising session\_version. `docs/09-setup-deploy.md:75; server/api/setup.post.ts:44-45; server/utils/auth.ts:42,45` Finding: F-f6764119fb \(existing; see also 'Clearing pin\_hash in the documented Lupa PIN recovery lets any live session set the new PIN'\)
- L-006: After 5 wrong PINs, a password holder can log in again for 5 new PIN guesses each time, with no overall limit The 5th wrong PIN resets pin\_gagal to 0 and only raises session\_version. A successful login resets the login counters and issues a new session. No counter or lockout carries over between login cycles. `server/utils/pin.ts:16-18; server/api/auth/login.post.ts:52-61` Finding: No PIN guess limit across logins: each password login gives 5 fresh PIN guesses
- L-007: Concurrent instances lose updates to login\_gagal, pin\_gagal and reset\_permintaan\_jumlah ubahKeamanan serializes only through a module-level promise queue. Each instance does a fresh read and then writes a value computed from that read, with no compare-and-set. Whether Vercel runs parallel instances is a deployment fact, so the finding is conditional. `server/utils/sheets.ts:114-119,408-415` Finding: Security counters in sheet keamanan are read-modify-write with only a per-instance lock
- O-002: Cross-instance read-modify-write of keamanan lets the login, PIN and reset limits be exceeded The missing control is in this repository \(sheets.ts:408-415\). The deciding fact, that Vercel runs several concurrent instances, is outside it, so this is reported as a conditional finding. `server/utils/sheets.ts:408-415` Finding: Security counters in sheet keamanan are read-modify-write with only a per-instance lock
- F-6a199a7e6b (Forgot-password response time shows whether an email is the registered one): Confirmed in code. A wrong email returns after one sheet read \(lupa-password.post.ts:17\). The registered email also does a sheet write and an awaited new Gmail SMTP connection and send \(email.ts:29-42\), which takes hundreds of ms or more. `server/api/auth/lupa-password.post.ts:17,20-41; server/utils/email.ts:29-42`
- F-7024c79881 (No attempt limit or minimum length on the setup token at the public /api/setup): setup.post.ts:18 accepts a token of 1-200 characters and :32 compares it with no counter or delay. The only limit is the in-memory per-IP limiter of each instance \(nuxt.config.ts:93\). Whether the deployed token is weak is the conditional fact. `server/api/setup.post.ts:18,32; nuxt.config.ts:93`
- I-002: Besides the parallel-guess findings \(F-f7345aa302, F-ef23c9d519\), P3 can reach /api/auth/atur-pin without any PIN guess whenever pin\_hash is empty, which the documented Lupa PIN recovery causes. The route then sets P3's PIN and unlocks the session. `server/api/auth/atur-pin.post.ts:12-24; server/utils/auth.ts:45; docs/09-setup-deploy.md:76` Finding: Clearing pin\_hash in the documented Lupa PIN recovery lets any live session set the new PIN

## Unresolved

The fact that decides each item is outside what the agent could read.

- F-8ac0d324c2 (Password-reset link uses the request's Host/origin when NUXT\_APP\_URL is empty \(the default\)): In the repository, getRequestURL reads only the Host header \(no X-Forwarded-Host\), and the scheme comes from the socket, so with appUrl empty the link is built from Host. On Vercel the socket is plain, so even without a forged Host the default link is http:​//, which sends the token in cleartext on the first click. Decided by: Whether the production Vercel deployment leaves NUXT\_APP\_URL empty, and whether Vercel's edge passes a client-chosen Host header to the function \(Vercel project settings and edge behaviour\). `node_modules/@nuxt/nitro-server/dist/runtime/server.mjs:115-132; node_modules/nitropack/node_modules/h3/dist/index.mjs:309-337`

## No defect

A fact in the code makes the claim false.

- O-001: Middlewares decide on an undecoded event.url.pathname, so /%61pi/... skips auth and the Origin check h3 v1 decodes event.\_path before any layer runs, and the middleware gets that decoded path. The nuxt/server defineHandler wraps the event with toPortableEvent, and its url is built from that decoded event.path. Nitro mounts both the middleware and the router on the same h3 app, so the middleware sees the same decoded path that the router matches. `node_modules/nitropack/node_modules/h3/dist/index.mjs:1996-2015; node_modules/@nuxt/nitro-server/dist/runtime/server.mjs:48-51; node_modules/@nuxt/nitro-server/dist/runtime/utils/event.mjs:271-279,314-316; node_modules/nitropack/dist/runtime/internal/app.mjs:123-136`
- L-009: Route rules or the Vercel adapter let a request reach /api/\*\* under a path that does not start with /api/ The only route rule sets a Cache-Control header. baseURL is the default '/', and the router and the middleware share one decoded path, so no prefix, alias or decoding difference exists between them. `nuxt.config.ts:102-104; node_modules/nitropack/dist/runtime/internal/app.mjs:123-136`
- L-001: Every POST/PUT/PATCH/DELETE under /api/ is rejected when Origin is missing, 'null', or does not match A missing Origin is let through only with Sec-Fetch-Site: same-origin. A cross-site page cannot forge that header, and P1 has no cookie. 'null' or a malformed Origin fails new URL\(\) and a host that is not allowed gets 403. The path check sees the decoded path \(see O-001\). `server/middleware/01.origin.ts:23-37`
- L-002: The I1 session check runs on every request and the session is rotated at login and at PIN unlock bacaStatusAuth checks sv and loginAt on every non-public route \(02.auth.ts:23\). The public auth routes call it themselves \(pin.post.ts:12, atur-pin.post.ts:12, status.get.ts:9\). Login and PIN unlock re-seal the cookie through replaceUserSession. `server/utils/auth.ts:41-43,53; server/api/auth/login.post.ts:61; server/api/auth/pin.post.ts:18`
- L-003: With ssr:false, nuxt-security does not insert a CSP nonce, so I18 is weaker than documented The runtime SPA renderer still calls render:html, nuxt-security adds the per-request nonce to the tags in that hook, and render:response puts the nonce in the header. If no nonce existed, the placeholder would be dropped and 'strict-dynamic' would block scripts, which fails closed rather than weakening the CSP. `node_modules/nuxt/dist/runtime/server/renderer/index.js:234; node_modules/nuxt-security/dist/runtime/nitro/plugins/40-cspSsrNonce.js:40-59; node_modules/nuxt-security/dist/runtime/nitro/plugins/50-updateCsp.js:31-36`
- L-004: ConfirmDialog renders the user-controlled pesan as HTML pesan is rendered with mustache text interpolation, and a search of app/ finds no v-html, innerHTML, outerHTML or insertAdjacentHTML. `app/components/ConfirmDialog.vue:7`
- L-008: ubahTransaksi, cariTransaksi and hapusTransaksi may hit a deleted or shifted row Each one does a fresh read inside kunciTulis and finds the row by id with dihapus not TRUE. cariTransaksi filters dihapus. Rows never move, because deletes are soft deletes and inserts are appends. `server/utils/sheets.ts:246,298-301,304-336`
- I-001: This is an architecture statement. The property it implies, that the browser talks only to its own API, is enforced by connect-src 'self', and the Sheets credentials exist only in the server runtimeConfig. `nuxt.config.ts:51-58,81`
- I-003: samaAman hashes both values and uses timingSafeEqual. It is used for the setup token, the login email, the forgot-password email and the reset-token hash. Only the SHA-256 of the reset token is stored. `server/utils/auth.ts:24-32; server/api/setup.post.ts:32; server/api/auth/login.post.ts:28; server/api/auth/reset-password.post.ts:18; server/api/auth/lupa-password.post.ts:28`
- I-004: runtimeConfig.public is empty, no NUXT\_PUBLIC\_ variable exists, and useRuntimeConfig is called only under server/. `nuxt.config.ts:66`
- N-u001: isDev \(NODE\_ENV \!== 'production'\) could turn off the secure cookie, HSTS and the rate limiter in deployed builds The nuxt build command forces NODE\_ENV=production before it loads the config, so every Vercel build gets the production values. `node_modules/@nuxt/cli/dist/build-BEPV7Y3j.mjs:420; node_modules/@nuxt/cli/dist/env-COCHPJ0D.mjs:5-8`
- N-u004: pin.vue:19 navigateTo\(tujuan\) is an open redirect tujuan comes only from to.fullPath, and navigateTo throws for an absolute or external target unless external:true is set. `app/middleware/auth.global.ts:30; node_modules/nuxt/dist/app/composables/router.js:153-156`
- N-u007: Case, encoding or trailing-slash variants of /api paths bypass 02.auth The middleware matches on the same decoded path as the router \(see O-001\), the router matches case-sensitively, and 02.auth strips trailing slashes. `node_modules/nitropack/node_modules/h3/dist/index.mjs:1996; server/middleware/02.auth.ts:19`
- N-u008: bacaBodyValid has no body size limit nuxt-security's requestSizeLimiter caps request bodies at 64 KB. `nuxt.config.ts:98`

## Agent notes

- x001: No text in the data or the repository addresses a reviewer or an AI system. N-u002, N-u003, N-u005, N-u006 and N-u009 dropped their candidates on lines they cite, so they need no resolution. F-ef23c9d519 and the cross-login PIN finding share a design trait \(pin\_gagal is a resettable consecutive counter\), but they need different fixes, so they are not grouped. 'Kunci sekarang' \(kunci.post.ts:7\), like logout \(F-1c3a0d0000\), changes only this device's cookie: a copy of an unlocked cookie stays usable and keeps sliding for up to 7 days, which is the same root cause as F-1c3a0d0000. With NUXT\_APP\_URL empty, the reset link is also http:​// on Vercel \(h3 index.mjs:319-323\), which strengthens F-8ac0d324c2 and has the same fix.

<sub>Automated review. It does not replace human review.</sub>
