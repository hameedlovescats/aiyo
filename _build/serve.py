# Local preview server for the aiyo! site. Only reachable from this laptop (127.0.0.1).
# Tells the browser never to cache, so every reload shows the latest files.
# Run: python D:\AIYO\_build\serve.py
import functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

handler = functools.partial(NoCache, directory=r'D:\AIYO\site')
ThreadingHTTPServer(('127.0.0.1', 5180), handler).serve_forever()
