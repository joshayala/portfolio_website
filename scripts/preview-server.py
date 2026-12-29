from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys


DIST = Path(__file__).resolve().parent.parent / "dist"


class PreviewHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        file_path = Path(super().translate_path(path))
        if file_path.exists() or file_path.suffix:
            return str(file_path)

        html_path = file_path.with_suffix(".html")
        return str(html_path if html_path.is_file() else file_path)

    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)

        content = (DIST / "404.html").read_bytes()
        self.send_response(code, message)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
handler = partial(PreviewHandler, directory=str(DIST))
with ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
    print(f"Preview server running at http://127.0.0.1:{port}")
    server.serve_forever()
