# Master plan — 2026-12-11

Goal: use original draw.io editor inside DSH for free-form diagram design. Keep standard .drawio XML portable; the plugin owns only the integration, file lifecycle and safety. Distinct from Mermaid Studio (code-first) and Mindmap (Markdown-first).

Architecture: DSH native tab -> React shell -> isolated cross-origin iframe -> JSON postMessage bridge. Host adapters and standalone file import/download are independent of editor protocol. Better Sidebar optional for workspace operations; native preview is a distinct surface. No DSH core changes.

MVP: P00–P03, with source/runtime/permission gates. P00 validates upstream and builds a disposable PoC using official hosted editor, explicitly opted in, synthetic data only. P01 builds native tab, state handling, tests. P02 validates local engine and packaging, no automatic hosted fallback. P03 adds guarded workspace read/save/create after confirming exact host contract. Subsequent phases add previews, UX, AI and QA. No release until acceptance and license review.

## P02.4 architecture override (2026-12-11)

v0.3.1 failed through Cloudflare (HTTP 405 at /diagram-studio/tunnel, Host marker missing); do not patch that route. P02.4 changes the deployment contract: DSH's existing client plugin module transports a pinned, SHA-verified copy of upstream draw.io's self-contained integration bundle, its CSS and required assets at **build/package time**, then executes inside a CSP-restricted, opaque-origin iframe. It needs no engine process, Python, port, reverse proxy, hostname or additional Cloudflare rule at runtime. The DSH application still serves the ordinary plugin client module through its established channel.

The iframe obtains a one-time MessagePort by posting to the exact parent origin with a per-session random nonce. The parent accepts a port only from its exact iframe WindowProxy and origin 'null'. All workspace filesystem access and revision checks remain outside the iframe in the existing scoped Workspace Adapter. No external network fallback. The frontend is simpler (open, edit, save, save as, download, fit, focus), desktop/mobile layout and native entrypoints stay.

**Release gates:** CI real pinned editor boot, add/edit and save, zero permitted egress, license audit; DSH plugin packaging, Cloudflare live host, touch/iOS, workspace conflict and rollback acceptance are separate. Preserve the old source for rollback until the user-host gates are passed; remove its runtime route registration immediately. No stable release claim while those gates remain open.
