import osmium, sys, json
from shapely.geometry import Polygon, MultiPolygon
out = []
class H(osmium.SimpleHandler):
    def area(self, a):
        t = a.tags
        if t.get('boundary') != 'administrative' or t.get('admin_level') not in ('4', '6') or a.from_way(): return
        try:
            polys = []
            for o in a.outer_rings():
                ring = [(n.lon, n.lat) for n in o]
                holes = [[(n.lon, n.lat) for n in i] for i in a.inner_rings(o)]
                polys.append(Polygon(ring, holes))
            g = MultiPolygon(polys).simplify(0.002 if t['admin_level'] == '4' else 0.004)
            out.append({'id': a.orig_id(), 'lv': int(t['admin_level']), 'n': t.get('name', ''), 'g': g.__geo_interface__})
        except Exception as e: pass
H().apply_file(sys.argv[1], locations=True, idx='flex_mem')
json.dump(out, open(sys.argv[2], 'w'))
print(sys.argv[1], len(out), [o['n'] for o in out if o['lv'] == 4])
