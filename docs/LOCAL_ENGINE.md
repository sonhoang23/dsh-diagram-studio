# Local engine — experimental user provisioning

Upstream release v32.8.3, draw.war, GitHub release asset SHA-256 recorded in engine/manifest.json. No upstream assets are shipped. Review https://github.com/jgraph/drawio/blob/v32.8.3/README.md and LICENSE and any applicable production/asset terms before provisioning. The plugin is independent; this is a non-production test path, not a redistribution or production license grant.

Python 3.11+:

    python scripts/local-engine.py install --accept-upstream-terms
    python scripts/local-engine.py serve

Or download the exact WAR independently and use install --war PATH --accept-upstream-terms. The installer verifies the digest before extraction, skips server-only directories, rejects traversal/symlinks and refuses replacement. The server binds 127.0.0.1 only; CSP blocks external subresources and requests but is not an OS firewall or guarantee of confidentiality. Static WAR serving may lack server-dependent capabilities. Verify actual editor load, Mermaid conversion, export, CSP errors and no external traffic on your device; no sensitive data until approved. Use the local engine in Diagram Studio with http://127.0.0.1:8080/; do not serve DSH on that origin. HTTPS DSH may require a compatible HTTPS local engine. Mobile loopback means the phone itself; no automatic remote access. For LAN deployment use a separately audited isolated engine; current plugin restricts loopback.

Source: https://github.com/jgraph/drawio/wiki/Self-Hosting, https://github.com/jgraph/drawio/wiki/Embedding, https://www.drawio.com/docs/reference/embed-mode/. Official support statement is hosted-only; wiki documents self-hosting; actual pinned runtime must still be tested. Offline flags do not prove network isolation.

Offline acceptance: test after initial install with external network disabled, browser devtools recording, no service-worker cache assumptions; verify open, edit, save, PNG, multi-page, reload. Check blocked requests; do not weaken CSP simply to make a feature work. No automated WAR download or local server startup in DSH.
