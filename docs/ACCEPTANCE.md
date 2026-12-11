# Acceptance checklist (not yet executed)

- Run npm install, npm run check; verify packaged server and client and module-loader registration.
- Standalone: online synthetic editor handshake/load; add shape, connect, multiple pages, save and independent reopen. Check iframe CSP/sandbox and download behavior.
- Forge origin/source/malformed/oversized messages, confirm ignored. Verify no iframe before explicit acknowledgement. Verify sample mode cannot import files.
- Local mode: install approved pinned editor on separate loopback origin; verify load/save/export, offline network trace, external images, sandbox, CSP and no hidden external requests. Never test confidential files before this gate.
- Real DSH: disposable profile, native right tab, switch/reopen, multiple sessions, keyboard, focus, browser reload, unsaved tab closure, desktop and real mobile. Record host versions and screenshots.
- P03: file lifecycle, scoped path, stale writes, missing revision, Windows contention, create collisions, failed write recovery; no bypass or data loss.
- Verify release license and branding. No stable release until all applicable gates pass.
