# DSH Diagram Studio

Independent visual diagram integration for DeepSeek Harness. Standard .drawio XML is authoritative. Not affiliated with draw.io.

**Experimental v0.2.1 source candidate.** Not a stable release. Original editor is provisioned on demand by the integrated Node manager; no upstream engine or assets redistributed. All modes use non-sensitive test data until runtime, licensing and network acceptance.

## Quick start — automatic local engine

Requirements: Node >=24.9, DSH Web >=0.2.2-0 <0.3.0 (target inferred from sister plugins), optional Better Sidebar 0.32.1. No Python needed for the managed desktop workflow.

    git clone https://github.com/sonhoang23/dsh-diagram-studio.git
    cd dsh-diagram-studio
    npm install
    npm run check
    dsh plugin --profile web add .
    dsh plugin --profile web install

Restart DSH Web, hard refresh and open **Diagram Studio** from a local browser (localhost, 127.0.0.1 or [::1]). Select Automatic local engine (default). On first use read and accept upstream evaluation terms and authorize download; acknowledge experimental data restrictions and Start editor. The plugin downloads the pinned WAR, verifies SHA-256, stores it in the user cache and starts a separate loopback server with an OS-assigned port. Subsequent opens reuse the cache, and the server is disposed with the plugin. No manual terminal or fixed port. This workflow is a source candidate until real DSH acceptance.

For remote/mobile DSH, v0.2.1 offers **Test via existing DSH tunnel**, a synthetic-only trial with opaque sandbox, no extra Cloudflare hostname. It does not open or write real workspace files. Until compatibility/security and actual Cloudflare acceptance, use External engine / private LAN and the [explicit setup guide](docs/LOCAL_ENGINE.md). The Python helper remains optional for manual testing; standalone demo still defaults to external engine. Hosted online sample remains synthetic-only, with no automatic fallback.

## Workflows

| Surface | Source candidate behavior |
|---|---|
| Native sidebar | Create diagram, import local file, templates, Mermaid/XML proposal, download XML, PNG, Fit, Focus |
| Native Files | .drawio preview through local editor, read-only or explicit independent copy; no native writes |
| Better Sidebar 0.32.1 | File viewer/action, workspace picker, scoped explicit Save, Save As creates new file |
| Preferences | Language, theme and local endpoint restored; no diagram contents persisted in settings |

Use editor Save for current XML. Save captured draft / Save As / Download XML use last autosave snapshot; ensure edits are committed in editor first. Save As never rebinds original. External edits cause a conflict, preserve draft and reopen manually. Exact Windows temp-file EPERM/EBUSY contention is retried with fresh baseline checks (100/250/500 ms); other errors never retry blindly. No automatic workspace writes. Engine menu handles native export features; PNG button previews a bounded PNG. SVG export via engine menu depends on runtime; no raw SVG inserted into DSH. Import Mermaid stages independent conversion, preserves original source in descriptor metadata when supported; review for loss. AI proposal accepts pasted XML only; no agent tool registration.

Desktop/mobile focus and partial Vietnamese shell are candidates; mobile requires a reachable engine. Loopback is not the PC's address; [explicit private LAN HTTPS setup](docs/LOCAL_ENGINE.md#mobile-on-a-private-lan-explicit-opt-in) is provided for testing. Do not expose the server publicly.

## Development and checks

    npm run check
    npx playwright install chromium
    npm run test:browser

Browser smoke uses a mocked editor on a separate loopback origin; not real draw.io or DSH. CI tests build and dry pack, not stable-release acceptance. Dependency lockfile remains pending.

[Roadmap](docs/ROADMAP.md) · [Master plan](docs/MASTER_PLAN.md) · [Progress](docs/PROGRESS.md) · [Design contract](docs/DESIGN_CONTRACT.md) · [Upstream audit](docs/UPSTREAM.md) · [Local engine](docs/LOCAL_ENGINE.md) · [Acceptance](docs/ACCEPTANCE.md) · [Distribution](docs/DISTRIBUTION.md)

No license to redistribute this candidate or upstream assets is implied by public repository visibility. Review project and upstream licensing before release.
