#!/usr/bin/env python3
"""Take phone and desktop screenshots of pages and report design drift.

  python3 .agents/skills/beiling-design/scripts/look.py / /price/        # from the repo root
  python3 .agents/skills/beiling-design/scripts/look.py --out /tmp/shots /mortgage-protection/

Needs Python playwright and Chrome (or: python3 -m playwright install chromium). Serves the repo locally and blocks
every other address, so it never touches the live site, analytics or intake.
"""
import argparse, functools, http.server, json, pathlib, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[4]
SIZES = {'phone390': (390, 844), 'phone430': (430, 932), 'desktop': (1280, 800)}
MEASURE = r"""() => {
  const G = getComputedStyle, seen = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && G(e).visibility !== 'hidden'; };
  const all = [...document.querySelectorAll('body *')].filter(seen), text = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()));
  const uniq = a => [...new Set(a)], name = e => (e.innerText || e.getAttribute('aria-label') || e.name || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  const solid = e => G(e).backgroundColor !== 'rgba(0, 0, 0, 0)' || G(e).backgroundImage !== 'none' || parseFloat(G(e).borderTopWidth) > 0;
  const buttons = all.filter(e => e.matches('button,a[href],input[type=submit]') && solid(e) && e.offsetHeight >= 40 && e.offsetHeight <= 80);
  return {
    height: document.documentElement.scrollHeight, screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
    sidewaysScroll: document.documentElement.scrollWidth > innerWidth + 1,
    fonts: uniq(text.map(e => G(e).fontFamily.split(',')[0].replace(/"/g, ''))),
    textSizes: uniq(text.map(e => Math.round(parseFloat(G(e).fontSize) * 10) / 10)).sort((a, b) => a - b),
    buttonCorners: uniq(buttons.map(e => G(e).borderRadius)),
    smallText: uniq(text.filter(e => parseFloat(G(e).fontSize) < 14).map(name)).slice(0, 8),
    zoomingFields: all.filter(e => e.matches('input:not([type=hidden],[type=radio],[type=checkbox],[type=range]),select,textarea') && parseFloat(G(e).fontSize) < 16).map(name).slice(0, 8),
    smallTargets: uniq(all.filter(e => e.matches('button,a[href],summary') && G(e).display !== 'inline' && (e.offsetHeight < 44 || e.offsetWidth < 44)).map(e => name(e) + ' ' + e.offsetWidth + 'x' + e.offsetHeight)).slice(0, 12)
  };
}"""

def whole(g, h, file):
    # Stitch the page screen by screen, because sections that replay on scroll are empty in an ordinary full-page picture.
    try: from PIL import Image
    except ImportError: return g.screenshot(path=str(file), full_page=True, scale='css')
    import io
    total = g.evaluate('document.documentElement.scrollHeight'); tiles = []; y = 0
    while y < total:
        g.evaluate('y => scrollTo({top: y, behavior: "instant"})', y); g.wait_for_timeout(700)
        tiles.append((g.evaluate('scrollY'), Image.open(io.BytesIO(g.screenshot(scale='css'))).convert('RGB'))); y += h
    page = Image.new('RGB', (tiles[0][1].width, total), 'white')
    for top, tile in tiles: page.paste(tile, (0, round(top)))
    page.save(file); g.evaluate('scrollTo({top: 0, behavior: "instant"})')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('paths', nargs='+'); ap.add_argument('--out', default='/tmp/beiling-shots'); a = ap.parse_args()
    out = pathlib.Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True)
    if ROOT in out.parents: sys.exit('Keep screenshots outside the repo: it is public.')
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_port}'
    bad = False
    with sync_playwright() as p:
        try: b = p.chromium.launch(channel='chrome')
        except Exception: b = p.chromium.launch()
        for path in a.paths:
            for label, (w, h) in SIZES.items():
                for motion in ('no-preference', 'reduce'):
                    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 700 else 1, is_mobile=w < 700, has_touch=w < 700, reduced_motion=motion)
                    c.route('**/*', lambda r: r.continue_() if r.request.url.startswith((base, 'data:', 'blob:')) else r.abort())
                    g = c.new_page(); errors = []; g.on('pageerror', lambda e: errors.append(str(e)[:200]))
                    res = g.goto(base + path, wait_until='load')
                    if not res or not res.ok: sys.exit(f'{path} did not load ({res and res.status})')
                    g.wait_for_timeout(1500); name = (path.strip('/.').replace('/', '-').replace('.html', '') or 'home') + f'-{label}' + ('-reduced' if motion == 'reduce' else '')
                    g.screenshot(path=str(out / f'{name}.png'))
                    if motion == 'reduce':
                        whole(g, h, out / f'{name}-full.png')
                        m = g.evaluate(MEASURE); print(f'\n{path} {label}\n' + json.dumps(m, ensure_ascii=False, indent=1)); bad |= m['sidewaysScroll'] or bool(m['zoomingFields'])
                    if errors: print(path, label, motion, 'SCRIPT ERRORS', errors); bad = True
                    c.close()
        b.close()
    print(f'\nScreenshots: {out}'); sys.exit(1 if bad else 0)
main()
