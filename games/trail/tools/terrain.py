"""Pass 2: build the terrain heightfield + landcover rasters for the main Hawaiian islands.
Usage: python3 tools/terrain.py Elevation_Ranges__ft_.geojson
Heights are interpolated between the 500 ft elevation-band polygons (distance to the band below vs above),
summits are lifted to OSM peak elevations, then erosion ridges and stream valleys add detail."""
import sys, pickle, time, math, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
Image.MAX_IMAGE_PIXELS = None
t0 = time.time()
d = pickle.load(open('work/hi.pkl', 'rb'))

X0, Y0, TILE, NTX, NTY = -300000.0, -196000.0, 4000.0, 148, 97
CELL = 62.5; NX, NY = NTX * 64, NTY * 64          # height grid cells (corner samples NX+1 x NY+1)
LCC = 31.25; LX, LY = NTX * 128, NTY * 128         # landcover raster
Y1 = Y0 + NTY * TILE

def log(*a): print(f'[{time.time()-t0:6.1f}s]', *a, flush=True)

# ---------- coastline rings ----------
segs = [c for c in d['coast'] if len(c) > 1]
key = lambda p: (round(p[0], 1), round(p[1], 1))
start = {}
for i, c in enumerate(segs): start.setdefault(key(c[0]), []).append(i)
used = [False] * len(segs); rings = []; open_n = 0
for i in range(len(segs)):
    if used[i]: continue
    used[i] = True; ring = [segs[i]]; k0 = key(segs[i][0]); cur = key(segs[i][-1])
    while cur != k0:
        nxt = [j for j in start.get(cur, []) if not used[j]]
        if not nxt: break
        j = nxt[0]; used[j] = True; ring.append(segs[j][1:]); cur = key(segs[j][-1])
    r = np.concatenate(ring)
    if cur == k0: rings.append(r)
    else: open_n += 1
log('coast rings', len(rings), 'open', open_n)

def to_px(c, cell, rows):
    return np.stack([(c[:, 0] - X0) / cell, rows - (c[:, 1] - Y0) / cell], 1)

def raster_polys(polys, cell, w, h, mode='L'):
    im = Image.new(mode, (w, h), 0); dr = ImageDraw.Draw(im)
    for val, c in polys:
        p = to_px(c, cell, h)
        if len(p) >= 3: dr.polygon([tuple(q) for q in p.tolist()], fill=val)
    return im

# land mask at landcover resolution (rows north->south)
inside = [r for r in rings if (r[:, 0].min() > X0 and r[:, 0].max() < X0 + NTX * TILE and r[:, 1].min() > Y0 and r[:, 1].max() < Y1)]
log('rings in world', len(inside))
mask_im = raster_polys([(1, r) for r in inside], LCC, LX, LY)
mask31 = np.asarray(mask_im, dtype=np.uint8)[::-1].copy()        # flip: row 0 = south
del mask_im
log('mask31', mask31.mean())

# ---------- OSM landcover classes ----------
CLS = {'forest': 20, 'scrub': 3, 'grass': 4, 'park': 16, 'sand': 10, 'rock': 9, 'lava': 8, 'water': 12, 'wetland': 11,
       'farm': 13, 'orchard': 14, 'urban': 15}
ORDER = ['forest', 'scrub', 'grass', 'farm', 'orchard', 'urban', 'park', 'wetland', 'rock', 'lava', 'sand', 'water']
im = Image.new('L', (LX, LY), 0); dr = ImageDraw.Draw(im)
def area(c): return 0.5 * abs(np.dot(c[:, 0], np.roll(c[:, 1], 1)) - np.dot(c[:, 1], np.roll(c[:, 0], 1)))
items = []
for cls, outer, inner in d['lc']:
    for o in outer:
        if len(o) >= 3: items.append((ORDER.index(cls), -area(o), CLS[cls], o, inner))
items.sort(key=lambda t: (t[0], t[1]))
for _, _, val, o, inner in items:
    p = to_px(o, LCC, LY)
    if p[:, 0].max() < 0 or p[:, 0].min() > LX: continue
    dr.polygon([tuple(q) for q in p.tolist()], fill=val)
    for hole in inner:
        if len(hole) >= 3: dr.polygon([tuple(q) for q in to_px(hole, LCC, LY).tolist()], fill=0)
osm31 = np.asarray(im, dtype=np.uint8)[::-1].copy(); del im, dr
log('osm landcover px', (osm31 > 0).mean())

