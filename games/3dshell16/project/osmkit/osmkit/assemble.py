"""Multipolygon / ring assembly."""
from .geom import signed_area,point_in_poly
def join_rings(ways):
    """ways: list of node-id lists. Returns (closed_rings, unclosed_fragments)."""
    frags=[list(w) for w in ways if len(w)>1];rings=[];open_=[]
    while frags:
        cur=frags.pop()
        while cur[0]!=cur[-1]:
            for i,f in enumerate(frags):
                if f[0]==cur[-1]:cur=cur+f[1:]
                elif f[-1]==cur[-1]:cur=cur+f[::-1][1:]
                elif f[-1]==cur[0]:cur=f[:-1]+cur
                elif f[0]==cur[0]:cur=f[::-1][:-1]+cur
                else:continue
                frags.pop(i);break
            else:break
        if len(cur)>3 and cur[0]==cur[-1]:rings.append(cur)
        else:open_.append(cur)
    return rings,open_
def multipolygon(data,rel,proj=None):
    """Returns list of (outer_latlon, [holes_latlon]) from a type=multipolygon relation."""
    outer=[];inner=[]
    for m in rel.members:
        if m.type!='way' or m.ref not in data.ways:continue
        (inner if m.role=='inner' else outer).append(data.ways[m.ref].refs)
    o,_=join_rings(outer);i,_=join_rings(inner)
    def ll(r):return [(data.nodes[x].lat,data.nodes[x].lon) for x in r if x in data.nodes]
    O=[ll(r) for r in o];I=[ll(r) for r in i]
    O=[r for r in O if len(r)>3];I=[r for r in I if len(r)>3]
    res=[(r,[]) for r in O]
    for h in I:
        pt=h[0]
        for o_,hs in res:
            if point_in_poly((pt[0],pt[1]),o_):hs.append(h);break
    return res
