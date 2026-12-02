#!/usr/bin/env python3
"""Assemble the app into www/ (Capacitor's webDir).

- Inlines the JS modules into src/index.html at their /*PLACEHOLDER*/ markers.
- Swaps CDN three.js / Google Fonts for the bundled copies in src/vendor, so the APK works offline.
- Packs the 3D model (+ its recolour mask) into www/human-model.js as base64, loaded on first 3D use.
"""
import base64, hashlib, json, pathlib, re, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'src', ROOT / 'www'
JS = SRC / 'js'

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()

html = (SRC / 'index.html').read_text(encoding='utf-8')
app = '\n'.join((JS / f).read_text(encoding='utf-8') for f in ['ui.js', 'data.js', 'main.js', 'viewer3d.js', 'init.js'])
for marker, body in [('/*RIG*/', (JS / 'rig.js').read_text(encoding='utf-8')),
                     ('/*RETARGET*/', (JS / 'retarget.js').read_text(encoding='utf-8')),
                     ('/*MUSCLES*/', (JS / 'muscles.js').read_text(encoding='utf-8')),
                     ('/*APP*/', app)]:
    assert marker in html, marker
    html = html.replace(marker, body)

# offline: local three.js + Inter, no Google Fonts (Android ships Noto CJK for Chinese)
html = re.sub(r'<link rel="preconnect"[^>]*>\s*', '', html)
html = re.sub(r'<link href="https://fonts\.googleapis\.com[^>]*>', '<style>' + ''.join(
    f"@font-face{{font-family:'Inter';font-style:normal;font-weight:{w};font-display:swap;src:url(vendor/fonts/inter-latin-{w}-normal.woff2) format('woff2')}}"
    for w in (200, 300, 400, 500, 600, 700)) + '</style>', html)
html = html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'vendor/three.min.js')
html = html.replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', 'vendor/GLTFLoader.js')
assert 'cdnjs' not in html and 'jsdelivr' not in html and 'fonts.googleapis' not in html
(OUT / 'index.html').write_text(html, encoding='utf-8')

shutil.copytree(SRC / 'assets', OUT / 'assets')
shutil.copytree(SRC / 'vendor', OUT / 'vendor')

raw = (SRC / 'models' / 'simple.glb').read_bytes()
model_js = f'human-model.{hashlib.sha1(raw).hexdigest()[:8]}.js'   # versioned so an old page can never load a newer model
(OUT / model_js).write_text('window.HUMAN_B64="' + base64.b64encode(raw).decode() + '";')
html = html.replace("'human-model.js'", repr(model_js))
(OUT / 'index.html').write_text(html, encoding='utf-8')

# ---------- installable web app (iPhone "Add to Home Screen", Android Chrome install) ----------
shutil.copytree(SRC / 'icons', OUT / 'icons')  # made by scripts/make_icons.py (same mark as the Android launcher icon)
(OUT / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Fit Tracker', 'short_name': 'Fit Tracker', 'start_url': './index.html', 'scope': './',
    'display': 'standalone', 'orientation': 'portrait', 'background_color': '#E8EDF3', 'theme_color': '#E8EDF3',
    'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
              {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
              {'src': 'icons/icon-512-maskable.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, indent=1))
head = ('<link rel="manifest" href="manifest.webmanifest">'
        '<link rel="apple-touch-icon" href="icons/icon-180.png">'
        '<meta name="apple-mobile-web-app-capable" content="yes">'
        '<meta name="mobile-web-app-capable" content="yes">'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">'
        '<meta name="apple-mobile-web-app-title" content="Fit Tracker">'
        '<meta name="theme-color" content="#E8EDF3">')
# offline: a service worker pre-caches every file; its version changes whenever any file changes
files = sorted(str(f.relative_to(OUT)).replace('\\', '/') for f in OUT.rglob('*') if f.is_file() and f.name != 'index.html')
digest = hashlib.sha1(html.encode() + b''.join((OUT / f).read_bytes() for f in files)).hexdigest()[:10]
import datetime
version = datetime.datetime.now(datetime.timezone.utc).strftime('%Y.%m.%d-') + digest[:6]
html = html.replace('<head>', f'<head><script>window.APP_VERSION={json.dumps(version)};</script>', 1)
(OUT / 'sw.js').write_text(f'''const CACHE = 'fit-{digest}';
const FILES = {json.dumps(['./', 'index.html'] + files)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{ if (e.request.method !== 'GET') return;
  // the page itself: network first (so updates show up immediately), cached copy when offline
  if (e.request.mode === 'navigate') {{ e.respondWith(fetch(e.request).then(r => {{ const c = r.clone(); caches.open(CACHE).then(k => k.put('index.html', c)); return r; }}).catch(() => caches.match('index.html'))); return; }}
  e.respondWith(caches.match(e.request, {{ignoreSearch: true}}).then(r => r || fetch(e.request))); }});
''')
sw = ("<script>if('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor){"
      "const had=!!navigator.serviceWorker.controller;let done=false;"
      "navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload();}});"  # new version took over: reload once so page + files match
      "navigator.serviceWorker.register('sw.js').catch(()=>{});}</script>")
html = html.replace('</head>', head + '</head>', 1).replace('</body>', sw + '</body>', 1)
(OUT / 'index.html').write_text(html, encoding='utf-8')

print('www/ built:', sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file()) // 1024, 'KB')
