"""Multi-pass bbox/filter extraction from PBF or XML into OSMData."""
from .model import *
from .pbf import PBF,iter_block,block_kinds
from .xmlio import read_xml
from .geom import bbox_contains
def tag_filter(spec):
    """spec: callable(tags)->bool | dict key->None/value/list | 'key=value,key2' string."""
    if spec is None:return lambda t:True
    if callable(spec):return spec
    if isinstance(spec,str):
        d={}
        for p in spec.split(','):
            k,_,v=p.partition('=');d.setdefault(k.strip(),[]).append(v.strip() or None)
        spec=d
    def f(t):
        for k,vs in spec.items():
            if k in t and (vs is None or vs==[None] or None in (vs if isinstance(vs,list) else [vs]) or t[k] in (vs if isinstance(vs,(list,set,tuple)) else [vs])):return True
        return False
    return f
def load(path,bbox=None,filter=None,way_filter=None,relations=True,meta=False,progress=None):
    """bbox=(south,west,north,east). Ways touching bbox are returned complete (all their nodes).
    filter: keeps tagged nodes/ways/relations matching; untagged ways always kept if way_filter None and filter None."""
    d=OSMData()
    if path.lower().endswith(('.osm','.xml')):
        els=list(read_xml(path))
        keep=tag_filter(filter) if filter else None
        for e in els:
            if e.kind=='node':d.nodes[e.id]=e
            elif e.kind=='way':d.ways[e.id]=e
            elif relations:d.relations[e.id]=e
        if bbox:
            ins={i for i,n in d.nodes.items() if bbox_contains(bbox,(n.lat,n.lon))}
            d.ways={i:w for i,w in d.ways.items() if any(r in ins for r in w.refs)}
            need={r for w in d.ways.values() for r in w.refs}|ins
            d.nodes={i:n for i,n in d.nodes.items() if i in need}
        return d
    p=PBF(path);d.header=p.read_header();d.bbox=bbox
    wf=tag_filter(way_filter if way_filter is not None else filter)
    inside=set()
    if bbox:
        for raw in p.blocks():
            ks=block_kinds(raw)
            if 'node' in ks:
                for n in iter_block(raw,('node',)):
                    if bbox[0]<=n.lat<=bbox[2] and bbox[1]<=n.lon<=bbox[3]:inside.add(n.id)
            elif ks:break
        if progress:progress('pass1 nodes in bbox: %d'%len(inside))
    need=set();
    for raw in p.blocks():
        ks=block_kinds(raw)
        if 'way' in ks:
            for w in iter_block(raw,('way',),meta):
                if bbox and not any(r in inside for r in w.refs):continue
                if not wf(w.tags) and w.tags!={}:continue
                if filter and not w.tags:continue
                d.ways[w.id]=w;need.update(w.refs)
    if progress:progress('pass2 ways: %d'%len(d.ways))
    for raw in p.blocks():
        ks=block_kinds(raw)
        if 'node' in ks:
            for n in iter_block(raw,('node',),meta):
                if n.id in need:d.nodes[n.id]=n
                elif (not bbox or n.id in inside) and n.tags and (filter is None or tag_filter(filter)(n.tags)):d.nodes[n.id]=n
        elif 'way' in ks or 'relation' in ks:
            if not relations:break
            if 'relation' in ks:
                for r in iter_block(raw,('relation',),meta):
                    if any((m.type=='way' and m.ref in d.ways) or (m.type=='node' and m.ref in d.nodes) for m in r.members):d.relations[r.id]=r
    # relation members' ways not loaded (outside bbox) are left out; multipolygons may be partial
    return d
def load_iter(path,kinds=('node','way','relation'),filter=None,meta=False):
    f=tag_filter(filter) if filter else (lambda t:True)
    if path.lower().endswith(('.osm','.xml')):
        for e in read_xml(path):
            if e.kind in kinds and f(e.tags):yield e
    else:
        for e in PBF(path).elements(kinds,meta):
            if f(e.tags):yield e
