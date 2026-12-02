"""Pass 3: write the custom 'HTP1' tile packs + index for the game.
Pack = gzip( 'HTP1' u16 n u16 0 [u16 tx u16 ty u32 off u32 len]*n  tileblob* )
Tile = 'HTT1' u16 tx u16 ty | heights 67x67 i16 (0.2 m, row-delta) | landcover 128x128 u8 |
       strings u16 n (u16 len utf8)* | lines u32 n (u8 kind u8 cls u16 name u8 sac u16 trail u16 npts (u16 qx u16 qy)*)* |
       buildings u32 n (u16 qx u16 qy u8 w u8 l u8 ang u8 h)*        q = round((v - tileorigin + 200) * 14)"""
import sys, os, json, gzip, struct, pickle, math, time, collections, numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
t0 = time.time()
def log(*a): print(f'[{time.time()-t0:6.1f}s]', *a, flush=True)
OUT = sys.argv[1]
os.makedirs(OUT + '/packs', exist_ok=True)
d = pickle.load(open('work/hi.pkl', 'rb'))
H = np.load('work/H.npy')            # (NY+1, NX+1) corners, row 0 = south
mask31 = np.load('work/mask31.npy', mmap_mode='r'); osm31 = np.load('work/osm31.npy', mmap_mode='r')
wind = np.load('work/wind250.npy')
X0, Y0, TILE, NTX, NTY, CELL, LCC = -300000.0, -196000.0, 4000.0, 148, 97, 62.5, 31.25
PACK = 4
Q = 14.0; QOFF = 200.0

def hsample(x, y):
    return ndimage.map_coordinates(H, [(np.asarray(y) - Y0) / CELL, (np.asarray(x) - X0) / CELL], order=1, mode='nearest')

ISLANDS = [('Niʻihau', -160.15, 21.9), ('Kauaʻi', -159.53, 22.06), ('Oʻahu', -157.97, 21.47), ('Molokaʻi', -157.0, 21.13),
           ('Lānaʻi', -156.93, 20.83), ('Maui', -156.33, 20.8), ('Kahoʻolawe', -156.6, 20.55), ('Hawaiʻi', -155.5, 19.6)]
KX = 111320.0 * math.cos(math.radians(20.6)); KY = 110574.0
ISL_XY = np.array([((lo + 157.5) * KX, (la - 20.6) * KY) for _, lo, la in ISLANDS])
def island_of(x, y): return int(np.argmin(((ISL_XY - [x, y]) ** 2).sum(1)))

# ---------------- line prep ----------------
def rdp(pts, eps):
    if len(pts) < 3: return pts
    keep = np.zeros(len(pts), bool); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1: continue
        p, q = pts[a], pts[b]; seg = q - p; L = np.hypot(*seg)
        sub = pts[a + 1:b]
        if L < 1e-9: dist = np.hypot(*(sub - p).T)
        else: dist = np.abs(seg[0] * (sub[:, 1] - p[1]) - seg[1] * (sub[:, 0] - p[0])) / L
        i = int(np.argmax(dist))
        if dist[i] > eps:
            m = a + 1 + i; keep[m] = True; stack += [(a, m), (m, b)]
    return pts[keep]

