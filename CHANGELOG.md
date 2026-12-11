# Changelog

## 0.4.0-beta.0 — P02.4 frontend-only (2026-12-11)
- Bundle pinned upstream draw.io v32.8.3 integration JS/CSS into regular DSH frontend; no runtime engine service, port, reverse proxy or Cloudflare hostname.
- Opaque-origin iframe with restrictive no-egress CSP, exact-origin and source MessageChannel. Keep revision-safe Better Sidebar workspace adapter.
- Simplified open/edit/Save/Save As/download/fit/focus UI; original mxGraph Add box and XML save tested in real browser.
- GitHub CI: 36 Node unit tests, build/pack, real upstream Chromium desktop/narrow editor and edit XML tests passed. Real DSH/Cloudflare/iOS and full asset licensing gates remain OPEN; no stable release.
- Old server implementation retained in source for rollback but not registered or shipped in npm package.

## 0.2.1 — tunnel compatibility trial
- Same-host capability-scoped assets reuse the managed engine cache, with opaque sandbox and a frame-initiated MessageChannel.
- Explicit synthetic trial from Studio, no workspace data passed or saved, no new Cloudflare hostname or port.
- Real tunnel and mobile acceptance pending.

## 0.2.0 — experimental source candidate
- Integrated Node engine manager: explicit first-use consent, pinned cache, dynamic loopback port and DSH lifecycle disposal.
- Managed desktop mode default; external local/LAN remains available. No Python required for managed mode.
- Real DSH mount and release acceptance remain pending.

## 0.1.0 — experimental source candidate, 2026-12-11
- P02 user-provisioned pinned local engine and loopback serving.
- P03 optional workspace file lifecycle, revisions and exclusive copy.
- P04 local native preview and PNG request.
- P05 focus, fit, adaptive shell and preferences.
- P06 templates and independent Mermaid/XML proposals.
- P07 expanded CI and mock browser smoke; real editor/host/offline/license acceptance pending.

## 0.0.1
- Native tab, hosted synthetic PoC, protocol checks and initial CI.
