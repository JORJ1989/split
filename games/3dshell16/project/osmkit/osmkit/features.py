"""Turns OSMData into rich Feature objects with geometry in lat/lon and (optionally) local metres."""
from . import taxonomy as tx,tagparse as tp,geom as G
from .assemble import multipolygon
AREA_KEYS=('building','landuse','natural','leisure','amenity','tourism','historic','shop','man_made','aeroway','military','place','boundary','landcover','office','craft','healthcare','power')
LINEAR_ONLY={'highway':{'footway','path','cycleway','steps','service','track','bridleway','corridor','pedestrian'}}
class Feature:
    __slots__=('id','osm','tags','type','geom','coords','holes','ftype','ftypes','name')
    def __repr__(s):return 'Feature(%s %s %s)'%(s.osm,s.type,s.name or (s.ftype.id if s.ftype else ''))
    # geometry accessors (lat/lon)
    def centroid(s):
        if s.type=='point':return s.coords[0]
        if s.type=='polygon':
            ll=s.coords;lat0=sum(p[0] for p in ll)/len(ll);lon0=sum(p[1] for p in ll)/len(ll);P=G.LocalProjection(lat0,lon0)
            return P.inv(G.centroid(P.fwd_many(ll)))
        return G.point_along(s.coords,G.path_length(s.coords)/2) if False else s.coords[len(s.coords)//2]
    def bbox(s):return G.bbox(s.coords)
    def length(s):return G.path_length(s.coords)
    def area(s):
        if s.type!='polygon':return 0.0
        P=G.LocalProjection(*s.coords[0]);a=G.area(P.fwd_many(s.coords[:-1] if s.coords[0]==s.coords[-1] else s.coords))
        for h in s.holes:a-=G.area(P.fwd_many(h[:-1]))
        return a
    def to_geojson(s):
        if s.type=='point':g={'type':'Point','coordinates':[s.coords[0][1],s.coords[0][0]]}
        elif s.type=='line':g={'type':'LineString','coordinates':[[p[1],p[0]] for p in s.coords]}
        else:g={'type':'Polygon','coordinates':[[[p[1],p[0]] for p in s.coords]]+[[[p[1],p[0]] for p in h] for h in s.holes]}
        pr=dict(s.tags);pr['@id']=s.osm;
        if s.ftype:pr['@feature']=s.ftype.id
        return {'type':'Feature','id':s.osm,'properties':pr,'geometry':g}
def _is_area(w):
    t=w.tags
    if not w.closed:return False
    if t.get('area')=='yes':return True
    if t.get('area')=='no':return False
    if t.get('highway') in LINEAR_ONLY['highway'] and t.get('area')!='yes':return False
    if t.get('highway') or t.get('barrier') or t.get('waterway') in('river','stream','canal','ditch','drain') or t.get('railway') in('rail','light_rail','subway','tram','narrow_gauge','abandoned','disused'):
        return t.get('area')=='yes'
    if t.get('junction') in('roundabout','circular'):return False
    return any(k in t for k in AREA_KEYS) or t.get('type')=='multipolygon'
def extract(data,tagged_nodes=True,relations=True):
    out=[]
    for w in data.ways.values():
        if not w.tags:continue
        ll=data.way_coords(w)
        if len(ll)<2:continue
        f=Feature();f.id=w.id;f.osm='way/%d'%w.id;f.tags=w.tags;f.holes=[];f.ftypes=tx.classify(w.tags);f.ftype=tx.primary(w.tags) or (f.ftypes[0] if f.ftypes else None);f.name=tp.name(w.tags)
        if _is_area(w) and len(ll)>3:
            f.type='polygon';f.coords=ll
        else:f.type='line';f.coords=ll
        f.geom=None;out.append(f)
    if tagged_nodes:
        for n in data.nodes.values():
            if not n.tags:continue
            f=Feature();f.id=n.id;f.osm='node/%d'%n.id;f.tags=n.tags;f.type='point';f.coords=[(n.lat,n.lon)];f.holes=[];f.ftypes=tx.classify(n.tags);f.ftype=tx.primary(n.tags) or (f.ftypes[0] if f.ftypes else None);f.name=tp.name(n.tags);f.geom=None;out.append(f)
    if relations:
        for r in data.relations.values():
            if r.tags.get('type') in('multipolygon','boundary') :
                for k,(o,holes) in enumerate(multipolygon(data,r)):
                    f=Feature();f.id=r.id;f.osm='relation/%d'%r.id;f.tags=r.tags;f.type='polygon';f.coords=o;f.holes=holes;f.ftypes=tx.classify(r.tags);f.ftype=tx.primary(r.tags) or (f.ftypes[0] if f.ftypes else None);f.name=tp.name(r.tags);f.geom=None;out.append(f)
    return out
def by_category(features):
    d={}
    for f in features:
        c=f.ftype.category if f.ftype else 'untyped';d.setdefault(c,[]).append(f)
    return d
def find(features,text=None,ftype=None,category=None,bbox=None,near=None,radius=None,named=False,tag=None):
    out=[]
    for f in features:
        if named and not f.name:continue
        if ftype and not any(x.id==ftype or x.value==ftype for x in f.ftypes):continue
        if category and not any(x.category==category for x in f.ftypes):continue
        if text and text.lower() not in (f.name or '').lower() and not any(text.lower() in str(v).lower() for v in f.tags.values()):continue
        if tag:
            k,_,v=tag.partition('=')
            if k not in f.tags or (v and f.tags[k]!=v):continue
        c=f.centroid()
        if bbox and not G.bbox_contains(bbox,c):continue
        if near and radius and G.haversine(near,c)>radius:continue
        out.append(f)
    if near:out.sort(key=lambda f:G.haversine(near,f.centroid()))
    return out
