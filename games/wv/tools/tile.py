import gzip, sqlite3, numpy as np, json, os, sys, math
from PIL import Image, ImageDraw
from multiprocessing import Pool
DB = os.environ.get('TDB', '/home/user/w6/world.sqlite'); OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/user/w6/out'
GZ = os.environ.get('TGZ', '1') == '1'
Q = 4096; CR = 64; SUB = 64  # z14 tiles per z8 block side
RT = ['motorway','trunk','primary','secondary','tertiary','residential','unclassified','service','living_street','road',
 'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link','track','footway','path','cycleway','pedestrian','steps','bridleway']
RTI = {t: i for i, t in enumerate(RT)}
WT = {'river': 0, 'stream': 1, 'canal': 2}
COV = {'w': 1, 'f': 2, 'g': 3, 'a': 4, 'u': 5, 'p': 6, 's': 7, 'cem': 8, 'golf': 9, 'orch': 10, 'vine': 11, 'ind': 12, 'com': 13, 'res': 14, 'wet': 15, 'q': 16, 'pitch': 17, 'cons': 18, 'mead': 19}
ORDER = ['res', 'com', 'ind', 'u', 'cons', 'a', 'mead', 'orch', 'vine', 'f', 'g', 'golf', 'pitch', 'cem', 'wet', 'q', 's', 'p', 'w']
PROPS = ['sig','stop','yield','xing','bus','lamp','mile','bench','picnic','bin','mailbox','fountain','water','bikes','phone','vend','hydrant','play','fire','tree',
 'pylon','upole','wind','solar','wtower','mast','well','silo','flag','lighthouse','tank','chimney','windmill','billboard','memorial','camp','view','art','gate','rxing']
PI = {p: i for i, p in enumerate(PROPS)}
FT = {'fence': 0, 'wall': 1, 'hedge': 2, 'retaining_wall': 3, 'guard_rail': 4}
def f14(x, y):
    lon = np.asarray(x, dtype=np.float64) / 1e7; lat = np.asarray(y, dtype=np.float64) / 1e7; n = 16384
    return (lon + 180) / 360 * n, (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / np.pi) / 2 * n
def enc(qx, qy):
    out = [int(qx[0]), int(qy[0])]
    out += np.column_stack([np.diff(qx), np.diff(qy)]).ravel().tolist() if len(qx) > 1 else []
    return out
def clipseg(ax, ay, bx, by, x0, y0, x1, y1):
    t0, t1 = 0.0, 1.0; dx, dy = bx - ax, by - ay
    for p, q in ((-dx, ax - x0), (dx, x1 - ax), (-dy, ay - y0), (dy, y1 - ay)):
        if p == 0:
            if q < 0: return None
        else:
            r = q / p
            if p < 0:
                if r > t1: return None
                t0 = max(t0, r)
            else:
                if r < t0: return None
                t1 = min(t1, r)
    return (ax + t0 * dx, ay + t0 * dy, ax + t1 * dx, ay + t1 * dy)
def rings_of(c):
    a = np.frombuffer(c, dtype=np.int32); i = 0; out = []
    while i < len(a):
        flag, n = a[i], a[i + 1]; seg = a[i + 2:i + 2 + 2 * n]; out.append((flag, seg[0::2], seg[1::2])); i += 2 + 2 * n
    return out
def do_block(b):
    try: return do_block2(b)
    except Exception as e:
        import traceback; traceback.print_exc(); return b, 0, 0
