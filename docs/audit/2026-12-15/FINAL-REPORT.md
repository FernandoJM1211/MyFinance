# Security audit (INCOMPLETE) — 9 of 9 source units reviewed; 14 findings

- Status: INCOMPLETE — 9 of 9 source units reviewed.
- Dependency advisory lookup completed.
- Findings 14 (critical 0, high 0, medium 6, low 8; 1 with the second check unclear; 3 not checked). Primitives 0. Facts for the owners 4. Refuted and not security 1.
- Commit `7448fa7d6d772eebf36ed33bea96d224d4a83261`. Model `claude-opus-5-5`. Skill `095116d14429`.
- Steps: unit review (9 of 9 units); second check; cross-unit pass; dependency check; dependency reachability.
- Not run: cross-unit pass, round 2; lifecycle pass; entry-point pass; variant search; history lens; dependency parsers.
- Lenses: companion sections in 7 of 9 unit packets; stated invariants: 4 in round 1.
- Each finding is a source claim of a model; the second check is a model too. Read the code at the cited line before you act.
- For important code, run the audit again into another directory and merge: `final-report.cjs --out <this dir> --also <other dir>`.

## Gaps

- 3 findings have no second check (cross-unit pass 3): run the second check of each step, then this report again.

## Findings

### 1. Clearing pin\_hash in the documented Lupa PIN recovery lets any live session set the new PIN

medium · confidence high · not checked · `server/api/auth/atur-pin.post.ts:13` · cross-unit pass · X-cf49cb7bb0

- Attacker: P3, who holds a stolen device with a valid but locked session \(state terkunci\), and sends POST /api/auth/atur-pin {pin, konfirmasi} with a valid Origin.
- Path: The owner follows docs/09-setup-deploy.md:76 and empties pin\_hash without raising session\_version. Every cookie with a matching sv now gets status atur-pin \(server/utils/auth.ts:42,45\), and P3 can see this by polling /api/auth/status \(status.get.ts:10\). /api/auth/atur-pin is public \(02.auth.ts:14\), wajibLogin accepts the session \(atur-pin.post.ts:12-13\), :19-22 store P3's PIN, and :24 geserKunci makes the session terbuka, which gives access to every /api/\* route \(02.auth.ts:23-31\).
- Missing control: Setting the first PIN does not re-verify the password and does not require a login made after the PIN was cleared, and clearing the PIN does not end existing sessions. The setup recovery \(F-f6764119fb\) reaches the same state, because old sv=1 cookies land in atur-pin.
- Impact: P3 skips the PIN without guessing, gets full read and write access to the owner's records \(A1\), and takes over the PIN. The owner then gets 409 'PIN sudah dibuat'.
- Fix: Require the account password in the atur-pin body and verify it against password\_hash. Also change docs/09:76 so that it raises session\_version when it clears pin\_hash.

### 2. Login lockout is checked before the atomic counter update, so parallel requests get many more than 5 password guesses

medium · confidence high · second check: confirmed · `server/api/auth/login.post.ts:22` · unit review · F-bb41c0f681

