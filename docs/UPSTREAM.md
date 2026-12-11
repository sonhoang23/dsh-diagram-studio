# Upstream and host audit — 2026-12-11

Sources:
- https://github.com/jgraph/drawio (README: Apache-2.0 source; separate icon/stencil/template terms, production/test distinction, trademark limitations; no engine redistribution approved yet).
- https://www.drawio.com/docs/reference/embed-mode/ (official hosted iframe at embed.diagrams.net, proto=json, init -> load, autosave/save/exit, export; local embedding is experimental and must be verified against pinned engine).
- https://github.com/hediet/vscode-drawio (reference integration, no code copied).
- https://github.com/sonhoang23/dsh-mermaid-studio/blob/main/src/client/index.tsx (native slots/sidebarRightTabs registration, optional Better Sidebar).
- https://github.com/sonhoang23/dsh-mermaid-studio/blob/main/scripts/build.mjs (DSH module-loader bundle).
- https://github.com/sonhoang23/dsh-mermaid-studio/blob/main/docs/HOST_API_AUDIT.md (Better Sidebar v0.32.1 at 06d21351a50b60063010c178590fc24ecd76fb74; scoped read/write, mtime check not atomic CAS, exclusive create).
- https://github.com/sonhoang23/dsh-mindmap/blob/main/README.md (native previews read-only, optional direct save).

Target inferred from existing plugins: DSH Web >=0.2.2-0 <0.3.0, Node >=24.9.0, React 18, optional Better Sidebar 0.32.1. Not independently validated on deployed host. Do not register new agent tools or native write APIs on assumption. No upstream code/assets bundled; source license and separate asset/trademark conditions must be reviewed at exact pinned revision before distribution. Use neutral Diagram Studio name.

P02.1 host route evidence: https://github.com/omdsh-dev/DSH-better-sidebar/blob/06d21351a50b60063010c178590fc24ecd76fb74/src/index.ts and src/context-types.ts show ctx.webServer.register, ctx.connection.requestRejection, ctx.effect disposer. Client route URL prefix behavior referenced src/client/host-route-url.ts. This is source evidence for target range, not proof of actual host mounting. No dependency on Better Sidebar at runtime for engine manager.
