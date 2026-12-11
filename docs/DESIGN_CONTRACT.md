# Design contract

- Original editor owns visual model, shapes, layers, pages, routing, style and undo.
- Host owns file identity, baseline, dirty state, explicit save, conflicts and recovery. Never silently discard a draft.
- Standard XML only; do not deserialize and reserialize compressed pages unnecessarily. Limit input and messages; reject DTD/entity declarations and invalid roots, never inject XML as DOM HTML.
- iframe separate origin; restrict source/origin exactly; do not accept arbitrary URLs; no host credentials sent to editor. Hosted PoC opt-in for synthetic diagrams only; imported files require explicitly configured isolated local engine. No automatic fallback. Loopback default; explicit RFC1918 IPv4 HTTPS LAN endpoint requires trusted TLS and exact parent origin on the supplied server; no wildcard/public bind. Local engine must be audited for external network requests before confidential data use.
- No filesystem access inside iframe. No arbitrary paths from messages. Future write adapter uses explicit session scope, snapshot plus revision checks, fails closed; stale drafts remain exportable. No claims of atomic CAS if host only checks mtime.
- Canvas-first compact toolbar, desktop/mobile and fullscreen. Avoid duplicating editor tools.
- Use independent branding; audit upstream and every distribution artifact. Mock tests do not prove actual editor or host behavior.

- P02.1 managed desktop engine: pinned fixed upstream source and explicit first-use terms, bounded safe extraction into user cache, OS-assigned loopback port, distinct host from DSH, exact parent CSP, authenticated local control route only, no automatic fallback. Dispose server and pending downloads on host plugin teardown. Keep external LAN opt-in.