- Attacker: P1, an anonymous internet user who sends many POST /api/auth/login requests at the same time with an Origin that matches the Host and the body {email, password}.
- Path: POST /api/auth/login passes 01.origin.ts \(attacker sets a matching Origin\) and is in PUBLIK in 02.auth.ts:13 -&gt; login.post.ts:20 reads keamanan -&gt; :22-23 lock check, done outside any lock -&gt; :31 verifyPassword runs for every request in the burst -&gt; :35 ubahKeamanan counts the failures one after another only afterwards; a correct guess at :52-58 resets the counters without checking the lock again.
- Missing control: The attempt is not reserved and the lock is not checked inside the atomic ubahKeamanan step before the password is verified. Each request that has already passed line 23 still gets its guess checked, even after the lock has been set.
- Impact: In each lock window an attacker gets as many password guesses as the requests they can send at once \(bounded by Vercel concurrency\), not 5. This breaks I3/W5. A correct guess in the burst also clears the lock and creates a session.
- Fix: Inside one ubahKeamanan call, before verifyPassword: check login\_terkunci\_sampai, increment login\_gagal, and refuse when it is over the limit. On success, reset the counter. To stop lost updates between instances, keep the counter in a store that has an atomic increment.
- Second check: confirmed. The lock is checked at :22-23 on a snapshot taken at :20, outside the lock. verifyPassword at :31 runs for every request in the burst. The failure is counted only afterwards in ubahKeamanan, and that is serialized only within one instance \(sheets.ts:113-119\). Nothing re-checks the lock inside the atomic step. (`server/api/auth/login.post.ts:20-35; server/utils/sheets.ts:115-119`) Gain: Every request that reads keamanan before the 5th failure is written gets its own password check. So each lock window allows about as many guesses as P1 can have in flight at once \(more when P1 uses several IPs or instances\), not 5. A correct guess resets the counters and creates a session.. Blast radius: other-users.

### 3. Setup resets session\_version to 1, so a revoked session cookie works again after the documented recovery

medium · confidence high · second check: confirmed · `server/api/setup.post.ts:45` · unit review · F-f6764119fb

- Attacker: P3, or someone holding a stolen session cookie that has sv=1 and a loginAt within 7 days. The owner revoked it earlier by bumping session\_version, through a password change, 5 wrong PINs, or a manual bump as docs/09:77 advises. The attacker sends that cookie.
- Path: Owner follows the recovery runbook in docs/09-setup-deploy.md:75 \(empties the keamanan sheet, sets the token, POST /api/setup\) -&gt; setup.post.ts:41-45 writes session\_version: 1 -&gt; the attacker sends POST /api/auth/atur-pin with the old cookie, an allowed Origin, and body {pin, konfirmasi}. 01.origin passes, 02.auth.ts:14 lets the path through because it is in PUBLIK, and wajibLogin -&gt; auth.ts:41-45 sees sv === session\_version \(1\) and an empty pin\_hash, so the state is 'atur-pin' -&gt; atur-pin.post.ts:19-24 stores the attacker's PIN and moves the session to 'terbuka'.
- Missing control: Setup always writes the fixed value session\_version: 1. It does not choose a value that no earlier sealed cookie can hold, such as Date.now\(\) or a random 31-bit integer.
- Impact: A cookie that was revoked earlier moves from anonim to terbuka. The attacker gets full read and write access to the owner's transactions \(A1\), which survive recovery. The attacker also sets the PIN, so the owner is locked out of the PIN step.
- Fix: In setup.post.ts, set session\_version to a value that cannot repeat, for example Date.now\(\) or randomInt\(2\*\*31\). Optionally also tell operators to rotate NUXT\_APP\_SECRET during recovery.
- Second check: confirmed. setup.post.ts:45 writes the fixed value 1. bacaStatusAuth checks only sv === session\_version and loginAt \(auth.ts:41-45\). atur-pin is public and needs only wajibLogin plus state atur-pin \(atur-pin.post.ts:12-24\). So a revoked principal regains access, but only under strong preconditions. (`server/api/setup.post.ts:41-45; server/utils/auth.ts:42-45; server/api/auth/atur-pin.post.ts:12-24; docs/09-setup-deploy.md:75`) Gain: The recovery runbook in docs/09:75 runs setup, and setup always writes session\_version: 1. Any stolen cookie with sv=1 and loginAt within 7 days becomes valid again. A later password change \(sv=2\) likewise revives stolen sv=2 cookies. Because pin\_hash is now empty, the state is atur-pin, so P3 can set the PIN with atur-pin.post.ts and reach terbuka. That gives full access to A1, which survives recovery, and locks the owner out of the PIN step.. Blast radius: other-users.

### 4. No PIN guess limit across logins: each password login gives 5 fresh PIN guesses

medium · confidence high · not checked · `server/utils/pin.ts:17` · cross-unit pass · X-a44822e795

