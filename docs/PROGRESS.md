# Progress — Session 002 / 2026-12-11

Baseline 54b133844cd40b7a24ce466a0e7c7b9f05df3aa5. Prior CI and P02 CI 48747979072 / P03 CI 48748212110 succeeded.
- P00/P01: source candidate; actual editor/DSH gates open.
- P02: 9a6ca2631a4bffbc397d4555c656594fb90697eb, pinned user-provisioned engine; license and actual offline network audit pending.
- P03: 0be12ecd34942f13d44a8d7c267de327a5533ea9, optional Better Sidebar and safe workspace lifecycle source; host acceptance pending.
- P04–P06: f8f6a9365756724111162cb7bdbb63a50c61e087, native preview/edit copy, PNG preview, Focus/Fit/preferences, templates, staged Mermaid/XML proposals; real protocol and device tests pending, partial translation, no agent registration (unverified API).
- DS-701/702: v0.1.0 candidate, hardened export/prefs and conversion draft, expanded CI including mock Chromium smoke, Python compile, distribution and acceptance docs. New workflow not yet observed at this commit. No stable release, license choice or lockfile. See git log for checkpoint.
Next: inspect CI; fix any failures; execute actual local editor + DSH/mobile/rollback gates on user's host, audit license and network. No confidential data until verified.

CI 48748697221 on 9ef2fe4b8dc99178e5eafa365a16885d49bea028: 16/16 Node tests passed, build, Python compile and pack passed. Browser installation failed because ubuntu-latest resolved to unsupported Ubuntu 26.04 with Playwright 1.56.1; no browser test executed. Pin runner Ubuntu 24.04, rerun without suppressing failure. P04–P06 CI 48748429606 succeeded.

DS-302 follow-up: bounded Windows EPERM/EBUSY temp-file rename retries only for exact Better Sidebar fs-error signature; re-read baseline each time, refuse external changes and ambiguous failures. Three tests added; new CI pending. Actual Windows acceptance remains pending.

DS-501 follow-up: private LAN HTTPS IPv4 support (explicit RFC1918 bind, TLS cert/key, exact DSH frame parent; default loopback unchanged). URL and preferences allowlist tests added. Actual mobile/TLS and network gates pending. New CI pending.

CI 48748827512 (Ubuntu 24.04 fix) and 48748972831 (Windows retry follow-up) completed successfully including desktop/narrow Chromium mock editor smoke; latter includes 19 unit tests. Latest LAN follow-up 7a1d93322969eee7273ef53783a7ad7059630347 has CI in progress at observation. Separate pinned real-engine evaluation workflow and script added for synthetic testing, no engine redistribution; result pending. Real DSH, mobile, license and OS-level offline gates remain open.

# Session 003 — Integrated Engine Manager
Baseline 4648f271c998e9071dec7027fe4bfd7f1d4749d5. Prior CI 48749500165 and real pinned-engine evaluation 48749500160 completed successfully. DS-211: Node provisioning source with pinned upstream download, digest verification, bounded archive extraction and atomic cache promotion. No UI activation or new host routes in this commit; tests and lifecycle integration next. License and real DSH gates remain open.

DS-212: isolated static engine server allocated by OS (port 0), alternate loopback hostname, strict Host and frame-ancestors, authenticated exact DSH POST route and plugin lifecycle teardown. No arbitrary external URL, paths or workspace access in control route. Local DSH Web only; external LAN remains explicit. Real DSH runtime acceptance pending; DS-213 UI next.

DS-213: default managed desktop mode in native tab, native preview and Better Sidebar, first-use status and explicit upstream download consent, automatic prepare at editor start, retry/status and external mode. Standalone remains compatible with mock/external tests. v0.2.0 source candidate; manager regression and docs next. Real DSH not executed.

DS-211/212/213 regression: seven manager/provision/route/client tests added, using synthetic ZIP, actual loopback server, lifecycle disposal and mock DSH admission. Docs updated for managed cache, desktop scope, fallback and manual recovery. New CI pending. Real DSH still requires user host; prior engine evaluation was external static server, not integrated manager.

DS-213 integration harness: separate managed-engine evaluation workflow added, tests real pinned WAR provision via Node and first-use browser consent, dynamic port, iframe handshake, PNG, second-open cache reuse, no external browser requests. Synthetic host uses route contract only; real DSH acceptance still pending. CI for DS-211/212/213 implementation commits succeeded (48755959909, 48756063413, 48756228251); regression and managed evaluation results pending at this checkpoint.

# Session 004 — P02.2 tunnel trial
Baseline 0b83819331d8ba3f91131de123a9c866cac82b39; CI 48756573338 and managed real engine evaluation 48756573367 both succeeded. DS-221 source: shared engine cache provisioning, authenticated same-host control with short prepare response and status, capability-scoped static asset route, HTTP sandbox and asset-path CSP, exact parent origin and opaque frame-initiated MessageChannel. No new listener/hostname/port for tunnel trial, no general proxy. Synthetic-only; no workspace transfer/writes. Client and real security/compatibility evaluation next. Actual Cloudflare/DSH not tested.

