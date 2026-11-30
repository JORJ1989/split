"""Exporters."""
import json,csv,io
from . import geom as G,tagparse as tp
def geojson(features,path=None):
    d={'type':'FeatureCollection','features':[f.to_geojson() for f in features]}
    if path:open(path,'w').write(json.dumps(d))
    return d
def csv_points(features,path):
    with open(path,'w',newline='',encoding='utf8') as fh:
        w=csv.writer(fh);w.writerow(['osm','type','feature','name','lat','lon','address','phone','website','hours'])
        for f in features:
            c=f.centroid();w.writerow([f.osm,f.type,f.ftype.id if f.ftype else '',f.name or '',round(c[0],7),round(c[1],7),tp.address(f.tags),tp.phone(f.tags.get('phone') or f.tags.get('contact:phone')) or '',tp.website(f.tags) or '',f.tags.get('opening_hours','')])
def game_json(features,origin=None,path=None,round_to=2,simplify=0.5):
    """Local-metre scene JSON: {origin,roads,buildings,water,areas,pois}. x=east,y=north."""
    pts=[f.centroid() for f in features] or [(0,0)]
    o=origin or (sum(p[0] for p in pts)/len(pts),sum(p[1] for p in pts)/len(pts));P=G.LocalProjection(*o)
    def pr(c):
        xy=P.fwd_many(c)
        if simplify and len(xy)>3:xy=G.rdp(xy,simplify)
        return [[round(x,round_to),round(y,round_to)] for x,y in xy]
    sc={'origin':o,'roads':[],'paths':[],'rails':[],'waterways':[],'buildings':[],'water':[],'green':[],'areas':[],'pois':[]}
    for f in features:
        t=f.tags
        if f.type=='line':
            if 'highway' in t:(sc['paths'] if t['highway'] in('footway','path','cycleway','steps','bridleway','pedestrian','corridor') else sc['roads']).append({'h':t['highway'],'w':round(tp.road_width(t),1),'ow':tp.oneway(t),'ms':tp.road_speed(t),'n':f.name,'br':t.get('bridge') not in(None,'no'),'tn':t.get('tunnel') not in(None,'no'),'p':pr(f.coords)})
            elif 'railway' in t:sc['rails'].append({'k':t['railway'],'p':pr(f.coords)})
            elif 'waterway' in t:sc['waterways'].append({'k':t['waterway'],'n':f.name,'p':pr(f.coords)})
        elif f.type=='polygon':
            a={'p':pr(f.coords)[:-1],'h':[pr(h)[:-1] for h in f.holes]}
            if 'building' in t:a.update({'ht':round(tp.height(t,default=(f.ftype.height if f.ftype and f.ftype.height else 7)),1),'n':f.name,'k':t['building'],'c':tp.building_colour(t),'roof':t.get('roof:shape')});sc['buildings'].append(a)
            elif t.get('natural')=='water' or 'water' in t or t.get('landuse') in('reservoir','basin'):sc['water'].append(a)
            elif t.get('natural') in('wood','scrub','grassland','heath') or t.get('landuse') in('forest','meadow','grass','farmland','orchard','vineyard','recreation_ground','village_green','cemetery') or t.get('leisure') in('park','garden','pitch','golf_course','playground','nature_reserve'):a['k']=t.get('natural') or t.get('landuse') or t.get('leisure');sc['green'].append(a)
            else:a['k']=f.ftype.id if f.ftype else '';sc['areas'].append(a)
        if (f.name or (f.ftype and f.ftype.geom=='poi')) and f.ftype and f.ftype.category not in('surface','cuisine','religion','access','structure'):
            c=P.fwd(f.centroid());sc['pois'].append({'id':f.osm,'k':f.ftype.id,'cat':f.ftype.category,'n':f.name,'x':round(c[0],1),'y':round(c[1],1),'ad':tp.address(t) or None,'ph':tp.phone(t.get('phone')),'oh':t.get('opening_hours')})
    if path:open(path,'w').write(json.dumps(sc,separators=(',',':')))
    return sc
def game_js(features,var='OSM',**k):
    return 'const %s=%s;\n'%(var,json.dumps(game_json(features,**k),separators=(',',':')))
def obj_mesh(features,path,origin=None):
    """Extruded building OBJ (ear-clipping)."""
    pts=[f.centroid() for f in features if f.type=='polygon'] or [(0,0)];o=origin or pts[0];P=G.LocalProjection(*o);v=[];fc=[]
    for f in features:
        if f.type!='polygon' or 'building' not in f.tags:continue
        xy=G.ensure_ccw(P.fwd_many(f.coords[:-1]));h=tp.height(f.tags,default=f.ftype.height or 7) ;mh=tp.min_height(f.tags);b=len(v)
        for x,y in xy:v.append((x,mh,-y))
        for x,y in xy:v.append((x,h,-y))
        n=len(xy)
        for i in range(n):j=(i+1)%n;fc.append((b+i+1,b+j+1,b+n+j+1,b+n+i+1))
        for t in G.triangulate(xy):fc.append((b+n+t[0]+1,b+n+t[2]+1,b+n+t[1]+1))
    with open(path,'w') as fh:
        for x,y,z in v:fh.write('v %.2f %.2f %.2f\n'%(x,y,z))
        for f in fc:fh.write('f '+' '.join(map(str,f))+'\n')
    return len(v),len(fc)