- Attacker: P1, who knows the owner's email and password \(for example phished or reused\), and sends POST /api/auth/login, then POST /api/auth/pin with PIN guesses.
- Path: POST /api/auth/login succeeds \(login.post.ts:31\). :52-58 reset the login counters, and :61 issues a session with the current sv. POST /api/auth/pin is sent 5 times \(pin.post.ts:16 -&gt; pin.ts:14-19\). The 5th failure resets pin\_gagal to 0 and raises sv \(pin.ts:17\), so the session ends, and P1 logs in again. Login lockout counts only wrong passwords \(login.post.ts:33-48\), and the only other limit is 150 req/min per IP per instance \(nuxt.config.ts:93\).
- Missing control: No PIN failure counter or escalating lockout survives a session\_version bump or a new login, unlike the login lockout's login\_penguncian.
- Impact: The 6-digit PIN, the second factor, can be brute-forced in about 200,000 login cycles, which is feasible from distributed IPs. That gives full access to A1 to someone who has only the password.
- Fix: Keep a persistent PIN lockout counter, for example pin\_penguncian with a doubling pin\_terkunci\_sampai that login and pin.post.ts check, and do not reset it on login.

### 5. Password-reset link uses the request's Host/origin when NUXT\_APP\_URL is empty \(the default\)

medium · conditional · confidence medium · second check: unclear · `server/api/auth/lupa-password.post.ts:39` · unit review · F-8ac0d324c2

- **Holds if:** NUXT\_APP\_URL is left empty in the deployment and the Vercel edge/runtime passes an attacker-chosen Host or X-Forwarded-Host through to getRequestURL.
- Attacker: P1, who sends POST /api/auth/lupa-password with the owner's email, a forged Host \(or a forwarded-host header that the runtime honours\), and an Origin set to the same host.
- Path: Request -&gt; 01.origin.ts:12-35 allows it because the Origin matches the forged Host -&gt; lupa-password.post.ts:19-35 makes a valid token -&gt; :39 base = cfg.appUrl \|\| getRequestURL\(event\).origin, and appUrl defaults to '' \(nuxt.config.ts:57, .env.example:25; docs/02 calls it only 'Disarankan', recommended\) -&gt; :40-41 the email to the owner contains https:​//&lt;attacker-host&gt;/reset-password?token=... . Inferred step: getRequestURL reflects the attacker's Host.
- Missing control: The host for the reset link does not come from configuration only. There is no allow-list, and the code does not refuse to send when appUrl is missing.
- Impact: If the owner clicks the link, the reset token goes to the attacker's server. The attacker then sets a new password and ends all of the owner's sessions. The PIN still guards the data.
- Fix: Require appUrl for reset emails \(refuse or log an error when it is empty\), or check the request host against a configured allow-list before building the link.
- Second check: unclear. The code falls back to getRequestURL\(event\).origin \(lupa-password.post.ts:39\). In the h3 version installed here, getRequestURL ignores X-Forwarded-Host by default \(node\_modules/h3/dist/cache.mjs:281-287\), so that part of the path is refuted and only a forged Host header remains. Whether Vercel routes a request with a foreign Host to this deployment, and whether production leaves NUXT\_APP\_URL empty, is outside the repository. docs/09:57 tells the operator to set NUXT\_APP\_URL. (`server/api/auth/lupa-password.post.ts:39; node_modules/h3/dist/cache.mjs:281-287; nuxt.config.ts:57; docs/09-setup-deploy.md:57`) Gain: Only if NUXT\_APP\_URL is empty and a Host that P1 chooses reaches the function: the reset link points to P1's host. If the owner clicks it, the token leaks and P1 can reset the password.. Blast radius: other-users.

### 6. Security counters in sheet keamanan are read-modify-write with only a per-instance lock

medium · conditional · confidence medium · not checked · `server/utils/sheets.ts:408` · cross-unit pass · X-a703e9c063

