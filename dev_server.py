#!/usr/bin/env python3
"""Tarazu dev server: serves web/ with no installs. python dev_server.py [--port 8000] [--no-browser]"""
import argparse, functools, http.server, socketserver, webbrowser, os, json, urllib.request
ap = argparse.ArgumentParser(); ap.add_argument('--port', type=int, default=8000); ap.add_argument('--no-browser', action='store_true'); a = ap.parse_args()
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web')
# optional AI reader, same contract as api/understand.js; keys from the environment or a local .env file
envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
if os.path.exists(envf):
    for line in open(envf, encoding='utf-8'):
        if '=' in line and not line.strip().startswith('#'):
            k, v = line.strip().split('=', 1); os.environ.setdefault(k.strip(), v.strip().strip('"'))
PROMPT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'api', 'understand.js'), encoding='utf-8').read().split('const PROMPT = (text, customers, catalogue) => `')[1].split('`;')[0]
def ai_events(text, customers, catalogue):
    p = PROMPT.replace('${customers.join(\', \') || \'none\'}', ', '.join(customers) or 'none').replace('${catalogue.map(c => `${c.name} ₹${c.price}`).join(\'; \')}', '; '.join(f"{c.get('name')} ₹{c.get('price')}" for c in catalogue)).replace('${text}', text)
    if os.environ.get('GEMINI_API_KEY'):
        try:
            m = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash')
            body = json.dumps({'contents': [{'parts': [{'text': p}]}], 'generationConfig': {'temperature': 0, 'responseMimeType': 'application/json'}}).encode()
            r = urllib.request.urlopen(urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={os.environ["GEMINI_API_KEY"]}', body, {'content-type': 'application/json'}), timeout=9)
            return json.loads(json.load(r)['candidates'][0]['content']['parts'][0]['text']), 'gemini'
        except Exception: pass
    if os.environ.get('GROQ_API_KEY'):
        try:
            body = json.dumps({'model': os.environ.get('GROQ_MODEL', 'llama-3.3-70b-versatile'), 'temperature': 0, 'response_format': {'type': 'json_object'}, 'messages': [{'role': 'user', 'content': p}]}).encode()
            r = urllib.request.urlopen(urllib.request.Request('https://api.groq.com/openai/v1/chat/completions', body, {'content-type': 'application/json', 'authorization': 'Bearer ' + os.environ['GROQ_API_KEY']}), timeout=9)
            return json.loads(json.load(r)['choices'][0]['message']['content']), 'groq'
        except Exception: pass
    return None, None

class H(http.server.SimpleHTTPRequestHandler):
    def _json(self, code, obj):
        b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if self.path.startswith('/api/understand'): return self._json(200, {'ai': bool(os.environ.get('GEMINI_API_KEY') or os.environ.get('GROQ_API_KEY'))})
        return super().do_GET()
    def do_POST(self):
        if not self.path.startswith('/api/understand'): return self._json(404, {'error': 'not found'})
        try: data = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0) or 0)) or b'{}')
        except Exception: return self._json(400, {'error': 'bad json'})
        text = str(data.get('text', ''))[:400]
        if not text.strip(): return self._json(400, {'error': 'Send one khata line.'})
        out, model = ai_events(text, [str(c) for c in data.get('customers', [])][:50], data.get('catalogue', [])[:60])
        if not out or not isinstance(out.get('events'), list): return self._json(503, {'error': 'AI reader unavailable; the rules reader is used.'})
        return self._json(200, {'events': out['events'][:12], 'model': model})
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); self.send_header('X-Content-Type-Options', 'nosniff'); super().end_headers()
socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('', a.port), functools.partial(H, directory=root)) as s:
    url = f'http://localhost:{a.port}'; print(f'Tarazu running at {url}  (Ctrl+C to stop)')
    if not a.no_browser: webbrowser.open(url)
    try: s.serve_forever()
    except KeyboardInterrupt: pass
