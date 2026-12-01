#!/usr/bin/env python3
"""OSM XML -> Ridgeline Roads z14 tiles, no database needed.
usage: osm2tiles.py out_dir file1.osm [file2.osm ...]
Later files override earlier ones by element id, so overlapping downloads merge cleanly.
Writes out_dir/14/{x}/{y}.json.gz and out_dir/meta.json (bounds, spots, counts)."""
import sys, os, gzip, json, math, collections
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1]; FILES = sys.argv[2:]
Q = 4096; CR = 64
RT = ['motorway','trunk','primary','secondary','tertiary','residential','unclassified','service','living_street','road',
 'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link','track','footway','path','cycleway','pedestrian','steps','bridleway']
RTI = {t: i for i, t in enumerate(RT)}; ROADS = set(RT)
WT = {'river': 0, 'stream': 1, 'canal': 2, 'drain': 1, 'ditch': 1}
COV = {'w': 1, 'f': 2, 'g': 3, 'a': 4, 'u': 5, 'p': 6, 's': 7, 'cem': 8, 'golf': 9, 'orch': 10, 'vine': 11, 'ind': 12, 'com': 13, 'res': 14, 'wet': 15, 'q': 16, 'pitch': 17, 'cons': 18, 'mead': 19}
ORDER = ['res', 'com', 'ind', 'u', 'cons', 'a', 'mead', 'orch', 'vine', 'f', 'g', 'golf', 'pitch', 'cem', 'wet', 'q', 's', 'p', 'w']
PROPS = ['sig','stop','yield','xing','bus','lamp','mile','bench','picnic','bin','mailbox','fountain','water','bikes','phone','vend','hydrant','play','fire','tree',
 'pylon','upole','wind','solar','wtower','mast','well','silo','flag','lighthouse','tank','chimney','windmill','billboard','memorial','camp','view','art','gate','rxing']
PI = {p: i for i, p in enumerate(PROPS)}
FT = {'fence': 0, 'wall': 1, 'hedge': 2, 'retaining_wall': 3, 'guard_rail': 4}
UNPAVED = {'unpaved','gravel','dirt','ground','grass','compacted','fine_gravel','earth','mud','sand','pebblestone','rock','wood'}
PCAT = ('amenity','shop','tourism','leisure','historic','office','craft','healthcare','emergency','railway','aeroway','man_made','sport','club','public_transport','natural','waterway')
NATURAL = {'peak','waterfall','cave_entrance','spring','arch','saddle','cliff','rock','beach'}
def num(v):
    try: return float(str(v).split()[0].replace('m', '').replace(',', '.'))
    except Exception: return None
def mph(v):
    if not v: return None
    try:
        s = str(v).lower(); n = float(s.split()[0]); return round(n) if 'mph' in s else round(n * 0.621)
    except Exception: return None
def f14(lon, lat):
    lon = np.asarray(lon, dtype=np.float64); lat = np.asarray(lat, dtype=np.float64); n = 16384
    return (lon + 180) / 360 * n, (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / np.pi) / 2 * n
