"""Road graph + routing."""
import heapq,math
from .geom import haversine
from . import tagparse as tp
ROAD=set('motorway trunk primary secondary tertiary unclassified residential motorway_link trunk_link primary_link secondary_link tertiary_link living_street service road track'.split())
PATH=set('footway path steps pedestrian cycleway bridleway corridor'.split())
class Edge:
    __slots__=('a','b','length','speed','way','geom','tags','oneway')
class Graph:
    def __init__(s):s.adj={};s.pos={};s.edges=[]
    def add_edge(s,a,b,length,speed,way,geom,tags,oneway):
        e=Edge();e.a=a;e.b=b;e.length=length;e.speed=speed;e.way=way;e.geom=geom;e.tags=tags;e.oneway=oneway;s.edges.append(e)
        s.adj.setdefault(a,[]).append((b,e,False))
        if not oneway:s.adj.setdefault(b,[]).append((a,e,True))
        return e
    @classmethod
    def from_data(cls,data,mode='drive',highways=None):
        g=cls();hw=highways or (ROAD if mode=='drive' else ROAD|PATH if mode=='walk' else ROAD|{'cycleway','path','track','footway'})
        use={};cnt={}
        for w in data.ways.values():
            h=w.tags.get('highway')
            if h not in hw:continue
            fl=tp.access_flags(w.tags)
            if mode=='drive' and not fl['motor']:continue
            if mode=='walk' and not fl['foot'] and h not in PATH:continue
            if mode=='bike' and not fl['bicycle']:continue
            use[w.id]=w
            for r in w.refs:cnt[r]=cnt.get(r,0)+1
        for w in use.values():
            refs=[r for r in w.refs if r in data.nodes]
            if len(refs)<2:continue
            ow=tp.oneway(w.tags) if mode=='drive' else 0
            if ow==-1:refs=refs[::-1];ow=1
            sp=tp.road_speed(w.tags) if mode=='drive' else (5 if mode=='walk' else 16)
            seg=[refs[0]];L=0
            for i in range(1,len(refs)):
                a,b=data.nodes[refs[i-1]],data.nodes[refs[i]];L+=haversine((a.lat,a.lon),(b.lat,b.lon));seg.append(refs[i])
                if cnt.get(refs[i],0)>1 or i==len(refs)-1:
                    pts=[(data.nodes[x].lat,data.nodes[x].lon) for x in seg]
                    g.pos[seg[0]]=pts[0];g.pos[seg[-1]]=pts[-1]
                    g.add_edge(seg[0],seg[-1],L,sp,w.id,pts,w.tags,bool(ow));seg=[refs[i]];L=0
        return g
    def nearest(s,p,maxd=500):
        best=None
        for n,q in s.pos.items():
            d=abs(q[0]-p[0])*111320+abs(q[1]-p[1])*111320*math.cos(math.radians(p[0]))
            if best is None or d<best[0]:best=(d,n)
        return best[1] if best and best[0]<maxd*1.5 else None
    def route(s,a,b,weight='time',astar=True):
        """weight: 'time' (s) or 'distance' (m). Returns (cost,[node ids],[edges]) or None."""
        def w(e):return e.length if weight=='distance' else e.length/(max(e.speed,1)/3.6)
        vmax=max((e.speed for e in s.edges),default=100)/3.6
        def h(n):
            if not astar:return 0
            d=haversine(s.pos[n],s.pos[b]);return d if weight=='distance' else d/vmax
        pq=[(h(a),0,a)];best={a:0};prev={}
        while pq:
            f,c,n=heapq.heappop(pq)
            if n==b:break
            if c>best.get(n,1e18):continue
            for m,e,rev in s.adj.get(n,()):
                nc=c+w(e)
                if nc<best.get(m,1e18):best[m]=nc;prev[m]=(n,e,rev);heapq.heappush(pq,(nc+h(m),nc,m))
        if b not in best:return None
        path=[b];es=[]
        while path[-1]!=a:
            p,e,rev=prev[path[-1]];es.append((e,rev));path.append(p)
        return best[b],path[::-1],es[::-1]
    def route_geometry(s,es):
        out=[]
        for e,rev in es:
            g=e.geom[::-1] if rev else e.geom;out+= g if not out else g[1:]
        return out
    def components(s):
        seen={};cid=0
        for n in s.pos:
            if n in seen:continue
            cid+=1;st=[n];seen[n]=cid
            while st:
                x=st.pop()
                for m,_,_ in s.adj.get(x,()):
                    if m not in seen:seen[m]=cid;st.append(m)
        return seen
    def reachable(s,a,budget,weight='time'):
        best={a:0};pq=[(0,a)]
        while pq:
            c,n=heapq.heappop(pq)
            if c>best[n]:continue
            for m,e,_ in s.adj.get(n,()):
                nc=c+(e.length if weight=='distance' else e.length/(max(e.speed,1)/3.6))
                if nc<=budget and nc<best.get(m,1e18):best[m]=nc;heapq.heappush(pq,(nc,m))
        return best
    def intersections(s,min_deg=3):
        return [n for n,l in s.adj.items() if len(l)>=min_deg]
    def stats(s):
        L=sum(e.length for e in s.edges);return {'vertices':len(s.pos),'edges':len(s.edges),'km':L/1000,'intersections':len(s.intersections()),'dead_ends':sum(1 for l in s.adj.values() if len(l)==1)}
