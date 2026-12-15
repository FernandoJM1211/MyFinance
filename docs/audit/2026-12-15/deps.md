# Dependency check

- Lockfiles: `package-lock.json`.
- Packages: 869 (18 direct). Public: 869. Not sent: 0 (the reasons are in deps.json, field `private`).
- Advisories: 9 for 3 package versions.

An advisory is not a finding. A finding needs a path from input that a less-trusted party controls to the affected code, under the affected configuration: the reachability check of the cross-unit pass decides it (UNIT-REVIEW.md, `Dependency check`).

## Advisories

| Advisory | Package | Version | Fixed in | Direct | Summary |
|---|---|---|---|---|---|
| [GHSA-f3x9-2chm-73c8](https://osv.dev/vulnerability/GHSA-f3x9-2chm-73c8) | npm @nuxt/nitro-server | 4.7.1 | 4.6.4 | no | Nuxt: Incomplete fix for GHSA-6gq8-jgmh-3ffp: an encoded slash (`%2F`) in the request path bypasses route rules on catch-all page routes |
| [GHSA-f3x9-2chm-73c8](https://osv.dev/vulnerability/GHSA-f3x9-2chm-73c8) | npm nuxt | 4.7.1 | 4.6.4 | yes | Nuxt: Incomplete fix for GHSA-6gq8-jgmh-3ffp: an encoded slash (`%2F`) in the request path bypasses route rules on catch-all page routes |
| [GHSA-hf59-9xwc-2g4p](https://osv.dev/vulnerability/GHSA-hf59-9xwc-2g4p) | npm @nuxt/nitro-server | 4.7.1 | 4.6.4 | no | Nuxt: Colliding island props can share one `/__nuxt_island` path (incomplete fix for CVE-2026-46342) |
| [GHSA-hf59-9xwc-2g4p](https://osv.dev/vulnerability/GHSA-hf59-9xwc-2g4p) | npm nuxt | 4.7.1 | 4.6.4 | yes | Nuxt: Colliding island props can share one `/__nuxt_island` path (incomplete fix for CVE-2026-46342) |
| [GHSA-vjh5-4x84-xrqp](https://osv.dev/vulnerability/GHSA-vjh5-4x84-xrqp) | npm @nuxt/nitro-server | 4.7.1 | 4.6.2 | no | Nuxt: Server-side route rules (`redirect`, `headers`, `proxy`, `ssr`) are skipped for case-variant paths when routing is case-insensitive |
| [GHSA-vjh5-4x84-xrqp](https://osv.dev/vulnerability/GHSA-vjh5-4x84-xrqp) | npm nuxt | 4.7.1 | 4.6.2 | yes | Nuxt: Server-side route rules (`redirect`, `headers`, `proxy`, `ssr`) are skipped for case-variant paths when routing is case-insensitive |
| [GHSA-96x6-fvhx-49hg](https://osv.dev/vulnerability/GHSA-96x6-fvhx-49hg) | npm nuxt | 4.7.1 | 4.6.4 | yes | Nuxt exposes the message and data of unhandled errors thrown during server rendering |
| [GHSA-c859-jr93-m5j4](https://osv.dev/vulnerability/GHSA-c859-jr93-m5j4) | npm minimatch | 10.2.6 | 11.0.8 | no | minimatch: minimatch.escape() output matches more or less than the literal input |
| [GHSA-g3hv-75wg-m249](https://osv.dev/vulnerability/GHSA-g3hv-75wg-m249) | npm minimatch | 10.2.6 | 11.0.1 | no | minimatch has potential denial of service via globparts amplification |

## Sources for the reachability check

Unpacked in `C:\Users\LAN2025\AppData\Local\Temp\claude\s\663563539191\scratchpad\audit-myfinance\deps\src`: 3. Links and special files removed: 0. Failed: none.

