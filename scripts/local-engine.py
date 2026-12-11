"""User-provisioned, checksum-pinned local engine. Never redistribute upstream assets."""
import argparse, hashlib, http.server, json, pathlib, shutil, tempfile, urllib.request, zipfile, stat, ssl, ipaddress
from urllib.parse import urlsplit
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
    parent_origin = None
    def end_headers(self):
        self.send_header("Content-Security-Policy", "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'")
        if self.parent_origin:
            self.send_header("Content-Security-Policy", "frame-ancestors " + self.parent_origin)
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()
    def list_directory(self, path):
        self.send_error(403)
        return None
def validate_parent(origin):
    u = urlsplit(origin or '')
    if u.scheme not in ('http', 'https') or not u.hostname or u.username or u.password or u.path or u.query or u.fragment or any(c.isspace() for c in origin) or ';' in origin:
        raise SystemExit('Provide an exact DSH parent origin, e.g. https://192.168.1.10:4443 (no path).')
    return origin

def serve(port, bind, cert, key, parent_origin):
    if not (STORE / ".verified-sha256").is_file() or (STORE / ".verified-sha256").read_text() != MANIFEST["sha256"]:
        raise SystemExit("Install verified engine first")
    ip = ipaddress.IPv4Address(bind)
    lan = ip != ipaddress.IPv4Address("127.0.0.1")
    if lan:
        if not any(ip in ipaddress.IPv4Network(net) for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")):
            raise SystemExit("LAN bind must be an explicit RFC1918 IPv4 address; no public or wildcard bind.")
        if not cert or not key or not parent_origin:
            raise SystemExit("LAN requires trusted TLS cert/key and exact --parent-origin.")
    if bool(cert) != bool(key):
        raise SystemExit("Both cert and key required for TLS.")
    Handler.parent_origin = validate_parent(parent_origin) if parent_origin else None
    from functools import partial
    with http.server.ThreadingHTTPServer((bind, port), partial(Handler, directory=str(STORE))) as server:
        if cert:
            context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            context.minimum_version = ssl.TLSVersion.TLSv1_2
            context.load_cert_chain(certfile=cert, keyfile=key)
            server.socket = context.wrap_socket(server.socket, server_side=True)
        print(f"Experimental engine: {'https' if cert else 'http'}://{bind}:{port}/")
        server.serve_forever()
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    ins = sub.add_parser("install")
    ins.add_argument("--war", type=pathlib.Path)
    ins.add_argument("--accept-upstream-terms", action="store_true", required=True)
    srv = sub.add_parser("serve")
    srv.add_argument("--port", type=int, default=8080)
    srv.add_argument("--bind", default="127.0.0.1")
    srv.add_argument("--cert", type=pathlib.Path)
    srv.add_argument("--key", type=pathlib.Path)
    srv.add_argument("--parent-origin")
    args = parser.parse_args()
    if args.command == "install":
        install(args.war)
    else:
        serve(args.port, args.bind, args.cert, args.key, args.parent_origin)
