# Master plan — 2026-12-11

Goal: use original draw.io editor inside DSH for free-form diagram design. Keep standard .drawio XML portable; the plugin owns only the integration, file lifecycle and safety. Distinct from Mermaid Studio (code-first) and Mindmap (Markdown-first).

Architecture: DSH native tab -> React shell -> isolated cross-origin iframe -> JSON postMessage bridge. Host adapters and standalone file import/download are independent of editor protocol. Better Sidebar optional for workspace operations; native preview is a distinct surface. No DSH core changes.

MVP: P00–P03, with source/runtime/permission gates. P00 validates upstream and builds a disposable PoC using official hosted editor, explicitly opted in, synthetic data only. P01 builds native tab, state handling, tests. P02 validates local engine and packaging, no automatic hosted fallback. P03 adds guarded workspace read/save/create after confirming exact host contract. Subsequent phases add previews, UX, AI and QA. No release until acceptance and license review.
