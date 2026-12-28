# python3 studio/encode.py <folder of PNGs>   PNG renders to WebP at the sizes the page asks for.
# Pixels darker or brighter than all eight neighbours are leftover path-tracing noise on edges: they take the local median.
import sys, os, re, glob
import numpy as np
from PIL import Image, ImageFilter
src = sys.argv[1]; here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
def clean(im):
    for t in (10, 14):
        a = np.asarray(im).astype(int); L = a.sum(2) / 3.0; P = np.pad(L, 1, mode='edge'); N = np.stack([P[1 + j:P.shape[0] - 1 + j, 1 + i:P.shape[1] - 1 + i] for j in (-1, 0, 1) for i in (-1, 0, 1) if i or j]); S = np.sort(N, 0)
        bad = (L < S[1] - t) | (L > S[6] + t); m = np.asarray(im.filter(ImageFilter.MedianFilter(3))); a[bad] = m[bad]; im = Image.fromarray(a.astype('uint8'))
    return im
for f in sorted(glob.glob(src + '/*.png')):
    b, n = re.match(r'(\w+?)-(.+)\.png', os.path.basename(f)).groups(); o = lambda s: os.path.join(here, b, s); t = o(n[:-2] + '-1600.webp' if n.endswith('-0') and not n.startswith('cut') else n + '.webp')
    if os.path.exists(t) and os.path.getmtime(t) > os.path.getmtime(f): continue
    im = clean(Image.open(f).convert('RGB'))
    if n.endswith('-0') and not n.startswith('cut'): im.save(t, quality=80, method=6); im.resize((800, 500), Image.LANCZOS).save(o(n[:-2] + '-800.webp'), quality=76, method=6)
    else: im.save(t, quality=82 if n.startswith('cut') else 78, method=6)
