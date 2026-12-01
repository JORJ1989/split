import sqlite3, json, glob, gzip, numpy as np, sys
from shapely.geometry import shape, LineString, mapping, Point
from shapely.ops import unary_union
db = sqlite3.connect('/home/user/w6/world.sqlite')
PT = {'city': 0, 'town': 1, 'village': 2, 'hamlet': 3, 'suburb': 4, 'neighbourhood': 5}
places = []
for t, x, y in db.execute("SELECT t,x,y FROM pois WHERE k='place'"):
    d = json.loads(t)
    try: pop = int(str(d.get('pop', '0')).replace(',', '').split()[0])
    except: pop = 0
    places.append([round(x / 100), round(y / 100), d['n'], PT.get(d['p'], 5), pop])
print('places', len(places))
MR = {'motorway': 0, 'trunk': 1, 'primary': 2}
roads = []
for t, c in db.execute("SELECT t,c FROM lines WHERE k='road'"):
    if not ('"motorway"' in t or '"trunk"' in t or '"primary"' in t): continue
    d = json.loads(t)
    if d['t'] not in MR: continue
    a = np.frombuffer(c, dtype=np.int32).reshape(-1, 2) / 1e7
    ls = LineString(a).simplify(0.0012)
    q = np.round(np.array(ls.coords) * 1e4).astype(int)
    if len(q) < 2: continue
    flat = [MR[d['t']], int(q[0, 0]), int(q[0, 1])] + np.diff(q, axis=0).ravel().tolist()
    roads.append(flat)
print('roads', len(roads))
B = []
for f in glob.glob('/home/user/w6/bounds/*.json'): B += json.load(open(f))
seen = {}; 
for b in B: seen[b['id']] = b
B = list(seen.values())
states = {b['n']: shape(b['g']) for b in B if b['lv'] == 4}
counties = [b for b in B if b['lv'] == 6]
# fill missing states from counties: counties whose centroid is not in a known state and whose name suggests nothing; assign by file
want = ['West Virginia', 'Kentucky', 'Maryland', 'Ohio', 'Pennsylvania', 'Virginia']
byfile = {}
for f in glob.glob('/home/user/w6/bounds/*.json'):
    st = {'kentucky': 'Kentucky', 'pennsylvania': 'Pennsylvania'}.get(f.split('/')[-1][:-5])
    if st and st not in states:
        parts = []
        for b in json.load(open(f)):
            if b['lv'] != 6: continue
            g = shape(b['g']); c = g.representative_point()
            if any(s.contains(c) for s in states.values()): continue
            parts.append(g.buffer(0.003))
        if parts:
            u = unary_union(parts).buffer(-0.003)
            from shapely.geometry import Polygon as Pg, MultiPolygon as MPg
            ps = [u] if u.geom_type == 'Polygon' else list(u.geoms)
            states[st] = MPg([Pg(q.exterior) for q in ps if q.area > 0.001]).simplify(0.002); print('built', st, 'from', len(parts), 'counties')
def rings(g):
    out = []
    polys = [g] if g.geom_type == 'Polygon' else list(g.geoms) if hasattr(g, 'geoms') else []
    for p in polys:
        if p.geom_type != 'Polygon': continue
        for r in [p.exterior] + list(p.interiors):
            q = np.round(np.array(r.coords) * 1e4).astype(int)
            if len(q) > 3: out.append([int(q[0, 0]), int(q[0, 1])] + np.diff(q, axis=0).ravel().tolist())
    return out
# counties: keep those whose point lies in one of our states
cty = []
for b in counties:
    g = shape(b['g']); c = g.representative_point()
    st = next((n for n, s in states.items() if s.contains(c)), None)
    if st: cty.append({'n': b['n'], 's': st, 'r': rings(g.simplify(0.003))})
out = {'places': places, 'roads': roads, 'states': [{'n': n, 'r': rings(g)} for n, g in states.items()], 'counties': cty}
s = json.dumps(out, separators=(',', ':'), ensure_ascii=False).encode()
open('/home/user/w6/map.json', 'wb').write(s); open('/home/user/w6/map.json.gz', 'wb').write(gzip.compress(s, 9))
print('states', list(states), 'counties', len(cty), 'size', len(s), len(gzip.compress(s)))