def do_block2(b):
    bx, by = divmod(b, 1000)
    db = sqlite3.connect(DB)
    T = {}  # (tx,ty) -> dict
    def tile(tx, ty):
        k = (tx, ty)
        if k not in T: T[k] = {'r': [], 'b': [], 'p': [], 'v': [], 'l': []}
        return T[k]
    tx0, ty0 = bx * SUB, by * SUB
    ids = db.execute('SELECT tb,id FROM idx WHERE b=?', (b,)).fetchall()
    L = [i for t, i in ids if t == 0]; A = [i for t, i in ids if t == 1]; P = [i for t, i in ids if t == 2]
    def fetch(tb, cols, lst):
        res = []
        for i in range(0, len(lst), 900):
            ch = lst[i:i + 900]; res += db.execute(f'SELECT {cols} FROM {tb} WHERE id IN ({",".join("?"*len(ch))})', ch).fetchall()
        return res
    # lines
    for id_, k, t, c in fetch('lines', 'id,k,t,c', L):
        d = json.loads(t); a = np.frombuffer(c, dtype=np.int32); fx, fy = f14(a[0::2], a[1::2])
        if k == 'road':
            if d.get('u'): continue
            fl = (1 if d.get('b') else 0) | (2 if d.get('o') else 0) | (4 if d.get('s') else 0) | (8 if d.get('cv') else 0) | (16 if d.get('sw') else 0) | (32 if d.get('lt') else 0)
            head = [RTI.get(d['t'], 9), fl, d.get('n', ''), d.get('ln', 0), d.get('ms', 0), d.get('r', '')]
        elif k == 'rail':
            if d.get('u'): continue
            head = [(1 if d.get('b') else 0) | (2 if d.get('us') == 'main' else 0) | (4 if d.get('t') in ('tram', 'light_rail') else 0)]
        elif k == 'river':
            if d.get('u'): continue
            head = [WT.get(d['t'], 1), d.get('n', '')]
        elif k == 'power': head = [1 if d.get('t') == 'minor_line' else 0]
        elif k == 'lift': head = [0]
        else: head = [FT.get(d.get('t'), 0)]
        key = {'road': 'r', 'rail': 'l', 'river': 'v', 'power': 'pw', 'lift': 'al', 'fence': 'fn'}[k]
        if k == 'road' and d.get('b'):
            tx, ty = int(fx[0]), int(fy[0])
            if tx0 <= tx < tx0 + SUB and ty0 <= ty < ty0 + SUB:
                qx = np.round((fx - tx) * Q).astype(int); qy = np.round((fy - ty) * Q).astype(int)
                tile(tx, ty).setdefault(key, []).append(head + enc(qx, qy))
            continue
        cur = {}  # tile -> current list of points
        pieces = {}
        for i in range(len(fx) - 1):
            ax, ay, bx2, by2 = fx[i], fy[i], fx[i + 1], fy[i + 1]
            for tx in range(int(min(ax, bx2)), int(max(ax, bx2)) + 1):
                if not (tx0 <= tx < tx0 + SUB): continue
                for ty in range(int(min(ay, by2)), int(max(ay, by2)) + 1):
                    if not (ty0 <= ty < ty0 + SUB): continue
                    cl = clipseg(ax, ay, bx2, by2, tx, ty, tx + 1, ty + 1)
                    if not cl or (cl[0] == cl[2] and cl[1] == cl[3]): continue
                    lst = cur.get((tx, ty))
                    if lst and abs(lst[-1][0] - cl[0]) < 1e-9 and abs(lst[-1][1] - cl[1]) < 1e-9: lst.append((cl[2], cl[3]))
                    else:
                        lst = [(cl[0], cl[1]), (cl[2], cl[3])]; cur[(tx, ty)] = lst; pieces.setdefault((tx, ty), []).append(lst)
        for (tx, ty), pl in pieces.items():
            for pts in pl:
                p = np.array(pts); qx = np.round((p[:, 0] - tx) * Q).astype(int); qy = np.round((p[:, 1] - ty) * Q).astype(int)
                keep = np.ones(len(qx), bool); keep[1:] = (np.diff(qx) != 0) | (np.diff(qy) != 0)
                qx, qy = qx[keep], qy[keep]
                if len(qx) < 2: continue
                tile(tx, ty).setdefault(key, []).append(head + enc(qx, qy))
    # areas
    masks = {}
    W = SUB * CR
    for id_, k, t, c in fetch('areas', 'id,k,t,c', A):
        rs = rings_of(c)
        if k == 'b':
            flag, xs, ys = rs[0]; fx, fy = f14(xs, ys)
            if len(fx) > 1 and fx[0] == fx[-1] and fy[0] == fy[-1]: fx, fy = fx[:-1], fy[:-1]
            if len(fx) < 3: continue
            tx, ty = int(fx[0]), int(fy[0])
            d = json.loads(t) if t else {}
            qx = np.round((fx - tx) * Q).astype(int); qy = np.round((fy - ty) * Q).astype(int)
            hh = d.get('h', 0)
            hh = hh if isinstance(hh, (int, float)) and math.isfinite(hh) and 0 < hh < 700 else 0
            tile(tx, ty)['b'].append([int(round(hh * 10)), d.get('k', ''), d.get('lv', 0), d.get('rs', ''), d.get('bc', ''), d.get('rc', ''), d.get('m', ''), d.get('am', '') or d.get('sh', '')] + enc(qx, qy))
        else:
            if k not in masks: masks[k] = Image.new('L', (W, W), 0)
            dr = ImageDraw.Draw(masks[k])
            for flag, xs, ys in rs:
                fx, fy = f14(xs, ys)
                pts = list(zip(((fx - tx0) * CR).tolist(), ((fy - ty0) * CR).tolist()))
                if len(pts) > 2: dr.polygon(pts, fill=255 if flag else 0)
    if masks:
        cov = np.zeros((W, W), np.uint8)
        for k in ORDER:
            if k in masks: cov[np.asarray(masks[k]) > 0] = COV[k]
        for i in range(SUB):
            for j in range(SUB):
                sub = cov[j * CR:(j + 1) * CR, i * CR:(i + 1) * CR]
                if not sub.any(): continue
                flat = sub.ravel(); ch = np.flatnonzero(np.diff(flat)) + 1; starts = np.concatenate([[0], ch]); lens = np.diff(np.concatenate([starts, [len(flat)]]))
                tile(tx0 + i, ty0 + j)['c'] = np.column_stack([flat[starts], lens]).ravel().tolist()
    # pois
    for id_, k, t, x, y in fetch('pois', 'id,k,t,x,y', P):
        fx, fy = f14([x], [y]); tx, ty = int(fx[0]), int(fy[0])
        q = [int(round((fx[0] - tx) * Q)), int(round((fy[0] - ty) * Q))]
        if k == 'prop':
            code = t.split('|')[0]
            if code in PI: tile(tx, ty).setdefault('x', []).append(q + [PI[code]])
            continue
        d = json.loads(t)
        if k == 'place': tile(tx, ty).setdefault('pl', []).append(q + [d['n'], d['p']])
        else:
            ex = {kk: d[kk] for kk in ('br', 'cu', 'hn', 'st', 'ci', 'el', 'sp', 'rl', 'oh') if kk in d}
            tile(tx, ty)['p'].append(q + [d['c'], d['v'], d['n']] + ([ex] if ex else []))
    n = 0; size = 0
    for (tx, ty), d in T.items():
        d = {k: v for k, v in d.items() if v}
        if not d: continue
        os.makedirs(f'{OUT}/14/{tx}', exist_ok=True)
        s = json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode()
        if GZ:
            s = gzip.compress(s, 9)
            with open(f'{OUT}/14/{tx}/{ty}.json.gz', 'wb') as f: f.write(s)
        else:
            with open(f'{OUT}/14/{tx}/{ty}.json', 'wb') as f: f.write(s)
        n += 1; size += len(s)
    return b, n, size
if __name__ == '__main__':
    db = sqlite3.connect(DB)
    blocks = [r[0] for r in db.execute('SELECT DISTINCT b FROM idx')]
    if len(sys.argv) > 2: blocks = [int(x) for x in sys.argv[2].split(',')]
    tot = [0, 0]
    with Pool(4) as pool:
        for b, n, s in pool.imap_unordered(do_block, blocks):
            tot[0] += n; tot[1] += s; print(b, n, round(s / 1e6, 1), 'MB', 'total', tot[0], round(tot[1] / 1e6), 'MB', flush=True)
