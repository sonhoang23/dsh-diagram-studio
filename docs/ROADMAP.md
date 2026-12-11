# Roadmap

| Phase | Tasks | Dependency | Exit criteria |
|---|---|---|---|
| P00 | DS-001 audit and docs; DS-002 protocol PoC | none | source audit, actual browser handshake/save |
| P01 | DS-101 shell/bridge; DS-102 native registration; DS-103 tests/build | DS-001; DS-002 runtime gate | clean install and real DSH native tab |
| P02 | DS-201 pin/verify engine; DS-202 isolated serving; DS-203 offline tests | P01, license gate | no unapproved network, reproducible engine |
| P02.1 | DS-211 managed download/cache; DS-212 lifecycle and authenticated route; DS-213 integrated UI and tests | P02, host route contract | first-use consent, no Python, automatic port and teardown |
| P02.2 | DS-221 same-origin static route and opaque sandbox; DS-222 channel bridge and synthetic UI; DS-223 real editor/security and Cloudflare/mobile acceptance | P02.1 | no additional hostname, no same-origin iframe privilege, live host gate |
| P02.3 (historical) | DS-231–236 tunnel assessment | host route contract | v0.3.1 failed live Cloudflare: HTTP 405, Host marker missing; abandon API patches |
| P02.4 | DS-241 pin SHA-verified upstream frontend; DS-242 opaque sandbox and MessageChannel; DS-243 simple native/workspace UI; DS-244 remove server runtime routes; DS-245 real desktop/mobile browser and no-egress checks; DS-246 edit/save XML; DS-247 license and docs; DS-248 real DSH/Cloudflare/iOS acceptance and legacy purge | independent of P02.1–P02.3; reuse P03 Workspace Adapter | no engine server/port/proxy, true edit/round trip, security and license gates, native and mobile host acceptance; do not delete rollback before host gate |
| P03 | DS-301 file adapter; DS-302 revision-safe save; DS-303 picker/create/Save As | P02, exact host contract | real workspace round trip and conflict tests |
| P04 | DS-401 native preview; DS-402 file actions/export | P03 | portable XML, safe previews |
| P05 | DS-501 canvas-first mobile/fullscreen; DS-502 language/theme/preferences | P01–04 | real desktop/mobile acceptance |
| P06 | DS-601 Mermaid import; DS-602 AI proposal/review; DS-603 templates | P03–05 | no silent lossy conversion or writes |
| P07 | DS-701 regression/security; DS-702 packaging/docs/release | P00–06 | clean install, rollback, license, CI and live QA |

P00 and P01 source work may overlap, but implementation is not runtime acceptance. No feature or release marked complete without its exit gate. Keep scope small.