- **Holds if:** The Vercel deployment runs more than one concurrent function instance for /api/auth/\*, which is the default scale-out behaviour.
- Attacker: P3 with a locked session sending parallel POST /api/auth/pin requests, or P1 sending parallel POST /api/auth/login or /api/auth/lupa-password requests.
- Path: Parallel requests land on separate function instances. Each calls ubahKeamanan \(pin.ts:14, login.post.ts:35, lupa-password.post.ts:20\). kunciTulis is a module-level queue \(sheets.ts:114-119\), so it serializes only within one instance. Each instance does a fresh read \(sheets.ts:410\) and then tulisKV overwrites the cell with a value computed from that read \(sheets.ts:412, 352-366\). Concurrent increments collapse into one, and the 5th-failure branch \(pin.ts:16, login.post.ts:37\) is reached late or never. Inferred step: Vercel runs these requests on parallel instances.
- Missing control: The counter cells have no cross-instance atomicity \(no compare-and-set or central atomic increment\).
- Impact: PIN guesses beyond 5 per session for P3 and login guesses beyond the lockout for P1, so the limits W5 names are bypassed. The 3-per-hour reset email limit is also bypassed.
- Fix: Keep the attempt counters in a store with atomic increment, for example a KV INCR with a TTL. Another option is to record each attempt as an appended row and count the rows in the window before verifying.

### 7. Client reports logout / 'Kunci sekarang' as done when the server request failed, so the session stays unlocked

low · confidence high · second check: confirmed · `app/pages/pengaturan.vue:94` · unit review · F-fe085b273a

