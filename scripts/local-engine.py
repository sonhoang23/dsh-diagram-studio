"""User-provisioned, checksum-pinned local engine. Never redistribute upstream assets."""
import argparse, hashlib, http.server, json, pathlib, shutil, tempfile, urllib.request, zipfile, stat
ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "engine/manifest.json").read_text())
STORE = ROOT / ".engine" / MANIFEST["version"]
def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()
def install(war):
    STORE.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=STORE.parent) as tmp:
        tmp = pathlib.Path(tmp)
        archive = tmp / "draw.war"
        if war:
            shutil.copyfile(war, archive)
        else:
            with urllib.request.urlopen(MANIFEST["url"], timeout=60) as r, archive.open("wb") as f:
                shutil.copyfileobj(r, f)
        if digest(archive) != MANIFEST["sha256"]:
            raise SystemExit("Checksum mismatch; no files installed.")
        dest = tmp / "web"
        dest.mkdir()
        with zipfile.ZipFile(archive) as z:
            for info in z.infolist():
                p = pathlib.PurePosixPath(info.filename)
                if p.is_absolute() or ".." in p.parts or "\\" in info.filename or ":" in info.filename or stat.S_ISLNK(info.external_attr >> 16):
                    raise SystemExit("Unsafe archive entry")
                if not p.parts or p.parts[0] in ("WEB-INF", "META-INF"):
                    continue
                z.extract(info, dest)
        if not (dest / "index.html").is_file():
            raise SystemExit("Unexpected engine archive layout")
        if STORE.exists():
            raise SystemExit("Engine already installed. Remove it explicitly to reinstall.")
        (dest / ".verified-sha256").write_text(MANIFEST["sha256"])
        dest.rename(STORE)
    print("Installed", STORE)
class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Content-Security-Policy", "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()
    def list_directory(self, path):
        self.send_error(403)
        return None
def serve(port):
    if not (STORE / ".verified-sha256").is_file() or (STORE / ".verified-sha256").read_text() != MANIFEST["sha256"]:
        raise SystemExit("Install verified engine first")
    from functools import partial
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), partial(Handler, directory=str(STORE))) as server:
        print(f"Experimental engine: http://127.0.0.1:{port}/")
        server.serve_forever()
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    ins = sub.add_parser("install")
    ins.add_argument("--war", type=pathlib.Path)
    ins.add_argument("--accept-upstream-terms", action="store_true", required=True)
    srv = sub.add_parser("serve")
    srv.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    if args.command == "install":
        install(args.war)
    else:
        serve(args.port)