# ---------- height grid ----------
land = mask31.reshape(NY, 2, NX, 2).mean((1, 3)) >= 0.5          # 62.5 m cell centres
Dl = ndimage.distance_transform_edt(land).astype(np.float32) * CELL
Ds = ndimage.distance_transform_edt(~land).astype(np.float32) * CELL
log('distance fields')

BANDS = sys.argv[1] if len(sys.argv) > 1 else None
import json
LAT0, LON0 = 20.6, -157.5
KX = 111320.0 * math.cos(math.radians(LAT0)); KY = 110574.0
FT = 0.3048
bd = json.load(open(BANDS))
polys = []
for f in bd['features']:
    g_ = f['geometry']; lo = f['properties']['lowelev']; hi = f['properties']['highelev']
    rings_list = g_['coordinates'] if g_['type'] == 'Polygon' else [r for p in g_['coordinates'] for r in [p]]
    if g_['type'] == 'Polygon': rings_list = [g_['coordinates']]
    for poly in rings_list:
        rr = [np.array(r, float) for r in poly]
        rr = [np.stack([(r[:, 0] - LON0) * KX, (r[:, 1] - LAT0) * KY], 1) for r in rr]
        polys.append((lo, hi, rr))
polys.sort(key=lambda t: t[0])
band = np.full((NY, NX), -1, np.int16)   # rows north->south while drawing
for lo, hi, rr in polys:
    outer = to_px(rr[0], CELL, NY)
    x0, y0 = np.floor(outer.min(0)).astype(int) - 1; x1, y1 = np.ceil(outer.max(0)).astype(int) + 2
    x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, NX); y1 = min(y1, NY)
    if x1 <= x0 or y1 <= y0: continue
    im = Image.new('L', (x1 - x0, y1 - y0), 0); dr = ImageDraw.Draw(im)
    dr.polygon([tuple(q) for q in (outer - [x0, y0]).tolist()], fill=1)
    for hole in rr[1:]:
        hp = to_px(hole, CELL, NY) - [x0, y0]
        if len(hp) >= 3: dr.polygon([tuple(q) for q in hp.tolist()], fill=0)
    m = np.asarray(im, bool)
    band[y0:y1, x0:x1][m] = lo // 500
band = band[::-1].copy()                      # row 0 = south
band[land & (band < 0)] = 0
band[~land] = -1
log('bands rasterised; max band', band.max(), 'land cells w/o band fixed')
K = int(band.max())
H = np.zeros((NY, NX), np.float32)
for k in range(0, K + 1):
    cells = band == k
    if not cells.any(): continue
    ys, xs = np.nonzero(cells)
    pad = 400
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + pad, NY); x0, x1 = max(xs.min() - pad, 0), min(xs.max() + pad, NX)
    sub = band[y0:y1, x0:x1]
    dLo = ndimage.distance_transform_edt(sub >= k).astype(np.float32) * CELL      # to nearest lower band / sea
    higher = sub > k
    if higher.any(): dHi = ndimage.distance_transform_edt(~higher).astype(np.float32) * CELL
    else: dHi = np.full(sub.shape, 1e9, np.float32)
    lo_m = k * 500 * FT; span = 500 * FT
    t = np.where(dHi > 6000, 0.92 * (1 - np.exp(-dLo / 450.0)), dLo / np.maximum(dLo + dHi, 1e-3))
    c = sub == k
    H[y0:y1, x0:x1][c] = (lo_m + span * t)[c]
    log('band', k, int(c.sum()))
H = ndimage.gaussian_filter(H, 1.2).astype(np.float32)
# OSM summit spot heights: lift summit bands toward the true peak elevation
e = np.array(d['eles'])
for x, y, el, pk in e:
    if not pk: continue
    gx = int((x - X0) / CELL); gy = int((y - Y0) / CELL)
    if not (2 <= gx < NX - 2 and 2 <= gy < NY - 2) or not land[gy, gx]: continue
    cur = H[gy, gx]
    if el > cur and el - cur < 200:
        r = 8
        yy0, yy1, xx0, xx1 = max(gy - r, 0), min(gy + r + 1, NY), max(gx - r, 0), min(gx + r + 1, NX)
        Y, Xg = np.mgrid[yy0:yy1, xx0:xx1]
        w = np.exp(-((Y - gy) ** 2 + (Xg - gx) ** 2) / (2 * 3.0 ** 2))
        H[yy0:yy1, xx0:xx1] += ((el - cur) * w * land[yy0:yy1, xx0:xx1]).astype(np.float32)
