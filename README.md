# DSH Diagram Studio

Independent visual diagram integration for DeepSeek Harness. Not affiliated with draw.io. Standard .drawio XML is authoritative.

**Experimental v0.0.1 — source candidate, not a production release.** No bundled engine, workspace access or verified offline support. Online mode is explicitly opt-in and for synthetic diagrams only; local mode requires a separately provisioned loopback editor, also for non-sensitive tests until audited. No automatic external fallback.

## Try standalone

Node >=24.9, npm or pnpm. From a clone:

    npm install
    npm run check
    python -m http.server 4173 --directory demo

Open http://localhost:4173, choose Online sample, acknowledge restrictions, start editor, draw a sample, click editor Save and verify downloaded .drawio. Reopen with an independent editor. Local mode takes an isolated loopback URL and optionally a .drawio file up to 2 MiB. The official embed service is the only officially supported endpoint; loopback integration needs real verification. Never use sensitive data in this candidate.

## Try in DSH (after checks pass)

    dsh plugin --profile web add .
    dsh plugin --profile web install

Restart DSH Web, hard refresh, open Diagram Studio from right-sidebar new-tab menu. DSH >=0.2.2-0 <0.3.0 is inferred from sister plugins. No Better Sidebar required for native tab. Downloads are not workspace saves. Focus covers the web app subject to host stacking. Editor Close warns about draft loss; native host tab closure protection is not verified.

See [roadmap](docs/ROADMAP.md), [master plan](docs/MASTER_PLAN.md), [progress](docs/PROGRESS.md), [design contract](docs/DESIGN_CONTRACT.md), [upstream audit](docs/UPSTREAM.md) and [acceptance](docs/ACCEPTANCE.md). No upstream assets bundled; engine licensing and local serving remain release gates.
