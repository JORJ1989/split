"""Uniform-grid spatial index over bounding boxes (planar or lat/lon)."""
import math
class GridIndex:
    def __init__(s,cell):s.cell=cell;s.g={};s.items={};s.n=0
    def _cells(s,b):
        c=s.cell
        for i in range(int(b[0]//c),int(b[2]//c)+1):
            for j in range(int(b[1]//c),int(b[3]//c)+1):yield (i,j)
    def insert(s,obj,b):
        k=s.n;s.n+=1;s.items[k]=(obj,b)
        for c in s._cells(b):s.g.setdefault(c,[]).append(k)
        return k
    def insert_point(s,obj,p):return s.insert(obj,(p[0],p[1],p[0],p[1]))
    def query(s,b):
        seen=set();out=[]
        for c in s._cells(b):
            for k in s.g.get(c,()):
                if k in seen:continue
                seen.add(k);o,ob=s.items[k]
                if not(ob[2]<b[0] or b[2]<ob[0] or ob[3]<b[1] or b[3]<ob[1]):out.append(o)
        return out
    def radius(s,p,r,center=lambda o,b:((b[0]+b[2])/2,(b[1]+b[3])/2)):
        res=[]
        for o in s.query((p[0]-r,p[1]-r,p[0]+r,p[1]+r)):
            pass
        for c in s._cells((p[0]-r,p[1]-r,p[0]+r,p[1]+r)):
            for k in s.g.get(c,()):
                o,b=s.items[k];q=center(o,b);d=math.dist(p,q)
                if d<=r:res.append((d,o))
        seen=set();out=[]
        for d,o in sorted(res,key=lambda t:t[0]):
            if id(o) in seen:continue
            seen.add(id(o));out.append((d,o))
        return out
    def nearest(s,p,maxr=5000,n=1):
        r=s.cell
        while r<=maxr:
            h=s.radius(p,r)
            if len(h)>=n:return h[:n]
            r*=2
        return s.radius(p,maxr)[:n]
