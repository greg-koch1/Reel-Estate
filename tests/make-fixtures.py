# Stand-in map tiles for render.test.js, so the real MapLibre can draw offline: a USGS-topo-like sheet,
# a dark satellite-like texture, a hydro overlay with one creek, an empty tile and a flat terrarium DEM.
# Usage: python3 make-fixtures.py <output folder>   (needs Pillow and NumPy)
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'fixtures')
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(7)
N = 256

# topo: paper, forest tint, brown contours, blue creek
topo = Image.new('RGB', (N, N), (246, 244, 236))
d = ImageDraw.Draw(topo)
for cx, cy, r in [(60, 70, 55), (190, 150, 70), (120, 230, 40)]:
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(214, 232, 202))
yy, xx = np.mgrid[0:N, 0:N]
h = np.sin(xx / 37.0) * 30 + np.cos(yy / 29.0) * 25 + np.sin((xx + yy) / 53.0) * 20
arr = np.array(topo).astype(float)
for lvl in range(-70, 80, 9):
    m = np.abs(h - lvl) < 0.55
    arr[m] = [196, 160, 122] if lvl % 45 else [170, 120, 80]
topo = Image.fromarray(arr.astype('uint8'))
ImageDraw.Draw(topo).line([(0, 200), (80, 170), (150, 185), (256, 140)], fill=(74, 140, 210), width=2)
topo.save(os.path.join(out, 'topo.png'))

# satellite: dark mottled forest and meadows
base = rng.normal(0, 1, (N // 8, N // 8))
img = Image.fromarray(((base - base.min()) / (base.max() - base.min()) * 255).astype('uint8')).resize((N, N), Image.BICUBIC)
v = np.array(img).astype(float) / 255
t = np.clip(v + rng.normal(0, 0.08, (N, N)), 0, 1)[..., None]
sat = np.array([38, 52, 34]) * (1 - t) + np.array([128, 122, 92]) * t
sat[(v > 0.78)] = [176, 170, 150]
Image.fromarray(sat.astype('uint8')).filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(out, 'sat.png'))

# hydro overlay: transparent with a blue stream
hyd = Image.new('RGBA', (N, N), (0, 0, 0, 0))
ImageDraw.Draw(hyd).line([(0, 60), (90, 95), (170, 80), (256, 120)], fill=(40, 120, 220, 255), width=2)
hyd.save(os.path.join(out, 'hydro.png'))
Image.new('RGBA', (N, N), (0, 0, 0, 0)).save(os.path.join(out, 'empty.png'))

# terrarium DEM, flat at 2,500 m: 32768 + 2500 = 35268 = 137 * 256 + 196
Image.new('RGB', (N, N), (137, 196, 0)).save(os.path.join(out, 'dem.png'))
print('fixtures written to', out)
