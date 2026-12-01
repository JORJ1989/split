# usage: ext6.py in.pbf out.sqlite
# Pulls everything the game uses out of one OSM extract: roads, rails, rivers, power lines,
# buildings, land cover, named places/businesses and unnamed street furniture ("props").
import osmium, sqlite3, sys, json, array
src, dst = sys.argv[1], sys.argv[2]
db = sqlite3.connect(dst)
db.executescript('''PRAGMA journal_mode=OFF;PRAGMA synchronous=OFF;
CREATE TABLE IF NOT EXISTS lines(id INTEGER PRIMARY KEY, k TEXT, t TEXT, c BLOB);
CREATE TABLE IF NOT EXISTS areas(id INTEGER PRIMARY KEY, k TEXT, t TEXT, c BLOB);
CREATE TABLE IF NOT EXISTS pois(id INTEGER PRIMARY KEY, k TEXT, t TEXT, x INTEGER, y INTEGER);''')
ROADS = {'motorway','trunk','primary','secondary','tertiary','residential','unclassified','service','living_street','road',
 'motorway_link','trunk_link','primary_link','secondary_link','tertiary_link','track','footway','path','cycleway','pedestrian','steps','bridleway'}
UNPAVED = {'unpaved','gravel','dirt','ground','grass','compacted','fine_gravel','earth','mud','sand','pebblestone','rock','wood'}
def num(v):
    try: return float(str(v).split()[0].replace('m','').replace(',', '.'))
    except: return None
def mph(v):
    if not v: return None
    try:
        s = str(v).lower(); n = float(s.split()[0])
        return round(n) if 'mph' in s else round(n * 0.621)
    except: return None
PCAT = ('amenity','shop','tourism','leisure','historic','office','craft','healthcare','emergency','railway','aeroway','man_made','sport','club','public_transport','natural','waterway')
NATURAL = {'peak','waterfall','cave_entrance','spring','arch','saddle','volcano','cliff','rock','beach','bay','cape'}
def poiinfo(t):
    if 'name' not in t: return None
    for c in PCAT:
        if c in t:
            v = t[c]
            if c == 'railway' and v not in ('station','halt'): continue
            if c == 'public_transport' and v != 'station': continue
            if c == 'man_made' and v not in ('tower','water_tower','lighthouse','windmill','silo','observatory','bridge','dam'): continue
            if c == 'natural' and v not in NATURAL: continue
            if c == 'waterway' and v not in ('waterfall','dam','lock_gate','rapids'): continue
            d = {'n': t['name'], 'c': c, 'v': v}
            for a, b in (('brand','br'),('cuisine','cu'),('addr:housenumber','hn'),('addr:street','st'),('addr:city','ci'),('ele','el'),('sport','sp'),('religion','rl'),('opening_hours','oh')):
                if a in t: d[b] = t[a][:60]
            return d
    return None
# unnamed street furniture and landmarks, by code
def propcode(t):
    hw = t.get('highway'); am = t.get('amenity'); mm = t.get('man_made'); pw = t.get('power')
    if hw == 'traffic_signals': return 'sig'
    if hw == 'stop': return 'stop'
    if hw == 'give_way': return 'yield'
    if hw == 'crossing': return 'xing'
    if hw == 'bus_stop' or t.get('public_transport') == 'platform' and t.get('bus') == 'yes': return 'bus'
    if hw == 'street_lamp': return 'lamp'
    if hw == 'milestone': return 'mile'
    if hw == 'speed_camera': return None
    if am == 'bench' or t.get('leisure') == 'picnic_table': return 'bench' if am == 'bench' else 'picnic'
    if am in ('waste_basket', 'recycling', 'waste_disposal'): return 'bin'
    if am == 'post_box': return 'mailbox'
    if am == 'fountain': return 'fountain'
    if am == 'drinking_water': return 'water'
    if am == 'bicycle_parking': return 'bikes'
    if am == 'telephone': return 'phone'
    if am == 'vending_machine': return 'vend'
    if am == 'fire_hydrant' or t.get('emergency') == 'fire_hydrant': return 'hydrant'
    if t.get('leisure') == 'playground': return 'play'
    if t.get('leisure') == 'firepit' or am == 'bbq': return 'fire'
    if t.get('natural') == 'tree': return 'tree'
    if pw == 'tower': return 'pylon'
    if pw == 'pole': return 'upole'
    if pw == 'generator' and t.get('generator:source') == 'wind': return 'wind'
    if pw == 'generator' and t.get('generator:source') == 'solar': return 'solar'
    if mm == 'water_tower': return 'wtower'
    if mm in ('mast', 'tower', 'communications_tower'): return 'mast'
    if mm in ('petroleum_well', 'oil_well'): return 'well'
    if mm == 'silo': return 'silo'
    if mm == 'flagpole': return 'flag'
    if mm == 'lighthouse': return 'lighthouse'
    if mm in ('storage_tank',): return 'tank'
    if mm == 'chimney': return 'chimney'
    if mm == 'windmill': return 'windmill'
    if t.get('advertising') == 'billboard': return 'billboard'
    if t.get('historic') in ('memorial', 'monument', 'wayside_cross', 'cannon', 'marker'): return 'memorial'
    if t.get('tourism') == 'picnic_site': return 'picnic'
    if t.get('tourism') == 'camp_site' or t.get('tourism') == 'camp_pitch': return 'camp'
    if t.get('tourism') == 'viewpoint': return 'view'
    if t.get('tourism') == 'artwork': return 'art'
    if t.get('barrier') in ('gate', 'lift_gate'): return 'gate'
    if t.get('railway') == 'level_crossing': return 'rxing'
    return None
