#!/usr/bin/env python3
"""Region metrics for the judge's contact sheet: per-area hue/tonal mix, edge density and text ink.

The judge sees the cover at 768x432 and the rest at 256x144, so every number here is measured at
that size, not at 1280x720. Prints one line per region and flags the weak ones.
"""
import sys
from PIL import Image

COVER = (768, 432)


def load(path):
    return Image.open(path).convert('RGB')


def hue_name(r, g, b):
    mx, mn = max(r, g, b), min(r, g, b)
    if mx - mn < 22:
        return 'grey'
    if g >= r and g >= b:
        return 'green'
    if r > g > b:
        return 'amber' if g > r * 0.62 else 'red'
    if b >= g >= r:
        return 'blue'
    if r > b > g:
        return 'magenta'
    return 'other'


def region(im, box, label):
    c = im.crop(box)
    px = list(c.getdata())
    n = len(px)
    lum = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px]
    lum_sorted = sorted(lum)
    p05 = lum_sorted[int(n * 0.05)]
    p50 = lum_sorted[n // 2]
    p95 = lum_sorted[int(n * 0.95)]
    buckets = [0] * 5
    for value in lum:
        buckets[min(4, int(value // 51))] += 1
    hues = {}
    for r, g, b in px:
        h = hue_name(r, g, b)
        hues[h] = hues.get(h, 0) + 1
    top = sorted(hues.items(), key=lambda kv: -kv[1])[:3]
    w, h = c.size
    gray = c.convert('L')
    gp = list(gray.getdata())
    edges = sum(1 for y in range(1, h - 1) for x in range(1, w - 1) if abs(gp[y * w + x] - gp[y * w + x - 1]) > 40)
    print(f'{label:16s} p05/p50/p95 {p05:5.0f}/{p50:5.0f}/{p95:5.0f}  buckets {[round(b / n * 100) for b in buckets]}'
          f'  hues {[(k, round(v / n * 100)) for k, v in top]}  edges {round(edges / (w * h) * 1000, 1)}/kpx')
    return p05, p50, p95, edges


def ink(im, box, label, dark=True):
    c = im.crop(box).convert('L')
    px = list(c.getdata())
    n = len(px)
    hits = sum(1 for v in px if (v < 90 if dark else v > 170))
    print(f'{label:16s} ink {hits / n:.1%} of the box')
    return hits / n


def main():
    cover = load(sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots/cover.png').resize(COVER, Image.LANCZOS)
    cells = sys.argv[2:]
    # regions of the cover, in the judge's 768x432 space
    regions = {
        'sky': (0, 0, 768, 60),
        'cottage': (18, 55, 210, 175),
        'beds_top': (215, 115, 700, 215),
        'beds_mid': (215, 200, 700, 290),
        'beds_low': (215, 285, 700, 340),
        'path': (140, 150, 215, 350),
        'stall': (630, 110, 768, 220),
        'hud_top': (0, 0, 768, 56),
        'hud_almanac': (268, 4, 505, 52),
        'hud_bottom': (0, 358, 768, 432),
        'seed_pouch': (10, 362, 234, 428),
        'tool': (240, 362, 386, 428),
        'basket': (392, 362, 574, 428),
        'daily': (580, 362, 758, 428),
    }
    for label, box in regions.items():
        region(cover, box, label)
    print()
    ink(cover, (268, 8, 505, 50), 'almanac text')
    ink(cover, (14, 366, 230, 424), 'pouch text')
    ink(cover, (394, 366, 570, 424), 'basket text')
    for path in cells:
        im = load(path).resize((256, 144), Image.LANCZOS)
        region(im, (0, 0, 256, 144), f'cell {path.split("/")[-1]}')


if __name__ == '__main__':
    main()
