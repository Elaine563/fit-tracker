"""Draw the app icon (white F mark + ember bar on ink) and the splash screens into android/app/src/main/res."""
from PIL import Image, ImageDraw
import pathlib
RES = pathlib.Path(__file__).resolve().parent.parent / 'android/app/src/main/res'
INK, EMBER, BG = (28, 36, 48), (255, 106, 43), (232, 237, 243)
F = [(2,32),(16,2),(42,2),(38,11),(22,11),(19,17),(34,17),(30,26),(15,26),(12,32)]
def mark(d, cx, cy, w, color):
    s = w / 44; ox, oy = cx - 22*s, cy - 17*s
    d.polygon([(ox+x*s, oy+y*s) for x, y in F], fill=color)
    d.rounded_rectangle([ox+30*s, oy+30*s, ox+44*s, oy+34*s], radius=2*s, fill=EMBER)
def icon(px, fg_only=False, round_=False, ios=False, maskable=False):
    S = px * 4; im = Image.new('RGBA', (S, S), (0,0,0,0)); d = ImageDraw.Draw(im)
    if not fg_only:
        if round_: d.ellipse([0, 0, S-1, S-1], fill=INK)
        elif ios or maskable: d.rectangle([0, 0, S-1, S-1], fill=INK)  # iOS / maskable icons get their corners cut by the system
        else: d.rounded_rectangle([0, 0, S-1, S-1], radius=S*0.22, fill=INK)
    mark(d, S/2, S/2, S*(0.36 if fg_only else 0.44 if maskable else 0.56), (255,255,255))
    return im.resize((px, px), Image.LANCZOS)
if __name__ == '__main__':
  for dens, base in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
      p = RES / f'mipmap-{dens}'
      icon(base).save(p / 'ic_launcher.png'); icon(base, round_=True).save(p / 'ic_launcher_round.png')
      icon(int(base*108/48), fg_only=True).save(p / 'ic_launcher_foreground.png')
  (RES / 'values/ic_launcher_background.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1C2430</color>\n</resources>\n')
  for f in RES.glob('drawable*/splash.png'):
      w, h = Image.open(f).size; im = Image.new('RGB', (w, h), BG); d = ImageDraw.Draw(im)
      mark(d, w/2, h/2, min(w, h)*0.18, INK); im.save(f)
  WEB = RES.parents[3] / 'src/icons'; WEB.mkdir(exist_ok=True)
  for px in (180, 192, 512): icon(px, ios=(px == 180)).save(WEB / f'icon-{px}.png')
  icon(512, maskable=True).save(WEB / 'icon-512-maskable.png')
  print('icons + splash written')
