# Acceptance — source candidates

Automated: Node protocol, workspace revision, preferences/templates tests; build and npm pack; Python syntax; desktop/narrow Chromium mock editor handshake, Save download, PNG, Focus and preferences. Check actual CI result; mock is not real engine.

Real editor: provision exact WAR, check digest and terms. Record actual editor version. Start local engine, open non-sensitive fixture, test handshake, shapes, connectors, layers/pages, edit Save and independent reopen, PNG/SVG via supported UI, Mermaid descriptor and source metadata. Record devtools requests while external network disabled, no hidden fallback, CSP errors and unsupported features. No confidential data until network/license gate.

Real DSH: disposable profile exact host/Better Sidebar versions. Verify native tab without Better Sidebar; native .drawio document read-only and edit copy; enable sidebar, context actions, scoped reads, picker, Save/Save As, independent on-disk checks, external edits incl same mtime, missing mtime, Windows EPERM, create collision, interrupted creation and draft recovery. Never bypass errors. Native tab close interception unavailable/unverified; download draft before close. Confirm multiple sessions and disabled optional service. Test real desktop/mobile touch and keyboard, focus, resizing, preference reload, and rollback.

Release gate: all applicable actual editor/host/mobile/network/license/packaging checks recorded; dependency lockfile; neutral identity; approval. No stable release while open.

Managed engine (P02.1): from a clean cache use actual local DSH browser, verify first-use consent, one pinned download, verified extracted cache, automatic dynamic port, load/save/export and subsequent offline reopen; restart DSH and verify cache reused; unload plugin and confirm loopback port closed; test simultaneous Studio tabs, cancelled install, failed checksum, bad archive, remote rejection, and port collision. Verify authenticated route on exact deployed host, actual parent CSP and no external runtime requests. Managed browser origin must be local; remote/phone remains explicit external mode. Unit fixtures and synthetic harness are not real host acceptance.

P02.2 tunnel trial: on synthetic host with real pinned engine, assert iframe and response sandbox without allow-same-origin, opaque origin, denied parent DOM/storage/cookies, blocked fetch to private API and control route, handshake and PNG in Chromium desktop and WebKit mobile viewport; no extra listener and no external browser requests. CI failure must not be suppressed. On actual Cloudflare/DSH use only fixed trial diagram; verify edge authentication, asset delivery, CSP not stripped, no redirects to login, Safari iOS and actual touch. No real workspace transfer or writes in trial. If sandbox prevents engine functions, record incompatibility rather than grant same-origin.

## P02.4 frontend-only acceptance

- [x] SHA-verified pinned v32.8.3 integrated upstream JS/CSS in DSH client build.
- [x] Real upstream standalone Chromium editor boot, save/download and graph Add box altering saved XML in 1280×800 and 390×844 browser viewport; CI 48776153338 (not just a mocked protocol).
- [x] Network calls to non-demo origins blocked and asserted absent by Chromium smoke; opaque sandbox attribute checked.
- [x] Node tests: exact source/origin/nonce/one-port handshake, deny-by-default frame CSP, workspace revision-conflict protections. CI 36/36.
- [x] No engine/tunnel web-server routes registered, Python/engine excluded from distributable package source selection.
- [ ] Native DSH plugin delivery and sandbox through real deployed Cloudflare hostname; confirm the 405 endpoint is not used, editor loads under host CSP and plugin bundle size limits.
- [ ] Actual Better Sidebar scoped workspace write/reopen/Save As with user files, concurrent external modification and missing revision guard, Windows contention.
- [ ] Real iPhone Safari/Android touch, keyboard, shape editing, viewport/focus, offline/cloudflare sessions.
- [ ] Complete upstream and bundled third-party asset terms, attribution, project license and distribution approval.
- [ ] Clean host profile upgrade/uninstall and rollback, secret file network isolation; no stable release until done.

The legacy engine/tunnel acceptance paragraphs above describe historical P02.1–P02.3 only and are not prerequisites to operating the frontend-only candidate; they remain for retrospective auditing.