def densify(pts, maxlen):
    out = [pts[0]]
    for i in range(1, len(pts)):
        a, b = pts[i - 1], pts[i]; L = np.hypot(*(b - a)); n = int(L // maxlen) + 1
        for k in range(1, n + 1): out.append(a + (b - a) * k / n)
    return np.array(out)

tile_lines = collections.defaultdict(list)
def add_line(kind, cls, pts, name, sac=0, trail=0xffff, eps=2.5):
    pts = rdp(np.asarray(pts, float), eps)
    if len(pts) < 2: return
    pts = densify(pts, 60.0)
    mid = (pts[1:] + pts[:-1]) / 2
    tx = np.floor((mid[:, 0] - X0) / TILE).astype(int); ty = np.floor((mid[:, 1] - Y0) / TILE).astype(int)
    start = 0
    for i in range(1, len(mid) + 1):
        if i == len(mid) or tx[i] != tx[start] or ty[i] != ty[start]:
            if 0 <= tx[start] < NTX and 0 <= ty[start] < NTY:
                tile_lines[(tx[start], ty[start])].append((kind, cls, pts[start:i + 1], name, sac, trail))
            start = i

# named trails (for progress tracking): group by name
route_names = d['trail_route_names']
SAC = {'hiking': 1, 'mountain_hiking': 2, 'demanding_mountain_hiking': 3, 'alpine_hiking': 4, 'demanding_alpine_hiking': 5, 'difficult_alpine_hiking': 6}
groups = collections.OrderedDict()
for cls, c, name, sac, wid in d['trails']:
    nm = name or route_names.get(wid, '')
    if nm and cls != 3 and not any(w in nm.lower() for w in ('sidewalk', 'crosswalk')):
        groups.setdefault(nm, []).append(c)
trail_list = []; trail_id = {}
road_pts = np.concatenate([c for cls, c, n in d['roads'] if cls <= 3])
road_tree = cKDTree(road_pts[::2])
for nm, cs in groups.items():
    L = sum(np.hypot(*np.diff(c, axis=0).T).sum() for c in cs)
    if L < 300: continue
    ends = np.array([c[0] for c in cs] + [c[-1] for c in cs])
    dist, _ = road_tree.query(ends)
    s = ends[int(np.argmin(dist))]
    allp = np.concatenate(cs)
    hs = hsample(allp[:, 0], allp[:, 1])
    trail_id[nm] = len(trail_list)
    trail_list.append(dict(name=nm, len=round(float(L)), x=round(float(s[0]), 1), y=round(float(s[1]), 1),
                           isl=island_of(*s), hmax=round(float(hs.max())), hmin=round(float(hs.min())),
                           road=round(float(dist.min()))))
log('named trails', len(trail_list))

for cls, c, name, sac, wid in d['trails']:
    nm = name or route_names.get(wid, '')
    add_line(0, cls, c, nm, SAC.get(sac, 0), trail_id.get(nm, 0xffff), 2.0)
for cls, c, name in d['roads']: add_line(1, cls, c, name, eps=3.0)
for cls, c, name in d['waters']: add_line(2, cls, c, name, eps=4.0)
log('lines split', sum(len(v) for v in tile_lines.values()))

# ---------------- buildings ----------------
tile_bld = collections.defaultdict(list)
for c, h, typ in d['buildings']:
    if len(c) < 3: continue
    m = c.mean(0); p = c - m
    cov = p.T @ p
    w_, v_ = np.linalg.eigh(cov); ax = v_[:, 1]
    ang = math.atan2(ax[1], ax[0]) % math.pi
    u = p @ ax; v = p @ np.array([-ax[1], ax[0]])
    L, W = u.max() - u.min(), v.max() - v.min()
    if L < 2 or W < 2 or L > 127 or W > 127: continue
    cx = m + ax * (u.max() + u.min()) / 2 + np.array([-ax[1], ax[0]]) * (v.max() + v.min()) / 2
    tx = int((cx[0] - X0) // TILE); ty = int((cx[1] - Y0) // TILE)
    if 0 <= tx < NTX and 0 <= ty < NTY:
        tile_bld[(tx, ty)].append((cx[0], cx[1], L, W, ang, min(h, 127)))
log('buildings', sum(len(v) for v in tile_bld.values()))

# ---------------- landcover classification ----------------
def classify(h, osm, landm, wnd, x, y, noise):
    m = 0.42 + 0.40 * wnd + 0.22 * np.exp(-((h - 1100) / 750) ** 2) - 0.5 * np.clip((h - 1900) / 900, 0, 1) + (noise - 0.5) * 0.12
    c = np.full(h.shape, 5, np.uint8)
    c[m > 0.36] = 3
    c[(m > 0.36) & (noise > 0.62)] = 4
    c[m > 0.48] = 2
    c[m > 0.60] = 1
    big = (x > 140000)
    lava = big & (m < 0.5) & (h > 30) & (h < 2600) & (noise < 0.38)
    c[lava] = 8
    c[h > 2300] = 6
    c[(h > 2300) & (noise > 0.6)] = 7
    c[h > 3200] = 7
    c[(h > 3200) & (noise > 0.75)] = 9
    o = osm
    c[o == 20] = np.where(m[o == 20] > 0.5, 1, 2)
    c[o == 4] = np.where(m[o == 4] > 0.45, 4, 5)
    for k in (3, 16, 10, 9, 8, 12, 11, 13, 14, 15): c[o == k] = k
    c[landm == 0] = 0
    c[(landm == 0) & (o == 10)] = 10   # beaches just past the coastline
    return c

rngn = np.random.default_rng(3)
noise_lat = rngn.random((1024, 1024)).astype(np.float32)
def vnoise(x, y, sc):
    return ndimage.map_coordinates(noise_lat, [(y / sc) % 1023, (x / sc) % 1023], order=1, mode='grid-wrap')

# ---------------- write packs ----------------
def tile_blob(tx, ty):
    ox, oy = X0 + tx * TILE, Y0 + ty * TILE
    gx0, gy0 = tx * 64 - 1, ty * 64 - 1
    hh = np.zeros((67, 67), np.float32)
    ys = np.clip(np.arange(gy0, gy0 + 67), 0, H.shape[0] - 1); xs = np.clip(np.arange(gx0, gx0 + 67), 0, H.shape[1] - 1)
    hh = H[np.ix_(ys, xs)]
    lines = tile_lines.get((tx, ty), []); blds = tile_bld.get((tx, ty), [])
    if hh.max() < -0.5 and not lines: return None, None
    q = np.round(hh / 0.2).astype(np.int32)
    dq = np.diff(q, axis=1, prepend=0).astype(np.int16)
    # landcover
    cx = ox + (np.arange(128) + 0.5) * LCC; cy = oy + (np.arange(128) + 0.5) * LCC
    GX, GY = np.meshgrid(cx, cy)
    h31 = ndimage.map_coordinates(H, [(GY - Y0) / CELL, (GX - X0) / CELL], order=1, mode='nearest')
    r0 = ty * 128; c0 = tx * 128
    osm = np.asarray(osm31[r0:r0 + 128, c0:c0 + 128]); lm = np.asarray(mask31[r0:r0 + 128, c0:c0 + 128])
    wnd = ndimage.map_coordinates(wind, [(GY - Y0) / 250.0 - 0.5, (GX - X0) / 250.0 - 0.5], order=1, mode='nearest')
    nz = vnoise(GX, GY, 190.0) * 0.6 + vnoise(GX + 999, GY, 47.0) * 0.4
    lc = classify(h31, osm, lm, wnd, GX, GY, nz)
    strings = {}
    def sid(s):
        if not s: return 0xffff
        if s not in strings: strings[s] = len(strings)
        return strings[s]
    lb = bytearray()
    for kind, cls, pts, name, sac, trail in lines:
        qq = np.round((pts - [ox - QOFF, oy - QOFF]) * Q).astype(np.int64)
        qq = np.clip(qq, 0, 65535).astype(np.uint16)
        lb += struct.pack('<BBHBHH', kind, cls, sid(name), sac, trail, len(qq)) + qq.tobytes()
    bb = bytearray()
    for x, y, L, W, ang, hgt in blds:
        qx = int(np.clip(round((x - ox + QOFF) * Q), 0, 65535)); qy = int(np.clip(round((y - oy + QOFF) * Q), 0, 65535))
        bb += struct.pack('<HHBBBB', qx, qy, min(255, int(round(L * 2))), min(255, int(round(W * 2))), int(ang / math.pi * 256) % 256, max(0, min(255, int(round(hgt * 2)))))
    sb = struct.pack('<H', len(strings))
    for s in strings:
        e = s.encode('utf8')[:65535]; sb += struct.pack('<H', len(e)) + e
    blob = (b'HTT1' + struct.pack('<HH', tx, ty) + dq.tobytes() + lc.tobytes() + sb +
            struct.pack('<I', len(lines)) + bytes(lb) + struct.pack('<I', len(blds)) + bytes(bb))
    return blob, lc

packs = []; total = 0
ov_lc = np.zeros((NTY * 16, NTX * 16), np.uint8)   # 250 m landcover overview
for py in range((NTY + PACK - 1) // PACK):
    for px in range((NTX + PACK - 1) // PACK):
        entries = []; blobs = []
        for ty in range(py * PACK, min(NTY, py * PACK + PACK)):
            for tx in range(px * PACK, min(NTX, px * PACK + PACK)):
                b, lc = tile_blob(tx, ty)
                if b is None: continue
                entries.append((tx, ty)); blobs.append(b)
                ov_lc[ty * 16:(ty + 1) * 16, tx * 16:(tx + 1) * 16] = lc[4::8, 4::8]
        if not blobs: continue
        hdr = b'HTP1' + struct.pack('<HH', len(blobs), 0)
        off = len(hdr) + 12 * len(blobs); tab = b''
        for (tx, ty), b in zip(entries, blobs):
            tab += struct.pack('<HHII', tx, ty, off, len(b)); off += len(b)
        data = gzip.compress(hdr + tab + b''.join(blobs), 9)
        fn = f'p{px}_{py}.bin'
        open(f'{OUT}/packs/{fn}', 'wb').write(data)
        packs.append([px, py, len(data), [list(e) for e in entries]])
        total += len(data)
log('packs', len(packs), 'MB', round(total / 1e6, 1))

# ---------------- overview (250 m heights + landcover) ----------------
Hov = H[::4, ::4]                                   # (NY/4+1, NX/4+1)
hq = np.clip(np.round(Hov), -32000, 32000).astype(np.int16)
ov = b'HOV1' + struct.pack('<HHHH', hq.shape[1], hq.shape[0], ov_lc.shape[1], ov_lc.shape[0]) + hq.tobytes() + ov_lc.tobytes()
open(f'{OUT}/overview.bin', 'wb').write(gzip.compress(ov, 9))
# overview lines for the map (trails + main roads), 10 m units
ob = bytearray(); n = 0
for kind, lst in ((0, d['trails']), (1, d['roads'])):
    for it in lst:
        cls, c = it[0], it[1]
        if kind == 1 and cls > 3: continue
        if kind == 0 and cls == 3: continue
        p = rdp(np.asarray(c, float), 12.0)
        qq = np.round((p - [X0, Y0]) / 10.0)
        if qq.min() < 0 or qq[:, 0].max() > 65535 or qq[:, 1].max() > 65535: continue
        qq = qq.astype(np.uint16)
        ob += struct.pack('<BBH', kind, cls, len(qq)) + qq.tobytes(); n += 1
open(f'{OUT}/maplines.bin', 'wb').write(gzip.compress(b'HML1' + struct.pack('<I', n) + bytes(ob), 9))

# ---------------- POIs ----------------
pois = []
seen = set()
for typ, x, y, name, ele, dw in d['pois']:
    if typ in ('attraction', 'picnic', 'saddle') and not name: continue
    if typ == 'beach' and not name: continue
    k = (typ, round(x / 30), round(y / 30))
    if k in seen: continue
    seen.add(k)
    if not (X0 < x < X0 + NTX * TILE and Y0 < y < Y0 + NTY * TILE): continue
    h = float(hsample([x], [y])[0])
    if h < -1 and typ not in ('lighthouse',): continue
    if typ == 'water' and dw == 'no': continue
    pois.append([typ, round(x, 1), round(y, 1), name, round(max(h, 0.5), 1), island_of(x, y)])
log('pois', len(pois), collections.Counter(p[0] for p in pois))
index = dict(version=1, x0=X0, y0=Y0, tile=TILE, ntx=NTX, nty=NTY, pack=PACK, q=Q, qoff=QOFF, cell=CELL, lcc=LCC,
             islands=[i[0] for i in ISLANDS], packs=packs, trails=trail_list, pois=pois,
             source='OpenStreetMap contributors (ODbL), Geofabrik extract hawaii-261129; terrain from Hawaii Statewide GIS elevation ranges (500 ft bands) plus OSM spot heights and streams')
json.dump(index, open(f'{OUT}/index.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
log('done; overview KB', os.path.getsize(f'{OUT}/overview.bin') // 1024, 'maplines KB', os.path.getsize(f'{OUT}/maplines.bin') // 1024,
    'index KB', os.path.getsize(f'{OUT}/index.json') // 1024)
