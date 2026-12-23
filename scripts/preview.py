"""Serve the self-contained web build. No dependencies or directory listing."""
from argparse import ArgumentParser
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
from pathlib import Path
import socket
import webbrowser
from threading import Thread
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
ASSETS = {
    "index.html": "text/html; charset=utf-8",
    "manifest.webmanifest": "application/manifest+json",
    "sw.js": "text/javascript; charset=utf-8",
    **{f"icon-{n}.png": "image/png" for n in [48, 72, 96, 144, 192, 512]},
}


def private_address(value):
    address = IPv4Address(value)
    return any(address in IPv4Network(net) for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"))


def lan_address():
    # Ask the OS for the default interface without sending packets. Avoid
    # exposing the build on VPNs, public IPs or all interfaces by default.
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
            probe.connect(("192.0.2.1", 9))
            ip = probe.getsockname()[0]
            if private_address(ip):
                return ip
    except OSError:
        pass
    choices = [a for a in socket.gethostbyname_ex(socket.gethostname())[2] if private_address(a)]
    if len(choices) == 1:
        return choices[0]
    raise ValueError("请连接 Wi-Fi，或用 --lan 指定本机的局域网 IPv4 地址。")


def join_page(url):
    # QR encoding is optional and local. Never share a private address with
    # an online QR service. A plain link is enough on machines without OpenCV.
    qr = ""
    try:
        import cv2
        code = cv2.QRCodeEncoder_create().encode(url)
        size = len(code) + 8
        path = "".join(f"M{x+4} {y+4}h1v1h-1z" for y, row in enumerate(code)
                       for x, pixel in enumerate(row) if pixel == 0)
        qr = (f'<svg viewBox="0 0 {size} {size}" shape-rendering="crispEdges" '
              f'role="img" aria-label="试玩二维码"><path d="{path}"/></svg>')
    except (ImportError, AttributeError):
        pass
    return f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>再捏一颗 · 手机试玩</title>
<style>
 body{{margin:8vh auto;max-width:420px;text-align:center;background:#f5e3ca;color:#492914;font:16px/1.8 system-ui}}
 h1{{font:900 34px "Songti SC",SimSun,serif;margin-bottom:.3em}}
 svg{{display:block;margin:20px auto;width:252px;background:#fff;border-radius:14px;box-shadow:0 5px 24px #77341619}}
 a{{display:inline-block;padding:8px 24px;border-radius:30px;color:white;background:#16564d;text-decoration:none}}
 small{{display:block;margin-top:2em}}
</style><h1>再捏一颗</h1>
<p>手机和电脑连到同一 Wi-Fi<br>用手机{"扫码或" if qr else ""}在浏览器打开下方地址</p>
{qr}<a href="{url}">{url}</a>
<p>轻点听脆响，按住揉开。换一颗再试试。</p>
<small>关闭试玩命令窗口即可停止分享。<br>局域网 HTTP 仅供试玩，倾斜感应和离线安装需要 HTTPS。</small></html>""".encode("utf-8")


class Player(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.send_asset(False)

    def do_GET(self):
        self.send_asset(True)

    def send_asset(self, body):
        path = urlsplit(self.path).path
        filename = path[1:] or "index.html"
        if (filename == "_join" and getattr(self.server, "join", None)
                and self.client_address[0] == self.server.server_address[0]):
            data = self.server.join
            mime = ASSETS["index.html"]
        elif filename in ASSETS:
            try:
                data = (DIST / filename).read_bytes()
                mime = ASSETS[filename]
            except OSError:
                return self.send_error(404)
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if body:
            try:
                self.wfile.write(data)
            except (BrokenPipeError, ConnectionResetError):
                pass

    def log_message(self, *args):
        pass


@contextmanager
def preview(url=None):
    """Use a local ephemeral port in tests unless a deployment URL was supplied."""
    if url:
        yield url
        return
    with ThreadingHTTPServer(("127.0.0.1", 0), Player) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--lan", nargs="?", const="auto", metavar="IP",
                        help="Serve on one private LAN interface, optionally specify its IPv4 address")
    parser.add_argument("--show", action="store_true", help="Open phone instructions in your desktop browser")
    parser.add_argument("--port", type=int, default=8780)
    args = parser.parse_args()
    address = "127.0.0.1"
    if args.lan:
        try:
            address = lan_address() if args.lan == "auto" else args.lan
            if not private_address(address):
                parser.error("Please choose a private IPv4 address.")
        except (ValueError, OSError) as error:
            parser.error(str(error))
    with ThreadingHTTPServer((address, args.port), Player) as server:
        url = f"http://{address}:{server.server_port}/"
        print(url, flush=True)
        if args.show:
            server.join = join_page(url)
            webbrowser.open(url + "_join")
        print("Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
