#!/usr/bin/env python3
"""Rasterise Natural Earth's land polygons (public domain, naturalearthdata.com, via the
world-atlas TopoJSON) into the Earth mask the globe shader reads: the NORTHERN hemisphere only,
because the sim looks down on the orbital plane and so only ever sees Earth from above its
north pole. Equirectangular, lon -180..180 by lat 90..0, one bit per pixel, run-length coded.

  python3 dev/build-earthmask.py path/to/land-50m.json   ->  src/js/19a-earthmask.js

Format: base64 of a byte stream of run lengths (varint, 7 bits a byte), row by row, each row
starting with a water run (possibly 0) and alternating water/land until it sums to the width."""
import json, sys, base64, pathlib
W, H = 4096, 1024
topo = json.load(open(sys.argv[1]))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a: x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(idx):
    out = []
    for i in idx:
        p = arcs[i] if i >= 0 else arcs[~i][::-1]
        out.extend(p if not out else p[1:])
    return out
rings = []
for g in topo['objects']['land']['geometries']:
    polys = g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]
    for poly in polys:
        for r in poly: rings.append(ring(r))
edges = []
for r in rings:
    seam = []   # the latitudes where this ring steps across the antimeridian
    for (x0, y0), (x1, y1) in zip(r, r[1:] + r[:1]):
        if abs(x1 - x0) > 180:   # a step across the antimeridian: split it at +-180, or its
            xa = 180 if x0 > 0 else -180   # long way round flips every row between its ends
            du = (x1 + (360 if x0 > 0 else -360)) - x0
            if du == 0: parts = [(x0, y0, x0, y1)]           # straight down the seam itself
            else:
                ym = y0 + (y1 - y0) * (xa - x0) / du
                parts = [(x0, y0, xa, ym), (-xa, ym, x1, y1)]; seam.append(ym)
        else: parts = [(x0, y0, x1, y1)]
        for e in parts:
            if e[1] != e[3] and max(e[1], e[3]) > 0: edges.append(e)
    # A ring that wraps (Afro-Eurasia, through Chukotka) is two pieces on the flat map, each
    # open at the map's edge between successive crossings: close both with a seam edge, or
    # every row between those latitudes fills inside out.
    for a, b in zip(seam[::2], seam[1::2]):
        edges += [(-180, a, -180, b), (180, a, 180, b)]
out = bytearray(); land = 0
def varint(n):
    while True:
        b = n & 127; n >>= 7
        out.append(b | (128 if n else 0))
        if not n: return
for row in range(H):
    lat = 90 - (row + 0.5) * 90 / H
    xs = sorted((x0 + (lat - y0) * (x1 - x0) / (y1 - y0) + 180) * W / 360
                for x0, y0, x1, y1 in edges if (y0 <= lat) != (y1 <= lat))
    runs = []; pos = 0
    for a, b in zip(xs[::2], xs[1::2]):
        a = max(pos, min(W, round(a))); b = max(a, min(W, round(b)))
        runs += [a - pos, b - a]; pos = b; land += b - a
    runs.append(W - pos)
    for n in runs: varint(n)
b64 = base64.b64encode(bytes(out)).decode()
dest = pathlib.Path(__file__).resolve().parent.parent / 'src/js/19a-earthmask.js'
dest.write_text('/* The northern hemisphere\'s coastlines, from Natural Earth (public domain) by\n'
  '   dev/build-earthmask.py: a 4096x1024 run-length bitmap the globe shader reads. Do not edit. */\n'
  f'const EARTH_MASK={{w:{W},h:{H},rle:"{b64}"}};\n')
print(f'{len(rings)} rings, land {100*land/(W*H):.1f}% of the north, {len(b64)//1024} KB base64')