- Attacker: P3, someone holding a device the owner left open. They need nothing beyond physical access after the owner tapped Logout or 'Kunci sekarang' on the settings page.
- Path: Owner clicks Logout -&gt; pengaturan.vue:94 \`$fetch\('/api/auth/logout'\).catch\(\(\) =&gt; undefined\)\` swallows a network/5xx/429 failure -&gt; pengaturan.vue:95-96 sets local status 'anonim' and shows /login, but the cookie is never cleared \(server/api/auth/logout.post.ts:5 did not run\) -&gt; P3 reloads -&gt; auth.global.ts:9 asks /api/auth/status, which reports 'terbuka' while unlockedUntil is still open -&gt; the full app opens without the PIN. The same happens at pin.vue:39 for logout, and in kunci\(\) at pengaturan.vue:84-90, where \`finally\` sets 'terkunci' and goes to /pin even if POST /api/auth/kunci failed. A reload of /pin then finds server state 'terbuka' and auth.global.ts:24 sends the user into the app.
- Missing control: The client never checks that the logout or lock request succeeded before it tells the user the session is closed or locked. On failure it should keep the user on the page, show an error, and retry.
- Impact: If the logout or lock request fails, the owner sees a logged-out or locked screen while the server session is still unlocked. A person at the device can read and change the financial records \(A1\) without the PIN until the 15-minute sliding window runs out, or the password, if only the unlock window was meant to close.
- Fix: Remove the \`.catch\(\(\) =&gt; undefined\)\` and the \`finally\` pattern. Await the request, and set the local status and navigate only after a 2xx response. Otherwise show an error and keep the user on the page.
- Second check: confirmed. pengaturan.vue:94 and pin.vue:39 swallow the error of the logout call. kunci\(\) sets terkunci in \`finally\` \(pengaturan.vue:84-90\) even when POST /api/auth/kunci failed. On reload, auth.global.ts:24 and :28 follow the server state, which is still terbuka. (`app/pages/pengaturan.vue:84-96; app/pages/pin.vue:39; app/middleware/auth.global.ts:9,24`) Gain: If the request fails \(network error, 5xx, or 429 from the limiter\), the UI shows a logged-out or locked screen while the server cookie stays terbuka. A reload then opens the app without the PIN until the unlock window ends.. Blast radius: other-users.

### 8. Logout clears only the cookie on this device; a copied sealed cookie stays valid for up to 7 days

low · confidence high · second check: confirmed · `server/api/auth/logout.post.ts:5` · unit review · F-1c3a0d0000

- Attacker: Anyone who copied the session cookie value before the owner logged out \(for example P3 on a shared device\).
- Path: POST /api/auth/logout -&gt; logout.post.ts:5 clearUserSession removes only the browser cookie -&gt; session\_version is unchanged, so auth.ts:42 still accepts the copied cookie with the same sv until loginAt+7d.
- Missing control: Logout does not revoke anything on the server \(no session\_version bump and no per-session id deny-list\).
- Impact: A session survives logout \(W2\). This needs a copied cookie value, and the copy still has to pass the PIN.
- Fix: Bump session\_version on logout, or keep a per-session id that logout revokes, if per-device logout is not a requirement.
- Second check: confirmed. logout.post.ts:5 only clears this browser's cookie. bacaStatusAuth accepts any cookie whose sv matches \(auth.ts:42\). docs/01:72 describes logout as cookie-only, but the threat model W2 lists 'a session that survives logout' as a wanted finding. (`server/api/auth/logout.post.ts:5; server/utils/auth.ts:42-43`) Gain: Logout does not end that copied session. It stays valid, in state terkunci, until loginAt + 7 days. The PIN is still required.. Blast radius: other-users.

### 9. reset-password runs scrypt before checking the token, with no rate limit, for anonymous callers

low · confidence high · second check: confirmed · `server/api/auth/reset-password.post.ts:13` · unit review · F-190c77b3b6

- Attacker: P1, who sends any number of POST /api/auth/reset-password requests with a random 20-200 character token and a valid-looking password.
- Path: Request -&gt; 02.auth.ts:11 PUBLIK -&gt; reset-password.post.ts:12 schema -&gt; :13 hashPassword \(scrypt\) runs before the token check at :16-19 -&gt; 400.
- Missing control: The token is not checked before the expensive hash, and the endpoint has no rate limit.
- Impact: Each anonymous request costs one scrypt run, so serverless CPU and billing can be driven up. Account security is not affected.
- Fix: Check the token under ubahKeamanan first and hash the new password only after the token is valid \(re-check the token atomically when writing\), or add a rate limit.
- Second check: confirmed. hashPassword runs at :13, before the token is validated inside ubahKeamanan at :16-19. The only bound is the per-IP, per-instance limiter \(nuxt.config.ts:93\). The impact is resource cost only. (`server/api/auth/reset-password.post.ts:12-19; nuxt.config.ts:93`) Gain: One scrypt hash per anonymous request with any 20-200 character token. Only the limiter bounds it \(150 requests per minute per IP, per instance\), so P1 can drive up serverless CPU and billing.. Blast radius: none.

### 10. Cross-site top-level GET to any protected /api route extends the PIN auto-lock window

low · confidence high · second check: confirmed · `server/middleware/02.auth.ts:29` · unit review · F-f7c10378da

- Attacker: P2, a cross-site page the owner visits while their session is in state \`terbuka\`. The page can trigger top-level GET navigations, e.g. \`GET /api/ringkasan\`, and the browser sends the SameSite=Lax cookie with them.
- Path: The victim's browser makes a top-level \`GET /api/ringkasan\` with the session cookie. 01.origin.ts:9 returns early for GET, so no Origin check runs. 02.auth.ts:23 finds the session \`terbuka\`, and 02.auth.ts:29 calls \`geserKunci\`, which goes through auth.ts:61-62 and \`simpanSesi\` \(auth.ts:53\) and rewrites the sealed cookie with \`unlockedUntil\` set to now plus 15 minutes.
- Missing control: A GET changes session state \(the sliding unlock deadline\) but gets no same-origin or Sec-Fetch-Site check. The Origin check only covers POST/PUT/PATCH/DELETE.
- Impact: An attacker page can keep pushing back the owner's PIN auto-lock \(starting from \`terbuka\`, the session stays \`terbuka\` and never reaches \`terkunci\`\). That weakens the protection the lock gives against P3 on an unattended device. It does not expose data.
- Fix: Only slide the lock on requests that come from the app itself: call \`geserKunci\` only when \`sec-fetch-site\` is \`same-origin\` \(or the Origin matches\), or move the slide to an explicit same-origin POST heartbeat.
- Second check: confirmed. 01.origin.ts:9 returns early for GET. 02.auth.ts:29 calls geserKunci, which rewrites the sealed cookie with a new unlockedUntil \(auth.ts:57-63\). Lax cookies are sent on cross-site top-level navigations. K-23 defines activity as the app's own requests, not cross-site ones. (`server/middleware/01.origin.ts:9; server/middleware/02.auth.ts:23-29; server/utils/auth.ts:57-63`) Gain: P2 can keep sliding the owner's unlocked window by navigating to any protected GET /api/\* route, so the PIN auto-lock never starts. No data is exposed.. Blast radius: other-users.

### 11. The PIN attempt limit is counted after each guess is checked, so parallel requests get more than 5 guesses

low (reported medium) · confidence high · second check: confirmed · `server/utils/pin.ts:9` · unit review · F-f7345aa302

- Attacker: P3 holds a logged-in session in state \`terkunci\` but does not know the PIN. They send many \`POST /api/auth/pin\` requests at once, with the session cookie, \`Origin\` set to the app host, and body \`{"pin":"NNNNNN"}\`, each with a different guess.
- Path: Each request passes 01.origin \(same-host Origin\). 02.auth.ts:13 lists \`/api/auth/pin\` in \`PUBLIK\`, so it skips the session check. pin.post.ts:12 \`wajibLogin\` reads \`keamanan\` from a cache that can be up to 5 s old \(auth.ts:36, sheets.ts:104\). pin.post.ts:16 calls \`verifikasiPin\`. pin.ts:8-9 runs \`verifyPassword\` without first reading \`pin\_gagal\` and without comparing the caller's \`sv\` to \`session\_version\`. Only after that does pin.ts:14 increment the counter, inside \`kunciTulis\`, which queues writes within one instance only \(sheets.ts:115\). Every request that is already in flight therefore gets its guess checked, and a correct guess returns \`benar\` and runs \`geserKunci\` \(pin.post.ts:18\). Requests that started before the 5th failure bumps \`session\_version\` are still checked after the bump.
- Missing control: An attempt is never reserved, and the limit and the caller's session version are never checked, atomically before the PIN is verified. The counter only records failures after they happen.
- Impact: P3 can test far more than 5 PINs on one stolen session: up to the number of requests in flight before the 5th recorded failure \(several sequential Google Sheets writes, roughly 1-3 s\), times the number of serverless instances. A hit unlocks the session \(state \`terbuka\`, all financial data\) or at least reveals the PIN. This weakens invariant I4 and wanted item W5.
- Fix: Inside \`ubahKeamanan\`, before running scrypt: refuse when \`pin\_gagal &gt;= BATAS\_GAGAL\_PIN\` or \`kk.session\_version \!== ctx.sesi.sv\`, otherwise increment \`pin\_gagal\` first. Verify the PIN after that, and reset the counter only on success. Pass the caller's \`sv\` into \`verifikasiPin\`.
- Second check: confirmed. verifikasiPin runs verifyPassword \(pin.ts:8-9\) before any reserved attempt and without comparing sv. The counter goes up only afterwards in ubahKeamanan \(pin.ts:14-20\), and kunciTulis serializes only within one instance. The gain is real but only probabilistic, so the severity is low. (`server/utils/pin.ts:8-20; server/api/auth/pin.post.ts:12-18; server/utils/sheets.ts:115-119`) Gain: Every request in flight before the serialized 5th failure is written gets its own PIN check, and counters are not serialized across instances at all. So one stolen session can test tens to hundreds of PINs out of about 10^6, not 5. A hit that lands before the bump gives terbuka. A hit after the bump only reveals the PIN, because the cookie then carries a stale sv.. Blast radius: other-users.

### 12. Any successful unlock resets the shared PIN failure counter, so a stolen session gets 4 guesses per unlock by the owner

low · confidence high · second check: confirmed · `server/utils/pin.ts:11` · unit review · F-ef23c9d519

- Attacker: P3 has the owner's session cookie in state \`terkunci\` and sends \`POST /api/auth/pin\` with 4 wrong guesses at a time.
- Path: P3 sends 4 wrong PINs, which sets \`pin\_gagal\` to 4 \(pin.ts:14-19\). The owner then unlocks on their own device, and pin.ts:11 writes \`pin\_gagal: 0\` to the single global counter in sheet \`keamanan\`. P3 sends 4 more guesses, and so on. P3's session stays valid until its 7-day limit \(auth.ts:43\) because the 5th failure never happens.
- Missing control: PIN failures are not counted per session \(for example, kept in the sealed session or keyed by \`loginAt\`\). Instead, one global counter is cleared by a success from any session.
- Impact: P3 gets an unbounded number of PIN guesses over the session's lifetime \(4 per owner unlock, and the app locks itself after 15 minutes idle\) and is never logged out. The 5-try rule in P3's definition and I4 does not hold.
- Fix: Count PIN failures per session, or do not reset failures made by other sessions. For example, keep a failure count in the sealed session as well as the global counter, and bump \`session\_version\` when either reaches 5.
- Second check: confirmed. verifikasiPin resets the one shared counter on any success \(pin.ts:11\) and counts failures across all sessions \(pin.ts:14-19\). Nothing limits guesses per session, so the 5-try rule \(I4/W5\) does not hold against P3 while the owner keeps using the app. The PIN has 10^6 possible values and sessions last at most 7 days, so the real gain is small. (`server/utils/pin.ts:11, server/utils/pin.ts:14-19, server/api/auth/pin.post.ts:12-16, server/utils/auth.ts:43`) Gain: A correct PIN from any session clears the single global \`pin\_gagal\` counter \(pin.ts:11\). So each time the owner unlocks on their own device, P3 gets 4 more guesses, and P3's session never ends before its 7-day limit \(auth.ts:43\). Over the session's life that adds up to about 4 x \(number of owner unlocks\) guesses against a 6-digit PIN, not 5. That is still a small chance of success.. Blast radius: own.

### 13. Forgot-password response time shows whether an email is the registered one

low · confidence medium · second check: confirmed · `server/api/auth/lupa-password.post.ts:17` · unit review · F-6a199a7e6b

- Attacker: P1, who sends POST /api/auth/lupa-password with candidate emails and measures the response time.
- Path: lupa-password.post.ts:17 returns at once for a wrong email -&gt; for the right email :20-35 writes to the sheet and :41 waits for the Gmail SMTP send before :42 returns the same RESPON. Inferred step: the SMTP and sheet delay can be measured.
- Missing control: The work and the response time are not made equal for matching and non-matching emails \(for example by sending the email in the background or adding a fixed delay\).
- Impact: The attacker learns the owner's login email, which is half of the login credential. The comment at line 1 says the endpoint is meant to keep this secret.
- Fix: Answer before the sheet write and email send finish \(for example with event.waitUntil\), or pad every response to the same time.
- Second check: confirmed. The comment at line 1 promises that the endpoint never reveals the registered email, but the matching branch alone does a sheet write and an awaited SMTP send before it answers. Login equalizes its timing; forgot-password does not, so the gain is the email address. That value is low, because the password and the PIN still protect the account. (`server/api/auth/lupa-password.post.ts:17, server/api/auth/lupa-password.post.ts:20-41, server/api/auth/login.post.ts:28-31`) Gain: When the email is wrong, the handler returns right after one sheet read \(lupa-password.post.ts:17\). When it is right, it also does a sheet write through ubahKeamanan \(:20-35\) and waits for the Gmail SMTP send \(:41\), which takes hundreds of ms or more. P1 can tell the two apart and learn the owner's login email, which is one of the two login factors. Guesses at wrong emails are not rate-limited, and the 3-per-hour limit applies only after a match.. Blast radius: own.

### 14. No attempt limit or minimum length on the setup token at the public /api/setup

low (reported medium) · conditional · confidence medium · second check: confirmed · `server/api/setup.post.ts:32` · unit review · F-7024c79881

- **Holds if:** The deployed NUXT\_SETUP\_TOKEN is short or guessable. .env.example:28 gives no guidance, and docs/09:15 uses the example 'token-setup-lokal'.
- Attacker: P1, an anonymous internet user, sends POST /api/setup with any Origin that 01.origin.ts accepts and a body {token, email, password, nama, saldoAwal, tanggalSaldoAwal}. The attacker controls the token guess.
- Path: POST /api/setup -&gt; 01.origin.ts \(only an Origin check\) -&gt; 02.auth.ts:15 \(in PUBLIK, so no session is needed\) -&gt; setup.post.ts:18 accepts any token length from 1 to 200 -&gt; setup.post.ts:32 compares the token with no counter, lockout, or delay -&gt; on a match during the window before an account exists, :38-55 create the attacker's account.
- Missing control: Failed setup-token attempts are not limited, and the token has no minimum length or entropy check. Login, PIN, and reset all have limits. Setup is the only public auth entry with none.
- Impact: A weak token can be guessed during the first-deploy window, or during the recovery window of docs/09:75. During recovery the transactions are still in the sheet, so the attacker who creates the account gets full access to A1.
- Fix: Refuse setup when cfg.setupToken is shorter than 32 characters. Add a failure counter with a lockout, for example in the keamanan sheet or in memory.
- Second check: confirmed. setup.post.ts:18 accepts a token of any length from 1 to 200, and :32 compares it with no counter or delay. The missing limit is real, but an attack needs a weak operator-chosen token and a short, unannounced window, so the severity is low. (`server/api/setup.post.ts:18,32,39`) Gain: Unlimited online token guesses during the setup or recovery window, limited only by the limiter of 150 requests per minute per IP, per instance. If the token is weak, P1 creates the account, and during recovery that gives full access to A1.. Blast radius: other-users.

## Facts for the owners

Each item is a candidate that one fact outside what the agents could read decides: in a deployed setting, another service, or another repository. Check the fact; when it holds, the candidate is a defect.

- Whether the production Vercel deployment leaves NUXT\_APP\_URL empty, and whether Vercel's edge passes a client-chosen Host header to the function \(Vercel project settings and edge behaviour\). (`node_modules/@nuxt/nitro-server/dist/runtime/server.mjs:115-132; node_modules/nitropack/node_modules/h3/dist/index.mjs:309-337`)
- NUXT\_APP\_URL is left empty in the deployment and the Vercel edge/runtime passes an attacker-chosen Host or X-Forwarded-Host through to getRequestURL. Decides the conditional finding F-8ac0d324c2.
- The Vercel deployment runs more than one concurrent function instance for /api/auth/\*, which is the default scale-out behaviour. Decides the conditional finding X-a703e9c063.
- The deployed NUXT\_SETUP\_TOKEN is short or guessable. .env.example:28 gives no guidance, and docs/09:15 uses the example 'token-setup-lokal'. Decides the conditional finding F-7024c79881.

## Refuted and not security

The second check refuted each of these, or found no security effect. The checker is a model too: read the reason before you close one.

- F-5b258d0b3f: Password change has no attempt limit on the old password. refuted: The owner documented and accepted this behaviour with a written reason in decision K-21: a wrong old password does not count toward a lockout because the endpoint is reachable only after login and PIN. The finding shows no documented or default use that breaks that reason. (`docs/08-keputusan-skenario.md:166-169; server/api/pengaturan/password.put.ts:23-26`)

## Sources

- report\findings.json
- report\cross-unit.json
- report\deps\cross-unit.json

<sub>Automated review. It does not replace human review.</sub>