def pack(pts): return array.array('i', [v for p in pts for v in p]).tobytes()
L, A, P = [], [], []
def flush(force=False):
    global L, A, P
    if force or len(L)+len(A)+len(P) > 50000:
        db.executemany('INSERT OR IGNORE INTO lines VALUES(?,?,?,?)', L)
        db.executemany('INSERT OR IGNORE INTO areas VALUES(?,?,?,?)', A)
        db.executemany('INSERT OR IGNORE INTO pois VALUES(?,?,?,?,?)', P)
        db.commit(); L, A, P = [], [], []
def centroid(a):
    xs = ys = cnt = 0
    for outer in a.outer_rings():
        for n in outer: xs += n.x; ys += n.y; cnt += 1
        break
    return (xs // cnt, ys // cnt) if cnt else None
class H(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if not len(t) or not n.location.valid(): return
        if 'place' in t and t['place'] in ('city','town','village','hamlet','suburb','neighbourhood') and 'name' in t:
            d = {'n': t['name'], 'p': t['place']}
            if 'population' in t: d['pop'] = t['population']
            P.append((-n.id, 'place', json.dumps(d), n.location.x, n.location.y))
        else:
            pi = poiinfo(t)
            if pi: P.append((n.id * 4 + 0, 'poi', json.dumps(pi, separators=(',',':')), n.location.x, n.location.y))
            pc = propcode(t)
            if pc:
                extra = ''
                if pc == 'mile' and 'distance' in t: extra = t['distance'][:6]
                P.append((n.id * 4 + 2, 'prop', pc + ('|' + extra if extra else ''), n.location.x, n.location.y))
            if not pi and not pc: return
        flush()
    def way(self, w):
        t = w.tags; hw = t.get('highway'); k = None
        if hw in ROADS: k = 'road'
        elif t.get('railway') in ('rail', 'light_rail', 'tram', 'narrow_gauge'): k = 'rail'
        elif t.get('waterway') in ('river','stream','canal'): k = 'river'
        elif t.get('power') in ('line', 'minor_line'): k = 'power'
        elif t.get('aerialway') in ('chair_lift', 'gondola', 'cable_car', 'drag_lift', 't-bar', 'mixed_lift'): k = 'lift'
        elif t.get('barrier') in ('fence', 'wall', 'hedge', 'retaining_wall', 'guard_rail'): k = 'fence'
        if not k: return
        try: pts = [(nd.location.x, nd.location.y) for nd in w.nodes]
        except osmium.InvalidLocationError: return
        if len(pts) < 2: return
        d = {}
        if k == 'road':
            d['t'] = hw
            if t.get('bridge', 'no') != 'no': d['b'] = 1
            if t.get('tunnel', 'no') != 'no': d['u'] = 1
            if 'name' in t: d['n'] = t['name']
            elif 'ref' in t: d['n'] = t['ref']
            if 'ref' in t: d['r'] = t['ref'][:20]
            if t.get('oneway') == 'yes': d['o'] = 1
            ln = num(t.get('lanes'))
            if ln and 1 <= ln <= 10: d['ln'] = int(ln)
            if t.get('surface') in UNPAVED or t.get('tracktype') in ('grade2','grade3','grade4','grade5'): d['s'] = 1
            ms = mph(t.get('maxspeed'))
            if ms and 5 <= ms <= 85: d['ms'] = ms
            if t.get('covered') == 'yes' or t.get('bridge') == 'covered': d['cv'] = 1
            if t.get('sidewalk') in ('both', 'left', 'right', 'yes'): d['sw'] = 1
            if t.get('lit') == 'yes': d['lt'] = 1
        elif k == 'rail':
            d['t'] = t['railway']
            if t.get('bridge', 'no') != 'no': d['b'] = 1
            if t.get('tunnel', 'no') != 'no': d['u'] = 1
            if t.get('usage') in ('main', 'branch', 'industrial'): d['us'] = t['usage']
        elif k == 'river':
            d['t'] = t['waterway']
            if 'name' in t: d['n'] = t['name']
            if t.get('tunnel', 'no') != 'no': d['u'] = 1
        elif k == 'power': d['t'] = t['power']
        elif k == 'lift': d['t'] = t['aerialway']
        else: d['t'] = t['barrier']
        L.append((w.id, k, json.dumps(d, separators=(',',':')), pack(pts))); flush()
    def area(self, a):
        t = a.tags; k = None; d = {}
        lu = t.get('landuse'); le = t.get('leisure'); na = t.get('natural'); am = t.get('amenity')
        if 'building' in t:
            k = 'b'
            h = num(t.get('height', ''))
            lv = num(t.get('building:levels', ''))
            if h is None and lv: h = lv * 3.2 + 1
            if h: d['h'] = round(h, 1)
            if lv and 0 < lv < 150: d['lv'] = int(lv)
            if t['building'] != 'yes': d['k'] = t['building']
            for tag, key in (('roof:shape', 'rs'), ('building:colour', 'bc'), ('roof:colour', 'rc'), ('building:material', 'm'), ('amenity', 'am'), ('shop', 'sh')):
                if tag in t: d[key] = t[tag][:20]
            if 'name' in t: d['n'] = t['name']
        elif na == 'water' or t.get('waterway') == 'riverbank' or lu in ('reservoir', 'basin'): k = 'w'
        elif na == 'wetland': k = 'wet'
        elif na in ('wood', 'scrub', 'heath') or lu == 'forest': k = 'f'
        elif lu == 'cemetery' or am == 'grave_yard': k = 'cem'
        elif le == 'golf_course': k = 'golf'
        elif lu == 'orchard': k = 'orch'
        elif lu == 'vineyard': k = 'vine'
        elif lu in ('farmland', 'farmyard', 'greenhouse_horticulture', 'plant_nursery'): k = 'a'
        elif lu == 'meadow' or na == 'grassland': k = 'mead'
        elif le in ('pitch', 'track', 'stadium'): k = 'pitch'
        elif le in ('park', 'nature_reserve', 'garden', 'dog_park', 'playground') or lu in ('grass', 'recreation_ground', 'village_green', 'allotments'): k = 'g'
        elif lu in ('quarry', 'landfill') or na in ('bare_rock', 'scree'): k = 'q'
        elif lu == 'construction': k = 'cons'
        elif lu == 'industrial' or lu == 'railway': k = 'ind'
        elif lu in ('commercial', 'retail'): k = 'com'
        elif lu == 'residential': k = 'res'
        elif lu == 'garages': k = 'u'
        elif na in ('beach', 'sand'): k = 's'
        elif am == 'parking': k = 'p'
        pi = poiinfo(t)
        if pi or (k == 'b' and 'name' in t):
            if not pi: pi = {'n': t['name'], 'c': 'building', 'v': t['building']}
            try:
                c = centroid(a)
                if c: P.append((a.id * 4 + 1, 'poi', json.dumps(pi, separators=(',',':')), c[0], c[1]))
            except Exception: pass
        elif not k:
            pc = propcode(t)
            if pc in ('play', 'camp', 'picnic', 'fountain', 'wtower', 'silo', 'tank'):
                try:
                    c = centroid(a)
                    if c: P.append((a.id * 4 + 3, 'prop', pc, c[0], c[1]))
                except Exception: pass
        if not k: return
        try:
            rings = []
            for outer in a.outer_rings():
                rings.append([1] + [v for n in outer for v in (n.x, n.y)])
                for inner in a.inner_rings(outer): rings.append([0] + [v for n in inner for v in (n.x, n.y)])
        except Exception: return
        if not rings: return
        flat = []
        for r in rings: flat += [r[0], (len(r) - 1) // 2] + r[1:]
        A.append((a.id, k, json.dumps(d, separators=(',',':')) if d else '', array.array('i', flat).tobytes())); flush()
H().apply_file(src, locations=True, idx='flex_mem')
flush(True)
for tb in ('lines', 'areas', 'pois'): print(src.split('/')[-1], tb, db.execute(f'select k,count(*) from {tb} group by k').fetchall(), flush=True)
