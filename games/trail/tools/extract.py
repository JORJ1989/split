"""Pass 1: pull everything the game needs out of the OSM PBF into a pickle (projected metres)."""
import sys, pickle, time, math, numpy as np
sys.path.insert(0, 'tools'); import pbf

SRC = sys.argv[1]; OUT = sys.argv[2]
LAT0, LON0 = 20.6, -157.5
KX = 111320.0 * math.cos(math.radians(LAT0)); KY = 110574.0
BBOX = (-160.35, 18.85, -154.75, 22.30)   # main islands only

def proj(lat, lon): return (lon - LON0) * KX, (lat - LAT0) * KY

POI_RULES = [  # (key, value, poi type)
    ('natural', 'spring', 'spring'), ('amenity', 'drinking_water', 'water'), ('man_made', 'water_tap', 'water'),
    ('amenity', 'water_point', 'water'), ('tourism', 'camp_site', 'camp'), ('amenity', 'shelter', 'shelter'),
    ('tourism', 'wilderness_hut', 'shelter'), ('tourism', 'alpine_hut', 'shelter'), ('natural', 'peak', 'peak'),
    ('natural', 'volcano', 'volcano'), ('waterway', 'waterfall', 'waterfall'), ('tourism', 'viewpoint', 'view'),
    ('highway', 'trailhead', 'trailhead'), ('natural', 'cave_entrance', 'cave'), ('man_made', 'lighthouse', 'lighthouse'),
    ('historic', 'archaeological_site', 'heritage'), ('historic', 'ruins', 'heritage'), ('natural', 'beach', 'beach'),
    ('tourism', 'picnic_site', 'picnic'), ('natural', 'hot_spring', 'spring'), ('natural', 'crater', 'volcano'),
    ('natural', 'arch', 'view'), ('natural', 'saddle', 'saddle'), ('tourism', 'attraction', 'attraction'),
]
LC_RULES = {  # tag -> landcover class name
    ('natural', 'wood'): 'forest', ('landuse', 'forest'): 'forest', ('natural', 'scrub'): 'scrub', ('natural', 'shrubbery'): 'scrub',
    ('natural', 'heath'): 'scrub', ('natural', 'grassland'): 'grass', ('landuse', 'grass'): 'grass', ('landuse', 'meadow'): 'grass',
    ('leisure', 'park'): 'park', ('leisure', 'golf_course'): 'park', ('landuse', 'recreation_ground'): 'park', ('leisure', 'pitch'): 'park',
    ('natural', 'sand'): 'sand', ('natural', 'beach'): 'sand', ('natural', 'bare_rock'): 'rock', ('natural', 'scree'): 'rock',
    ('natural', 'rock'): 'rock', ('natural', 'lava'): 'lava', ('natural', 'water'): 'water', ('landuse', 'reservoir'): 'water',
    ('landuse', 'basin'): 'water', ('natural', 'wetland'): 'wetland', ('landuse', 'farmland'): 'farm', ('landuse', 'orchard'): 'orchard',
    ('landuse', 'plant_nursery'): 'farm', ('landuse', 'farmyard'): 'farm', ('landuse', 'vineyard'): 'orchard',
    ('landuse', 'residential'): 'urban', ('landuse', 'commercial'): 'urban', ('landuse', 'retail'): 'urban',
    ('landuse', 'industrial'): 'urban', ('aeroway', 'aerodrome'): 'urban', ('landuse', 'military'): 'grass', ('landuse', 'cemetery'): 'park',
}
ROADS = {'motorway': 1, 'motorway_link': 1, 'trunk': 1, 'trunk_link': 1, 'primary': 2, 'primary_link': 2, 'secondary': 2,
         'secondary_link': 2, 'tertiary': 3, 'tertiary_link': 3, 'unclassified': 3, 'residential': 3, 'living_street': 3, 'service': 4}
WATERS = {'river': 1, 'stream': 2, 'canal': 3, 'ditch': 3, 'drain': 3}

def trail_class(t):
    h = t.get('highway')
    if h == 'track': return 2
    if h in ('path', 'bridleway'): return 1
    if h == 'steps': return 3
    if h == 'footway':
        if t.get('footway') in ('sidewalk', 'crossing', 'traffic_island', 'access_aisle'): return 0
        return 1
    return 0