log('base height from contour bands; max', H.max())
# erosion factor (older islands to the west are more dissected)
xs = (np.arange(NX) + 0.5) * CELL + X0
E = np.clip(0.1 + (130000 - xs) / 330000, 0.1, 1.0).astype(np.float32)[None, :]

# flow-aligned ridged noise: valleys run downslope (oriented noise bank blended by local slope direction)
rng = np.random.default_rng(7)
def octave(scale_cells):
    n = rng.random((NY // scale_cells + 3, NX // scale_cells + 3)).astype(np.float32)
    return ndimage.zoom(n, scale_cells, order=3, prefilter=False)[:NY, :NX]
Hsm = ndimage.gaussian_filter(H, 14)
gyy, gxx = np.gradient(Hsm)
yy, xx = np.nonzero(land)
phi = np.arctan2(gyy[yy, xx], gxx[yy, xx])               # downslope axis (axial)
del Hsm, gyy, gxx
px_ = xx * CELL; py_ = yy * CELL
warp = (octave(32)[yy, xx] - 0.5) * 900.0
ridge = np.zeros((NY, NX), np.float32)
acc = np.zeros(len(yy), np.float32); wsum = np.zeros(len(yy), np.float32)
lats = [rng.random((512, 4096)).astype(np.float32) for _ in range(2)]
K = 10
for k in range(K):
    ak = np.pi * k / K
    w = np.abs(np.cos(phi - ak)) ** 10
    along = px_ * np.cos(ak) + py_ * np.sin(ak)
    across = -px_ * np.sin(ak) + py_ * np.cos(ak) + warp
    val = np.zeros(len(yy), np.float32); amp = 1.0; tot = 0
    for o, spacing in enumerate((850.0, 300.0)):
        n = ndimage.map_coordinates(lats[o], [(along / (spacing * 6.0)) % 511, (across / spacing) % 4095], order=1, mode='grid-wrap')
        val += amp * (1 - np.abs(2 * n - 1)) ** 1.5; tot += amp; amp *= 0.45
    acc += w * val / tot; wsum += w
ridge[yy, xx] = acc / np.maximum(wsum, 1e-6)
del acc, wsum, phi, px_, py_, warp
log('noise')
A = E * np.minimum(H * 0.12, 90.0)
H += A * (ridge - 0.5) * 1.4
del ridge
# small rolling noise everywhere (lava field undulation)
o = octave(8); H += (o - 0.5) * np.minimum(H * 0.05, 18.0); del o

# stream valleys
sim = Image.new('L', (NX, NY), 0); sdr = ImageDraw.Draw(sim)
for cls, c, name in d['waters']:
    if cls > 2: continue
    p = to_px(c, CELL, NY)
    if len(p) > 1: sdr.line([tuple(q) for q in p.tolist()], fill=255, width=1)
streams = np.asarray(sim)[::-1] > 0; del sim, sdr
Dstr = ndimage.distance_transform_edt(~streams).astype(np.float32) * CELL
w = 180 + 320 * E
V = np.minimum(0.12 * H, 110.0) * (0.35 + 0.65 * E)
t = np.clip(Dstr / w, 0, 1)
H -= V * (1 - t * t * (3 - 2 * t)) ** 1.5
del Dstr, t, V
log('valleys')
H = np.where(land, np.maximum(H, 0.6 + np.minimum(Dl, 400) * 0.004), -np.minimum(1.2 + Ds * 0.035, 90.0))
H = ndimage.gaussian_filter(H, 0.7).astype(np.float32)
# re-impose coast sign after blur
H = np.where(land, np.maximum(H, 0.4), np.minimum(H, -0.8))
log('final H range', H.min(), H.max())

# corner samples (NY+1, NX+1) by averaging the 4 neighbouring cell centres
Hp = np.pad(H, 1, mode='edge')
Hc = 0.25 * (Hp[:-1, :-1] + Hp[1:, :-1] + Hp[:-1, 1:] + Hp[1:, 1:])
np.save('work/H.npy', Hc.astype(np.float32))
np.save('work/mask31.npy', mask31); np.save('work/osm31.npy', osm31)
# large-scale downslope direction for climate (windward vs leeward)
Hs = ndimage.gaussian_filter(np.where(land, H, 0)[::4, ::4], 16)
gy, gx = np.gradient(Hs)
nrm = np.sqrt(gx * gx + gy * gy) + 1e-6
wind = (-(gx / nrm) * 0.92 - (gy / nrm) * 0.38) * np.clip(nrm / 2.0, 0, 1)
np.save('work/wind250.npy', wind.astype(np.float32))
log('saved')