def enc(qx, qy):
    out = [int(qx[0]), int(qy[0])]
    if len(qx) > 1: out += np.column_stack([np.diff(qx), np.diff(qy)]).ravel().tolist()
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
# ---------------- read ----------------
nodes, ways, rels = {}, {}, {}
bounds = [90, 180, -90, -180]
for f in FILES:
    for ev, el in ET.iterparse(f, events=('end',)):
        if el.tag == 'node':
            tg = {t.get('k'): t.get('v') for t in el.findall('tag')}
            nodes[int(el.get('id'))] = (float(el.get('lon')), float(el.get('lat')), tg); el.clear()
        elif el.tag == 'way':
            ways[int(el.get('id'))] = ([int(n.get('ref')) for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')}); el.clear()
        elif el.tag == 'relation':
            rels[int(el.get('id'))] = ([(m.get('type'), int(m.get('ref')), m.get('role')) for m in el.findall('member')], {t.get('k'): t.get('v') for t in el.findall('tag')}); el.clear()
        elif el.tag == 'bounds':
            bounds = [min(bounds[0], float(el.get('minlat'))), min(bounds[1], float(el.get('minlon'))), max(bounds[2], float(el.get('maxlat'))), max(bounds[3], float(el.get('maxlon')))]
print('read', len(nodes), 'nodes', len(ways), 'ways', len(rels), 'relations', 'bounds', bounds, flush=True)
def pts_of(ids):
    out = []
    for i in ids:
        n = nodes.get(i)
        if n: out.append((n[0], n[1]))
    return out
# ---------------- tag logic (same as ext6.py) ----------------
def poiinfo(t):
    if 'name' not in t: return None
    for c in PCAT:
        if c in t:
            v = t[c]
            if c == 'railway' and v not in ('station', 'halt'): continue
            if c == 'public_transport' and v != 'station': continue
            if c == 'man_made' and v not in ('tower', 'water_tower', 'lighthouse', 'windmill', 'silo', 'observatory', 'bridge', 'dam'): continue
            if c == 'natural' and v not in NATURAL: continue
            if c == 'waterway' and v not in ('waterfall', 'dam', 'lock_gate', 'rapids'): continue
            d = {'n': t['name'], 'c': c, 'v': v}
            for a, b in (('brand', 'br'), ('cuisine', 'cu'), ('addr:housenumber', 'hn'), ('addr:street', 'st'), ('addr:city', 'ci'), ('ele', 'el'), ('sport', 'sp'), ('religion', 'rl'), ('opening_hours', 'oh')):
                if a in t: d[b] = t[a][:60]
            return d
    return None
def propcode(t):
    hw = t.get('highway'); am = t.get('amenity'); mm = t.get('man_made'); pw = t.get('power')
    if hw == 'traffic_signals': return 'sig'
    if hw == 'stop': return 'stop'
    if hw == 'give_way': return 'yield'
    if hw == 'crossing': return 'xing'
    if hw == 'bus_stop': return 'bus'
    if hw == 'street_lamp': return 'lamp'
    if hw == 'milestone': return 'mile'
    if am == 'bench': return 'bench'
    if t.get('leisure') == 'picnic_table': return 'picnic'
    if am in ('waste_basket', 'recycling', 'waste_disposal'): return 'bin'
    if am == 'post_box': return 'mailbox'
    if am == 'fountain': return 'fountain'
    if am == 'drinking_water': return 'water'
    if am == 'bicycle_parking': return 'bikes'
    if am == 'telephone': return 'phone'
    if am == 'vending_machine': return 'vend'
    if am == 'fire_hydrant' or t.get('emergency') == 'fire_hydrant': return 'hydrant'
    if t.get('leisure') == 'playground': return 'play'
    if t.get('natural') == 'tree': return 'tree'
    if pw == 'tower': return 'pylon'
    if pw == 'pole': return 'upole'
    if mm == 'water_tower': return 'wtower'
    if mm in ('mast', 'tower', 'communications_tower'): return 'mast'
    if mm == 'silo': return 'silo'
    if mm == 'flagpole': return 'flag'
    if mm == 'storage_tank': return 'tank'
    if mm == 'chimney': return 'chimney'
    if t.get('historic') in ('memorial', 'monument', 'wayside_cross', 'cannon', 'marker'): return 'memorial'
    if t.get('tourism') == 'viewpoint': return 'view'
    if t.get('barrier') in ('gate', 'lift_gate'): return 'gate'
    if t.get('railway') == 'level_crossing': return 'rxing'
    return None
def cover_kind(t):
    lu = t.get('landuse'); le = t.get('leisure'); na = t.get('natural'); am = t.get('amenity')
    if na == 'water' or t.get('waterway') == 'riverbank' or lu in ('reservoir', 'basin'): return 'w'
    if na == 'wetland': return 'wet'
    if na in ('wood', 'scrub', 'heath') or lu == 'forest': return 'f'
    if lu == 'cemetery' or am == 'grave_yard': return 'cem'
    if le == 'golf_course': return 'golf'
    if lu == 'orchard': return 'orch'
    if lu == 'vineyard': return 'vine'
    if lu in ('farmland', 'farmyard', 'greenhouse_horticulture', 'plant_nursery'): return 'a'
    if lu == 'meadow' or na == 'grassland': return 'mead'
    if le in ('pitch', 'track', 'stadium'): return 'pitch'
    if le in ('park', 'nature_reserve', 'garden', 'dog_park', 'playground') or lu in ('grass', 'recreation_ground', 'village_green', 'allotments'): return 'g'
    if lu in ('quarry', 'landfill') or na in ('bare_rock', 'scree'): return 'q'
    if lu == 'construction': return 'cons'
    if lu == 'industrial' or lu == 'railway': return 'ind'
    if lu in ('commercial', 'retail'): return 'com'
    if lu == 'residential': return 'res'
    if lu == 'garages': return 'u'
    if na in ('beach', 'sand'): return 's'
    if am == 'parking': return 'p'
    return None
# ---------------- tiles ----------------
T = {}
def tile(tx, ty):
    k = (tx, ty)
    if k not in T: T[k] = {'r': [], 'b': [], 'p': [], 'v': [], 'l': []}
    return T[k]
allx = []; ally = []
cnt = collections.Counter(); spots = {'streets': collections.Counter(), 'places': [], 'pois': []}
def add_line(key, head, pts, bridge=False):
    if len(pts) < 2: return
    lon = [p[0] for p in pts]; lat = [p[1] for p in pts]; fx, fy = f14(lon, lat)
    allx.extend(fx.tolist()); ally.extend(fy.tolist())
    if bridge:
        tx, ty = int(fx[0]), int(fy[0]); qx = np.round((fx - tx) * Q).astype(int); qy = np.round((fy - ty) * Q).astype(int)
        tile(tx, ty).setdefault(key, []).append(head + enc(qx, qy)); return
    cur = {}; pieces = {}
    for i in range(len(fx) - 1):
        ax, ay, bx2, by2 = fx[i], fy[i], fx[i + 1], fy[i + 1]
        for tx in range(int(min(ax, bx2)), int(max(ax, bx2)) + 1):
            for ty in range(int(min(ay, by2)), int(max(ay, by2)) + 1):
                cl = clipseg(ax, ay, bx2, by2, tx, ty, tx + 1, ty + 1)
                if not cl or (cl[0] == cl[2] and cl[1] == cl[3]): continue
                lst = cur.get((tx, ty))
                if lst and abs(lst[-1][0] - cl[0]) < 1e-9 and abs(lst[-1][1] - cl[1]) < 1e-9: lst.append((cl[2], cl[3]))
                else:
                    lst = [(cl[0], cl[1]), (cl[2], cl[3])]; cur[(tx, ty)] = lst; pieces.setdefault((tx, ty), []).append(lst)
    for (tx, ty), pl in pieces.items():
        for pp in pl:
            p = np.array(pp); qx = np.round((p[:, 0] - tx) * Q).astype(int); qy = np.round((p[:, 1] - ty) * Q).astype(int)
            keep = np.ones(len(qx), bool); keep[1:] = (np.diff(qx) != 0) | (np.diff(qy) != 0); qx, qy = qx[keep], qy[keep]
            if len(qx) < 2: continue
            tile(tx, ty).setdefault(key, []).append(head + enc(qx, qy))
poi_seen = set()
def add_poi(lon, lat, d, kind='poi'):
    fx, fy = f14([lon], [lat]); tx, ty = int(fx[0]), int(fy[0]); q = [int(round((fx[0] - tx) * Q)), int(round((fy[0] - ty) * Q))]
    allx.append(float(fx[0])); ally.append(float(fy[0]))
    if kind == 'prop':
        if d in PI: tile(tx, ty).setdefault('x', []).append(q + [PI[d]]); cnt['prop:' + d] += 1
        return
    if kind == 'place': tile(tx, ty).setdefault('pl', []).append(q + [d['n'], d['p']]); spots['places'].append([d['n'], lon, lat]); return
    ex = {kk: d[kk] for kk in ('br', 'cu', 'hn', 'st', 'ci', 'el', 'sp', 'rl', 'oh') if kk in d}
    tile(tx, ty)['p'].append(q + [d['c'], d['v'], d['n']] + ([ex] if ex else [])); cnt['poi'] += 1; spots['pois'].append([d['n'], lon, lat, d['c'] + ':' + d['v']])
# nodes
for nid, (lon, lat, t) in nodes.items():
    if not t: continue
    if t.get('place') in ('city', 'town', 'village', 'hamlet', 'suburb', 'neighbourhood') and 'name' in t:
        add_poi(lon, lat, {'n': t['name'], 'p': t['place']}, 'place'); continue
    pi = poiinfo(t)
    if pi: add_poi(lon, lat, pi)
    pc = propcode(t)
    if pc: add_poi(lon, lat, pc, 'prop')
# ways -> lines and areas
rel_member_ways = set()
for rid, (mem, t) in rels.items():
    if t.get('type') == 'multipolygon':
        for ty_, ref, role in mem:
            if ty_ == 'way': rel_member_ways.add(ref)
area_list = []  # (tags, rings[(flag, [(lon,lat)])])
def centroid(r): return (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r))
for wid, (nds, t) in ways.items():
    hw = t.get('highway'); k = None
    if hw in ROADS: k = 'road'
    elif t.get('railway') in ('rail', 'light_rail', 'tram', 'narrow_gauge'): k = 'rail'
    elif t.get('waterway') in WT: k = 'river'
    elif t.get('power') in ('line', 'minor_line'): k = 'power'
    elif t.get('aerialway') in ('chair_lift', 'gondola', 'cable_car', 'drag_lift', 't-bar', 'mixed_lift'): k = 'lift'
    elif t.get('barrier') in FT: k = 'fence'
    pts = pts_of(nds)
    if k and len(pts) >= 2:
        if k == 'road':
            if t.get('tunnel', 'no') not in ('no',) and t.get('tunnel') != 'culvert': continue
            if t.get('tunnel') == 'building_passage': continue
            fl = (1 if t.get('bridge', 'no') != 'no' else 0) | (2 if t.get('oneway') == 'yes' else 0) | (4 if (t.get('surface') in UNPAVED or t.get('tracktype') in ('grade2', 'grade3', 'grade4', 'grade5')) else 0) | (8 if (t.get('covered') == 'yes' or t.get('bridge') == 'covered') else 0) | (16 if t.get('sidewalk') in ('both', 'left', 'right', 'yes') else 0) | (32 if t.get('lit') == 'yes' else 0)
            ln = num(t.get('lanes')); ln = int(ln) if ln and 1 <= ln <= 10 else 0; ms = mph(t.get('maxspeed')); ms = ms if ms and 5 <= ms <= 85 else 0
            nm = t.get('name') or t.get('ref', ''); head = [RTI.get(hw, 9), fl, nm, ln, ms, (t.get('ref') or '')[:20]]
            add_line('r', head, pts, bridge=bool(fl & 1)); cnt['road'] += 1
            if t.get('name') and hw in ('residential', 'service', 'primary', 'secondary', 'tertiary', 'unclassified', 'motorway', 'trunk', 'living_street'): spots['streets'][t['name']] += 1; spots.setdefault('xy', {}).setdefault(t['name'], pts[len(pts) // 2])
        elif k == 'rail':
            if t.get('tunnel', 'no') != 'no': continue
            if t['railway'] == 'abandoned': continue
            add_line('l', [(1 if t.get('bridge', 'no') != 'no' else 0) | (2 if t.get('usage') == 'main' else 0) | (4 if t['railway'] in ('tram', 'light_rail') else 0)], pts); cnt['rail'] += 1
        elif k == 'river':
            if t.get('tunnel', 'no') != 'no' and t.get('tunnel') != 'culvert': pass
            if t.get('tunnel') == 'culvert': continue
            add_line('v', [WT.get(t['waterway'], 1), t.get('name', '')], pts); cnt['water'] += 1
        elif k == 'power': add_line('pw', [1 if t['power'] == 'minor_line' else 0], pts); cnt['power'] += 1
        elif k == 'lift': add_line('al', [0], pts)
        else: add_line('fn', [FT.get(t['barrier'], 0)], pts); cnt['fence'] += 1
    if wid in rel_member_ways and not ('building' in t or cover_kind(t)): continue
    closed = len(nds) > 3 and nds[0] == nds[-1]
    if closed and (('building' in t) or cover_kind(t) or t.get('building:part')):
        area_list.append((t, [(1, pts[:-1])]))
# multipolygon relations: join member ways into rings
def join_rings(wl):
    segs = [list(w) for w in wl if len(w) > 1]; rings = []
    while segs:
        cur = segs.pop(0)
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == cur[-1]: cur += s[1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[-1]: cur += s[::-1][1:]; segs.pop(i); changed = True; break
                if s[-1] == cur[0]: cur = s[:-1] + cur; segs.pop(i); changed = True; break
                if s[0] == cur[0]: cur = s[::-1][:-1] + cur; segs.pop(i); changed = True; break
        if len(cur) > 3 and cur[0] == cur[-1]: rings.append(cur)
    return rings
for rid, (mem, t) in rels.items():
    if t.get('type') != 'multipolygon': continue
    if not ('building' in t or cover_kind(t)):
        # tags may live on the outer way
        ot = None
        for ty_, ref, role in mem:
            if ty_ == 'way' and role == 'outer' and ref in ways and ('building' in ways[ref][1] or cover_kind(ways[ref][1])): ot = ways[ref][1]; break
        if not ot: continue
        t = ot
    outs = [ways[r][0] for ty_, r, role in mem if ty_ == 'way' and role in ('outer', '') and r in ways]
    ins = [ways[r][0] for ty_, r, role in mem if ty_ == 'way' and role == 'inner' and r in ways]
    rings = [(1, pts_of(r)[:-1]) for r in join_rings(outs)] + [(0, pts_of(r)[:-1]) for r in join_rings(ins)]
    rings = [(f, p) for f, p in rings if len(p) >= 3]
    if rings: area_list.append((t, rings))
# areas
tx0 = None
masks = {}
pending_cov = []
nb = 0
for t, rings in area_list:
    if 'building' in t or t.get('building:part'):
        for flag, pts in rings:
            if not flag: continue
            lon = [p[0] for p in pts]; lat = [p[1] for p in pts]; fx, fy = f14(lon, lat)
            if len(fx) < 3: continue
            allx.extend(fx.tolist()); ally.extend(fy.tolist())
            tx, ty = int(fx[0]), int(fy[0]); qx = np.round((fx - tx) * Q).astype(int); qy = np.round((fy - ty) * Q).astype(int)
            h = num(t.get('height', '')); lv = num(t.get('building:levels', ''))
            if h is None and lv: h = lv * 3.2 + 1
            if t.get('building:part') and h is None: h = num(t.get('min_height') or '') and None
            hh = h if (h and 0 < h < 700) else 0
            tile(tx, ty)['b'].append([int(round(hh * 10)), (t.get('building') if t.get('building', 'yes') != 'yes' else '') or '', int(lv) if lv and 0 < lv < 150 else 0, (t.get('roof:shape') or '')[:20], (t.get('building:colour') or '')[:20], (t.get('roof:colour') or '')[:20], (t.get('building:material') or '')[:20], (t.get('amenity') or t.get('shop') or '')[:20]] + enc(qx, qy)); nb += 1
            c = centroid(pts)
            pi = poiinfo(t)
            if pi: add_poi(c[0], c[1], pi)
            elif t.get('name'): add_poi(c[0], c[1], {'n': t['name'], 'c': 'building', 'v': t.get('building', 'yes')})
            elif t.get('addr:housenumber') and t.get('addr:street'):
                add_poi(c[0], c[1], {'n': t['addr:housenumber'] + ' ' + t['addr:street'], 'c': 'building', 'v': t.get('building', 'house'), 'hn': t['addr:housenumber'], 'st': t['addr:street'], **({'ci': t['addr:city']} if t.get('addr:city') else {})}); cnt['address'] += 1
            break
        continue
    ck = cover_kind(t)
    if ck:
        pi = poiinfo(t)
        if pi:
            c = centroid(rings[0][1]); add_poi(c[0], c[1], pi)
        pending_cov.append((ck, rings))
        for flag, pts in rings:
            fx, fy = f14([p[0] for p in pts], [p[1] for p in pts]); allx.extend(fx.tolist()); ally.extend(fy.tolist())
print('buildings', nb, dict(cnt), flush=True)
fxmin, fxmax, fymin, fymax = int(min(allx)) - 1, int(max(allx)) + 1, int(min(ally)) - 1, int(max(ally)) + 1
tx0, ty0 = fxmin, fymin; nx, ny = fxmax - fxmin + 1, fymax - fymin + 1
if pending_cov:
    mk = {}
    for ck, rings in pending_cov:
        if ck not in mk: mk[ck] = Image.new('L', (nx * CR, ny * CR), 0)
        dr = ImageDraw.Draw(mk[ck])
        for flag, pts in rings:
            fx, fy = f14([p[0] for p in pts], [p[1] for p in pts]); pp = list(zip(((fx - tx0) * CR).tolist(), ((fy - ty0) * CR).tolist()))
            if len(pp) > 2: dr.polygon(pp, fill=255 if flag else 0)
    cov = np.zeros((ny * CR, nx * CR), np.uint8)
    for k in ORDER:
        if k in mk: cov[np.asarray(mk[k]) > 0] = COV[k]
    for i in range(nx):
        for j in range(ny):
            sub = cov[j * CR:(j + 1) * CR, i * CR:(i + 1) * CR]
            if not sub.any(): continue
            flat = sub.ravel(); ch = np.flatnonzero(np.diff(flat)) + 1; starts = np.concatenate([[0], ch]); lens = np.diff(np.concatenate([starts, [len(flat)]]))
            tile(tx0 + i, ty0 + j)['c'] = np.column_stack([flat[starts], lens]).ravel().tolist()
n = 0; size = 0
for (tx, ty), d in T.items():
    d = {k: v for k, v in d.items() if v}
    if not d: continue
    os.makedirs(f'{OUT}/14/{tx}', exist_ok=True)
    s = gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9)
    with open(f'{OUT}/14/{tx}/{ty}.json.gz', 'wb') as f: f.write(s)
    n += 1; size += len(s)
top = [[nm, spots['xy'][nm][0], spots['xy'][nm][1]] for nm, _ in spots['streets'].most_common(60)]
meta = {'bounds': [bounds[1], bounds[0], bounds[3], bounds[2]], 'tiles': n, 'bytes': size, 'counts': dict(cnt), 'buildings': nb, 'places': spots['places'], 'pois': spots['pois'], 'streets': top, 'tileRange': [fxmin, fymin, fxmax, fymax], 'index': [f'{a},{b}' for (a, b) in T if any(T[(a, b)].values())]}
json.dump(meta, open(f'{OUT}/meta.json', 'w'), ensure_ascii=False)
print('tiles', n, round(size / 1e6, 2), 'MB', 'range', meta['tileRange'], flush=True)
