# Local engine — experimental user provisioning

Upstream release v32.8.3, draw.war, GitHub release asset SHA-256 recorded in engine/manifest.json. No upstream assets are shipped. Review https://github.com/jgraph/drawio/blob/v32.8.3/README.md and LICENSE and any applicable production/asset terms before provisioning. The plugin is independent; this is a non-production test path, not a redistribution or production license grant.

Python 3.11+:

    python scripts/local-engine.py install --accept-upstream-terms
    python scripts/local-engine.py serve

Or download the exact WAR independently and use install --war PATH --accept-upstream-terms. The installer verifies the digest before extraction, skips server-only directories, rejects traversal/symlinks and refuses replacement. The server binds 127.0.0.1 only; CSP blocks external subresources and requests but is not an OS firewall or guarantee of confidentiality. Static WAR serving may lack server-dependent capabilities. Verify actual editor load, Mermaid conversion, export, CSP errors and no external traffic on your device; no sensitive data until approved. Use the local engine in Diagram Studio with http://127.0.0.1:8080/; do not serve DSH on that origin. HTTPS DSH may require a compatible HTTPS local engine. Mobile loopback means the phone itself; no automatic remote access. Optional private LAN HTTPS configuration below.

Source: https://github.com/jgraph/drawio/wiki/Self-Hosting, https://github.com/jgraph/drawio/wiki/Embedding, https://www.drawio.com/docs/reference/embed-mode/. Official support statement is hosted-only; wiki documents self-hosting; actual pinned runtime must still be tested. Offline flags do not prove network isolation.

Offline acceptance: test after initial install with external network disabled, browser devtools recording, no service-worker cache assumptions; verify open, edit, save, PNG, multi-page, reload. Check blocked requests; do not weaken CSP simply to make a feature work. No automated WAR download or local server startup in DSH.

## Mobile on a private LAN (explicit opt-in)

Default remains 127.0.0.1. The candidate permits literal RFC1918 IPv4 addresses over HTTPS only. Obtain a certificate with the engine IP in its SAN and trust its CA on each device. Keep the key private; never commit it. Do not bypass TLS warnings. Configure the exact DSH parent origin (no trailing slash). Example addresses only:

    python scripts/local-engine.py serve --bind 192.168.1.10 --port 8443 --cert engine-cert.pem --key engine-key.pem --parent-origin https://192.168.1.10:4443

Use https://192.168.1.10:8443/ in Studio on the phone. Only allow authorized LAN clients through your firewall; no router forwarding or public exposure. HTTPS is required, no wildcard/public bind. CSP frame-ancestors limits embedding to the configured DSH origin; it is not a substitute for network access control. Verify certificate, DSH CSP, private-network browser permissions, mobile interaction and no external requests. Local test only until acceptance.

## Separate synthetic real-engine check

After provisioning and starting the engine, build the demo, install Playwright Chromium and run `node scripts/real-engine-smoke.mjs`. This uses a synthetic template, real isolated engine init/load, captured XML download and real PNG export. Browser routes abort external origins, diagnostics are recorded. The separate GitHub evaluation workflow downloads the public upstream evaluation WAR only in an ephemeral runner; only synthetic screenshots and diagnostic messages are retained, no upstream assets uploaded. This is not a real DSH test, legal approval, or proof of OS-level offline isolation.
