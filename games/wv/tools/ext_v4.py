# v4: pull real-world features the base tiles do not carry (cooling towers, memorials, historical markers,
# waterfalls, roller coasters, runways, bridge structures, stadiums, pools, golf greens, dams, cliffs ...)
import osmium, sys, json, math
src, out = sys.argv[1], sys.argv[2]
N = 16384; Q = 4096
def tq(lon, lat):
    r = math.radians(lat); fx = (lon + 180) / 360 * N; fy = (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * N
    return fx, fy
def num(s):
    try: return float(str(s).split()[0].replace(',', '').rstrip('m').replace("'", ''))
    except Exception: return 0
def clip(s, n=220): return (s or '')[:n]
F = []
def pt(k, lon, lat, *a):
    fx, fy = tq(lon, lat); tx, ty = int(fx), int(fy)
    F.append([tx, ty, k, round((fx - tx) * Q), round((fy - ty) * Q), *a])
def line(k, locs, *a):
    if len(locs) < 2: return
    fx0, fy0 = tq(*locs[0]); tx, ty = int(fx0), int(fy0); pts = []
    for lon, lat in locs:
        fx, fy = tq(lon, lat); pts += [round((fx - tx) * Q), round((fy - ty) * Q)]
    F.append([tx, ty, k, pts, *a])
MEMT = {'statue', 'bust', 'obelisk', 'plaque', 'stone', 'war_memorial', 'cross', 'stele', 'stolperstein', 'sculpture', 'blue_plaque', 'ghost_bike', 'bench'}
class H(osmium.SimpleHandler):
    def node(self, n):
        t = n.tags
        if not t: return
        g = t.get; lon, lat = n.location.lon, n.location.lat
        hi = g('historic'); mm = g('man_made'); na = g('natural'); tour = g('tourism')
        if g('tower:type') == 'cooling': pt('cool', lon, lat, num(g('height')) or 0, 0, clip(g('name'), 60)); return
        if hi in ('memorial', 'monument'):
            mt = g('memorial') or ('monument' if hi == 'monument' else '')
            pt('mem', lon, lat, mt if mt in MEMT or mt == 'monument' else 'other', clip(g('name'), 80), clip(g('inscription'))); return
        if hi == 'marker' or (tour == 'information' and g('information') == 'board' and g('board_type') in ('history', 'historic')) or g('memorial') == 'plaque' and hi:
            pt('mark', lon, lat, clip(g('name'), 80), clip(g('inscription') or g('description'))); return
        if hi == 'cannon': pt('cannon', lon, lat); return
        if hi in ('locomotive', 'aircraft', 'tank', 'ship', 'railway_car'): pt('display', lon, lat, hi, clip(g('name'), 60)); return
        if g('waterway') == 'waterfall': pt('fall', lon, lat, num(g('height')), clip(g('name'), 60)); return
        if na == 'arch': pt('arch', lon, lat, clip(g('name'), 60)); return
        if na == 'cave_entrance': pt('cave', lon, lat, clip(g('name'), 60)); return
        if mm in ('adit', 'mineshaft'): pt('adit' if mm == 'adit' else 'shaft', lon, lat, clip(g('name'), 60)); return
        if mm == 'telescope': pt('scope', lon, lat, num(g('diameter')) or 10, clip(g('name'), 60)); return
        if mm == 'watermill' or hi == 'mill' or (mm == 'windmill' and hi): pt('mill', lon, lat, clip(g('name'), 60)); return
        if g('barrier') == 'toll_booth': pt('toll', lon, lat, clip(g('name'), 60)); return
        if g('craft') in ('distillery', 'winery', 'brewery'): pt(g('craft'), lon, lat, clip(g('name'), 60)); return
        if g('shop') == 'farm' or g('amenity') == 'marketplace': pt('farmstand', lon, lat, clip(g('name'), 60)); return
        if tour == 'artwork' and g('artwork_type') in ('statue', 'sculpture', 'mural', 'bust'): pt('art', lon, lat, g('artwork_type'), clip(g('name'), 60)); return
        if mm == 'tower' and g('tower:type') in ('observation', 'bell_tower', 'clock', 'lighting', 'watchtower', 'fire'): pt('otower', lon, lat, g('tower:type'), num(g('height')), clip(g('name'), 60)); return
        if g('amenity') == 'bandstand' or g('leisure') == 'bandstand' or g('building') == 'gazebo': pt('gazebo', lon, lat); return
        if g('highway') == 'speed_camera': pt('cam', lon, lat); return
        if g('traffic_calming') in ('bump', 'hump', 'table'): pt('bump', lon, lat); return
        if g('railway') == 'crossing': pt('pxing', lon, lat); return
        if g('man_made') == 'cross' or g('summit:cross') == 'yes': pt('xcross', lon, lat); return
        if g('amenity') == 'clock': pt('clock', lon, lat); return
    def way(self, w):
        t = w.tags
        if not t: return
        g = t.get
        try: locs = [(n.location.lon, n.location.lat) for n in w.nodes]
        except Exception: return
        if len(locs) < 2: return
        closed = w.nodes[0].ref == w.nodes[-1].ref and len(locs) > 3
        hi = g('historic'); mm = g('man_made'); le = g('leisure'); ae = g('aeroway')
        if g('tower:type') == 'cooling' and closed:
            lon = sum(p[0] for p in locs[:-1]) / (len(locs) - 1); lat = sum(p[1] for p in locs[:-1]) / (len(locs) - 1)
            fx, fy = tq(lon, lat); r = max(math.hypot(*(a - b for a, b in zip(tq(*p), (fx, fy)))) for p in locs) * 1900.8
            pt('cool', lon, lat, num(g('height')), round(r, 1), clip(g('name'), 60)); return
        if g('roller_coaster') == 'track' or g('attraction') == 'roller_coaster' and not closed: line('coaster', locs, num(g('height')), clip(g('name'), 60)); return
        if g('railway') == 'funicular': line('incline', locs, clip(g('name'), 60)); return
        if g('highway') or g('railway'):
            bs = g('bridge:structure')
            if g('bridge') and bs in ('arch', 'suspension', 'truss', 'cable-stayed', 'cantilever', 'girder', 'beam', 'viaduct'):
                line('bstruct', locs, bs, clip(g('name') or g('bridge:name'), 60), 1 if g('railway') else 0)
            if g('railway') == 'platform': line('platform', locs)
            if g('highway') == 'raceway' or le == 'track' and g('sport') in ('horse_racing',): line('track', locs, g('sport') or 'motor')
            return
        if le == 'track' and closed: line('track', locs, g('sport') or 'running'); return
        if g('natural') == 'cliff': line('cliff', locs, num(g('height'))); return
        if g('waterway') in ('dam', 'weir', 'lock_gate'): line(g('waterway'), locs, clip(g('name'), 60)); return
        if mm in ('pier', 'breakwater', 'groyne'): line(mm, locs, 1 if closed else 0); return
        if ae in ('runway', 'taxiway'): line(ae, locs, num(g('width')) or (45 if ae == 'runway' else 15), clip(g('ref'), 12), g('surface') or ''); return
        if ae in ('apron', 'helipad') and closed: line(ae, locs); return
        if not closed: return
        if le == 'stadium': line('stadium', locs, clip(g('name'), 60), g('sport') or ''); return
        if le == 'swimming_pool' or g('amenity') == 'swimming_pool': line('pool', locs); return
        gf = g('golf')
        if gf in ('green', 'bunker', 'tee', 'fairway', 'water_hazard'): line('golf_' + gf, locs); return
        if mm == 'storage_tank' or mm == 'silo' and g('building'): line('tankw', locs, g('content') or '', num(g('height'))); return
        if mm in ('wastewater_plant',) or g('man_made') == 'clarifier': return
        if g('power') in ('plant', 'generator') and g('plant:source', g('generator:source')) == 'solar': line('solarf', locs); return
        if g('landuse') == 'landfill': line('landfill', locs); return
        if le == 'marina': line('marina', locs); return
        if g('amenity') == 'parking' and g('parking') == 'multi-storey': return
        if g('building') == 'grandstand' or le == 'grandstand': line('grandstand', locs); return
        if g('amenity') == 'grave_yard': return
        if g('leisure') == 'pitch' and g('sport') == 'tennis': line('tennis', locs); return
        if g('leisure') == 'pitch' and g('sport') in ('baseball', 'softball'): line('ballfield', locs); return
        if g('leisure') == 'pitch' and g('sport') in ('american_football', 'soccer'): line('field', locs, g('sport')); return
        if g('leisure') == 'pitch' and g('sport') == 'basketball': line('bball', locs); return
h = H(); h.apply_file(src, locations=True, idx='flex_mem')
json.dump(F, open(out, 'w'))
from collections import Counter
print(src.split('/')[-1], len(F), Counter(f[2] for f in F).most_common())