t0 = time.time()
nid = []; nlat = []; nlon = []
pois = []; eles = []
ways = {}       # id -> refs (all ways, for relation assembly)
wtag = {}       # id -> tags (interesting only)
rels = []
for item in pbf.iterate(SRC):
    if item[0] == 'nodes':
        _, ids, lat, lon, tagged = item
        nid.append(ids); nlat.append(lat); nlon.append(lon)
        for idx, t in tagged:
            la, lo = float(lat[idx]), float(lon[idx])
            if not (BBOX[0] <= lo <= BBOX[2] and BBOX[1] <= la <= BBOX[3]): continue
            x, y = proj(la, lo)
            for k, v, typ in POI_RULES:
                if t.get(k) == v:
                    pois.append((typ, x, y, t.get('name', ''), t.get('ele', ''), t.get('drinking_water', '')))
                    break
            if 'ele' in t:
                try:
                    e = float(t['ele'].replace('m', '').replace(',', '').strip())
                    if t['ele'].strip().endswith('ft') or "'" in t['ele']: e = None
                except ValueError: e = None
                if e is not None and -5 < e < 4250:
                    eles.append((x, y, e, 1 if t.get('natural') in ('peak', 'volcano') else 0))
    elif item[0] == 'way':
        _, wid, t, refs = item
        if refs is None: continue
        ways[wid] = refs
        if t: wtag[wid] = t
    else:
        _, rid, t, mem = item
        if t.get('type') in ('multipolygon', 'route', 'boundary') : rels.append((rid, t, mem))
print('parsed', round(time.time() - t0), 's', 'ways', len(ways), 'rels', len(rels), 'pois', len(pois), 'eles', len(eles))

nid = np.concatenate(nid); nlat = np.concatenate(nlat); nlon = np.concatenate(nlon)
order = np.argsort(nid); nid = nid[order]; nlat = nlat[order]; nlon = nlon[order]
NX, NY = proj(nlat, nlon)
inb = (nlon >= BBOX[0]) & (nlon <= BBOX[2]) & (nlat >= BBOX[1]) & (nlat <= BBOX[3])

def coords(refs):
    i = np.searchsorted(nid, refs); i = np.clip(i, 0, len(nid) - 1)
    ok = nid[i] == refs
    i = i[ok]
    return np.stack([NX[i], NY[i]], 1), inb[i]

out = dict(trails=[], roads=[], waters=[], coast=[], lc=[], buildings=[], pois=pois, eles=eles, cliffs=[])
for wid, t in wtag.items():
    refs = ways[wid]
    c = None
    def get():
        return coords(refs)
    if t.get('natural') == 'coastline':
        c, b = get(); out['coast'].append(c); continue
    tc = trail_class(t)
    if tc:
        c, b = get()
        if b.any(): out['trails'].append((tc, c, t.get('name', ''), t.get('sac_scale', ''), wid))
        continue
    if t.get('highway') in ROADS:
        c, b = get()
        if b.any(): out['roads'].append((ROADS[t['highway']], c, t.get('name', '')))
        continue
    if t.get('waterway') in WATERS:
        c, b = get()
        if b.any(): out['waters'].append((WATERS[t['waterway']], c, t.get('name', '')))
        continue
    if t.get('natural') == 'cliff':
        c, b = get()
        if b.any(): out['cliffs'].append(c)
    if 'building' in t and refs[0] == refs[-1] and len(refs) >= 4:
        c, b = get()
        if b.any():
            h = 0.0
            try: h = float(t.get('height', '0').split()[0])
            except ValueError: pass
            if not h:
                try: h = float(t.get('building:levels', '0')) * 3.2
                except ValueError: h = 0
            out['buildings'].append((c[:-1], h, t.get('building')))
        continue
    for k, v in t.items():
        cls = LC_RULES.get((k, v))
        if cls and refs[0] == refs[-1]:
            c, b = get()
            if b.any(): out['lc'].append((cls, [c], []))
            break
    # POIs that are areas (campsites, waterfalls as ways)
    for k, v, typ in POI_RULES:
        if t.get(k) == v:
            if c is None: c, b = get()
            if len(c) and b.any():
                m = c.mean(0); out['pois'].append((typ, m[0], m[1], t.get('name', ''), t.get('ele', ''), ''))
            break

# multipolygon relations -> landcover; route=hiking -> trail names
names_by_way = {}
for rid, t, mem in rels:
    if t.get('type') == 'route' and t.get('route') in ('hiking', 'foot') and t.get('name'):
        for typ, m, role in mem:
            if typ == 1: names_by_way.setdefault(m, t['name'])
        continue
    if t.get('type') != 'multipolygon': continue
    cls = None
    for k, v in t.items():
        cls = LC_RULES.get((k, v))
        if cls: break
    if not cls: continue
    outer = [coords(ways[m])[0] for typ, m, role in mem if typ == 1 and m in ways and role != 'inner']
    inner = [coords(ways[m])[0] for typ, m, role in mem if typ == 1 and m in ways and role == 'inner']
    out['lc'].append((cls, outer, inner))
out['trail_route_names'] = names_by_way
print('trails', len(out['trails']), 'roads', len(out['roads']), 'waters', len(out['waters']), 'coast', len(out['coast']),
      'lc', len(out['lc']), 'buildings', len(out['buildings']), 'pois', len(out['pois']), 'cliffs', len(out['cliffs']), round(time.time() - t0), 's')
pickle.dump(out, open(OUT, 'wb'), protocol=4)
