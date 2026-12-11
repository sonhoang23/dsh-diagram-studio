# DSH Diagram Studio

**P02.4 frontend-only candidate · v0.4.0-beta.0 · not a stable release.** Independent visual diagram editor for DeepSeek Harness, backed by original draw.io source. The file format is standard `.drawio` (mxfile XML). Not affiliated with draw.io.

## Installation

Requirements: Node >=24.9; targeted DSH Web >=0.2.2-0 <0.3.0; [Better Sidebar](https://github.com/omdsh-dev/DSH-better-sidebar) optional for **workspace open/save**. No engine server, Python, standalone port, hostname, reverse proxy or new Cloudflare Tunnel setting.

```bash
git clone https://github.com/sonhoang23/dsh-diagram-studio.git
cd dsh-diagram-studio
npm install
npm run check
npm run test:frontend # after installing Playwright Chromium
dsh plugin --profile web add .
dsh plugin --profile web install
```

Restart DSH Web and hard-refresh the browser. Open the native **Diagram Studio** tab or open a `.drawio` file with Better Sidebar; the editor is bundled in the regular DSH plugin client package and runs as a sandboxed iframe. Select **Open editor**, edit your diagram, then **Save**, **Save As**, or **Download**. The plugin needs no `/diagram-studio/tunnel` route, engine URL or additional Cloudflare configuration. Default new diagrams and native document previews without Better Sidebar can download independent copies, not silently write back. The current workspace writer relies on Better Sidebar's scoped adapter. The renderer includes a compact **Add box** convenience action; other shape/edit operations come from upstream. A truncated upstream integration bundle may omit some palettes/features; not a guaranteed full diagrams.net distribution.

Build obtains exact pinned upstream draw.io `v32.8.3` integrated JS/CSS with cryptographic Git blob checks and generates an editor module during `npm run build`; **this upstream retrieval happens only at build time**. The built distribution includes the editor code and the upstream license. No runtime network download or fallback. To install fully offline, use an already built artifact after inspecting licensing and provenance; rebuilding from scratch needs build-time access to GitHub unless the SHA-verified upstream asset cache is present.

## Safety and workspace behavior

The editor runs inside an **opaque-origin** `srcDoc` iframe with `sandbox="allow-scripts allow-downloads"` and a deny-by-default CSP (no network connections, child frames, external images, objects or forms). A per-session nonce and exact iframe window/origin check establish a one-use MessageChannel. No workspace credentials or direct file-system API enter the editor. XML is validated and bounded, and writes run only through the existing Better Sidebar Workspace Adapter with a revision-guarded re-read. If another application changes the file, saving is refused; the draft remains downloadable. This is a candidate until real DSH host/browser sandbox verification.

### Supported integration

| Surface | Behavior |
| --- | --- |
| Native Diagram Studio | New/imported `.drawio` draft, template, editor, download |
| Native `.drawio` preview | Independent editable copy (never silently modifies original) |
| Better Sidebar file viewer/action | Open original in workspace, explicit Save and Save As with scoped adapter |
| Desktop and mobile | Responsive pane and Focus; Chromium desktop/narrow viewport smoke verified; physical devices pending |

## Verification

```bash
npm install
npm run check
npx playwright install chromium
npm run test:frontend
npm pack --dry-run
```

The P02.4 GitHub Actions CI has passed 36/36 Node tests plus Chromium **real pinned upstream** editor boot, diagram edit/add box, changed XML download and blocked external network requests at 1280×800 and 390×844 viewports. Earlier mock browser tests also pass. **Not yet accepted:** real installed DSH/Cloudflare, iOS Safari/Android touch, actual Better Sidebar workspace save/reopen/stale revision recovery under host conditions, complete upstream asset/license audit, and plugin distribution limits. Do not use confidential files until those checks pass.

Legacy P02.1–P02.3 engine/tunnel files remain in repository history/source solely as a rollback candidate but **are not registered or packaged at runtime**. There is no route patch or automatic server fallback. See [Progress](docs/PROGRESS.md), [Roadmap](docs/ROADMAP.md), [Acceptance](docs/ACCEPTANCE.md), [Design contract](docs/DESIGN_CONTRACT.md), [Upstream](docs/UPSTREAM.md), [Distribution](docs/DISTRIBUTION.md), and [third-party license](THIRD_PARTY_LICENSES/drawio-APACHE-2.0.txt).
