"""Petit serveur pour essayer NZR Planning sur cet ordinateur : python outils/serveur.py"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class Serveur(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript',
        '.webmanifest': 'application/manifest+json',
        '.woff2': 'font/woff2',
        '.svg': 'image/svg+xml',
        '.json': 'application/json',
    }

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *args):
        pass


os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
print(f'NZR Planning : http://localhost:{port}', flush=True)
ThreadingHTTPServer(('127.0.0.1', port), Serveur).serve_forever()
