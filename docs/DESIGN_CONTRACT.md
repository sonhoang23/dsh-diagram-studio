# Design contract

- Original editor owns visual model, shapes, layers, pages, routing, style and undo.
- Host owns file identity, baseline, dirty state, explicit save, conflicts and recovery. Never silently discard a draft.
- Standard XML only; do not deserialize and reserialize compressed pages unnecessarily. Limit input and messages; reject DTD/entity declarations and invalid roots, never inject XML as DOM HTML.
- iframe separate origin; restrict source/origin exactly; do not accept arbitrary URLs; no host credentials sent to editor. Hosted PoC opt-in for synthetic diagrams only; imported files require explicitly configured isolated local engine. No automatic fallback. Loopback default; explicit RFC1918 IPv4 HTTPS LAN endpoint requires trusted TLS and exact parent origin on the supplied server; no wildcard/public bind. Local engine must be audited for external network requests before confidential data use.
- No filesystem access inside iframe. No arbitrary paths from messages. Future write adapter uses explicit session scope, snapshot plus revision checks, fails closed; stale drafts remain exportable. No claims of atomic CAS if host only checks mtime.
- Canvas-first compact toolbar, desktop/mobile and fullscreen. Avoid duplicating editor tools.
- Use independent branding; audit upstream and every distribution artifact. Mock tests do not prove actual editor or host behavior.

- P02.1 managed desktop engine: pinned fixed upstream source and explicit first-use terms, bounded safe extraction into user cache, OS-assigned loopback port, distinct host from DSH, exact parent CSP, authenticated local control route only, no automatic fallback. Dispose server and pending downloads on host plugin teardown. Keep external LAN opt-in.

- P02.2 trial: only synthetic diagrams. Same-host authenticated control, capability-scoped static pinned assets (not an open proxy), no arbitrary URLs/files, CSP sandbox on responses and iframe without allow-same-origin, path-scoped CSP, opaque origin and exact frame source. Frame initiates MessageChannel to exact parent origin; no wildcard target from plugin. Do not transfer workspace XML or enable writes in this trial. Need real browser security/compatibility and Cloudflare/DSH acceptance before promoting. Remote installation starts asynchronously to avoid edge request timeout; status polling, no background promise to user.

## P02.4 frontend-only contract (supersedes engine transport clauses above)

- No /diagram-studio/tunnel or /diagram-studio/engine route; src/index.js registers no routes and has no webServer/connection injection.
- The exact upstream v32.8.3 integrate.min.js and grapheditor/css-common CSS are downloaded only during build with pinned Git blob SHA checks. No runtime CDN, network fallback or engine installation.
- Bundled editor runs in iframe srcDoc with sandbox="allow-scripts allow-downloads" **without allow-same-origin**. CSP bans default network, frames, objects, connections and form submission; render with inert XML parser; do not insert document XML as HTML.
- Bridge: opaque frame initiates transfer of one MessagePort with targetOrigin === location.origin. Parent requires event.source === the currently mounted iframe.contentWindow, event.origin === 'null', exact random nonce and event type. Editor data only through the port; XML validated and bounded again outside frame; workspace credentials/API never passed inside.
- Workspace writes reuse Better Sidebar's scoped Workspace Adapter, revision checks and draft conflict behavior. Native document preview is an independent copy, never a silent overwrite. Better Sidebar is optional for the UI, required by the current workspace writer.
- Full upstream editing fidelity, original assets, touch interaction and DSH-specific CSP/iframe packaging are explicit acceptance gates; a Chromium desktop/mobile viewport is not a physical iOS device.
- Do not claim full upstream redistribution permission until notices and any separate icon/stencil/template terms have been checked for the actual distributed bundle. Neutral branding is mandatory.
