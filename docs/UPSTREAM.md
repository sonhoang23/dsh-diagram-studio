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

## P02.4 reproducible frontend source

- Tag: jgraph/drawio v32.8.3.
- `src/main/webapp/js/integrate.min.js` git blob SHA-1 `45c17d64f7bcce55e2f0225aef48b934dff44ae3` (22,234,382 bytes).
- `src/main/webapp/styles/grapheditor.css` git blob `44144a1140d650de1885329173469df6adb38aa6`.
- `src/main/webapp/mxgraph/css/common.css` git blob `0932d7eb8bffff4059aaf7653a6ade1ecf62b016`.
- Original upstream LICENSE blob `f49a4e16e68b128803cc2dcea614603632b04eac`; reproduced in `THIRD_PARTY_LICENSES/drawio-APACHE-2.0.txt`.
- Build-time source retrieval is digest-checked, not a client-side/CDN fallback. Generated files are ignored from source control, but output client bundle redistributes upstream code; retain notices and review restricted icons/templates/stencils and other third-party terms before release.
- Official guide: https://github.com/jgraph/drawio/wiki/Embedding and https://github.com/jgraph/drawio/wiki/Code-Map. Integration bundle is not identical to the complete static webapp; verify menu and shape functionality rather than assuming parity.
- DSH has no Atlassian connection. README explicitly disallows unauthorized use of source/asset types in Atlassian ecosystems and restricts draw.io trademark branding. Name/icon remain Diagram Studio.