DS-222 source: independent TunnelTrial UI available on DSH Web, even when opening an existing .drawio file; uses a fixed synthetic template only, no workspace binding or write, never sends workspace XML to trial. MessageChannel initiated by iframe to exact parent, validates opaque origin, source and per-session nonce; editor messages remain bounded and accepted only from exact trial frame. v0.2.1 candidate. DS-223 real compatibility/security tests next. No default mode change.

DS-223: five unit tests for origin/capability/sandbox/bridge/admission; real pinned Draw.io synthetic same-host evaluation in Chromium and WebKit (mobile viewport) added; verifies parent DOM/storage/cookie denial and private/control API blocking, editor handshake, PNG and no extra listener. CI pending. Actual Cloudflare, real DSH, iOS touch, and production licensing remain gates. No real-file mode or auto-open enabled.

# P02.3 candidate
DS-231: verified Better Sidebar host route registration contract. DS-232/234: explicit installation command reuses verified static cache; single open request, opaque bridge integrated with existing revision-guarded workspace editor. No new listener. Evaluation acknowledgement remains mandatory; no automatic workspace transfer. DS-233/235/236 pending real host and regression acceptance. Existing modes retained. HTTP diagnostics and timeout added. No upstream assets redistributed. v0.3.0 candidate, not stable.

P02.3 host 405 follow-up: v0.3.1 embeds manifest and bundles ZIP dependencies in server artifact to remove runtime package resolution and relative manifest failure modes. Add host mount log, authenticated GET diagnostic, response marker and page-base-aware control URL. Root cause not confirmed on live host; no authentication relaxation. Prefix asset delivery remains unverified. CI pending.

# Session 005 — P02.4 frontend-only candidate (2026-12-11)

Reason: user-host Cloudflare DSH route /diagram-studio/tunnel returns HTTP 405 with Host marker missing on v0.3.1. Stop patching API; no extra Cloudflare hostname.

- DS-241: Build-time exact SHA-verified upstream v32.8.3 self-contained integrate.min.js and styles, embedded into DSH's existing browser client artifact. No runtime installation service.
- DS-242: Opaque sandbox iframe and CSP no-egress, exact parent target origin and source/origin/nonce-gated MessageChannel. Added unit tests; frame has no filesystem/API privileges.
- DS-243/244: New minimal frontend shell mounted in native sidebar, native document preview and optional Better Sidebar workspace file viewer/action. Existing revision-guarded Workspace Adapter remains. Removed all engine/tunnel route registrations from the plugin server entrypoint; legacy sources retained only for rollback.
- DS-245: Actual pinned upstream boot and native Save/download success verified in GitHub Actions CI run 48775910842, Chromium 1280x800 and 390x844; no external requests observed, sandbox attr checked. npm pack dry run 7.3 MB compressed / 22.7 MB unpacked, 36 unit tests passed. No real DSH host exercised. This run predates added Add box edit/save assertion.
- DS-246: Add box uses the upstream mxGraph graph model; new browser test compares before/after saved XML. CI 48776153338 completed successfully: the pinned real upstream editor booted and Add box changed downloaded XML at desktop and 390px mobile viewport.
- DS-247: Pinned upstream Apache-2.0 LICENSE copied into repository; bundle distribution and icon/stencil/template conditions still need final release audit.
- DS-248: **OPEN**: actual DSH installation and client module delivery through Cloudflare, iOS Safari and Android touch, real scoped workspace save/reopen/conflict, licensing of all included assets, CSP compatibility and rollback. Do not mark released or delete historical implementation until these gates pass.

This is v0.4.0-beta.0 source, not a stable release. CI is evidence for an isolated browser test, not evidence for real DSH/Cloudflare/mobile production.

Packaging cleanup: v0.4.0-beta.0 npm files exclude engine and scripts/local-engine.py, include THIRD_PARTY_LICENSES; source-only legacy remains for recovery. README/Changelog/Distribution/Acceptance updated. CI on final documentation/packaging commit must still be checked; this does not satisfy deployed host/iOS acceptance.

## Session 006 — DS-501 mobile canvas/layout remediation (2026-12-11)

User-host evidence: screenshot of DSH through Cloudflare on iOS Safari shows frontend editor loads, but diagram is tiny and left aligned, with an apparent narrow drawing area and excessive whitespace; toolbar wraps and consumes vertical space. This is a **visual observation**, not a DOM measurement. P02.4 Cloudflare client delivery is now user-observed working, but actual iOS touch/save/conflict and license gates remain open.

- Commits a09502b, 0b55b47: request upstream editor reflow when iframe viewport changes, collapse supported fixed-width panels on narrow frames, and fit/center graph following mobile file load and explicit Fit.
- Commit ee95309: constrain iframe to flex width and convert mobile host action bar into single-row horizontal scroller.
- Commit f15755f: add source-level mobile behavior and sandbox regression assertions.
- **Validation:** changes are committed; CI and visual acceptance must be verified separately. There is no claim that a physical Safari device was executed or the bug is definitively fixed in the deployed host.
- **Next:** inspect Actions for latest HEAD, run real-upstream browser smoke in narrow Chromium/WebKit, then user host reload and screenshot comparison. Confirm drawing editing, touch gestures, workspace explicit Save/Save As, no unsolicited network, orientation changes and desktop regression. Keep P02.4 DS-248 and P05 live acceptance open until proven.
