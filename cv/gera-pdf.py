"""Gera os três PDFs do CV a partir de cv/pt.md, cv/en.md e cv/fr.md.
Uso, na pasta do site: python3 cv/gera-pdf.py   (requer playwright e Google Chrome)"""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=raiz))
threading.Thread(target=srv.serve_forever, daemon=True).start()
rodape = '<div style="width:100%;font:7.5pt Helvetica,Arial,sans-serif;color:#666;padding:0 19mm;text-align:right">Guilherme Olímpio Fagundes · <span class="pageNumber"></span>/<span class="totalPages"></span></div>'
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for l in ('pt', 'en', 'fr'):
        g = b.new_page()
        g.goto(f'http://127.0.0.1:{srv.server_port}/cv.html?lang={l}')
        g.wait_for_selector(f'#cv[data-pronto={l}]')
        g.emulate_media(media='print')
        g.evaluate('document.fonts.ready')
        g.pdf(path=f'{raiz}/cv/Fagundes_CV_{l}.pdf', prefer_css_page_size=True, print_background=True,
              display_header_footer=True, header_template='<span></span>', footer_template=rodape, tagged=True, outline=True)
    b.close()
