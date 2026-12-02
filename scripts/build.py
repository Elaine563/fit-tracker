#!/usr/bin/env python3
"""Assemble the app into www/ (Capacitor's webDir).

- Inlines the JS modules into src/index.html at their /*PLACEHOLDER*/ markers.
- Swaps CDN three.js / Google Fonts for the bundled copies in src/vendor, so the APK works offline.
- Packs the 3D model (+ its recolour mask) into www/human-model.js as base64, loaded on first 3D use.
"""
import base64, pathlib, re, shutil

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

glb = base64.b64encode((SRC / 'models' / 'female.glb').read_bytes()).decode()
mask = base64.b64encode((SRC / 'models' / 'female-regions.png').read_bytes()).decode()
(OUT / 'human-model.js').write_text(f'window.HUMAN_B64="{glb}";window.HUMAN_MASK="data:image/png;base64,{mask}";')

print('www/ built:', sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file()) // 1024, 'KB')
