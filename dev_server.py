#!/usr/bin/env python3
"""Tarazu dev server: serves web/ with no installs. python dev_server.py [--port 8000] [--no-browser]"""
import argparse, functools, http.server, socketserver, webbrowser, os
ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=8000); ap.add_argument('--no-browser', action='store_true'); a = ap.parse_args()
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); self.send_header('X-Content-Type-Options', 'nosniff'); super().end_headers()
socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('', a.port), functools.partial(H, directory=root)) as s:
    url = f'http://localhost:{a.port}'; print(f'Tarazu running at {url}  (Ctrl+C to stop)')
    if not a.no_browser: webbrowser.open(url)
    try: s.serve_forever()
    except KeyboardInterrupt: pass
