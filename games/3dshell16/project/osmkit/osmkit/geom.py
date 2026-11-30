"""Geometry helpers. Points are (lat,lon) unless a function says (x,y)."""
import math
R=6371008.8
def haversine(a,b):
    p1,p2=math.radians(a[0]),math.radians(b[0]);dl=math.radians(b[1]-a[1]);dp=p2-p1
    h=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2*R*math.asin(min(1,math.sqrt(h)))
def bearing(a,b):
    p1,p2=math.radians(a[0]),math.radians(b[0]);dl=math.radians(b[1]-a[1])
    y=math.sin(dl)*math.cos(p2);x=math.cos(p1)*math.sin(p2)-math.sin(p1)*math.cos(p2)*math.cos(dl)
    return (math.degrees(math.atan2(y,x))+360)%360
def destination(a,brg,dist):
    d=dist/R;b=math.radians(brg);p1=math.radians(a[0]);l1=math.radians(a[1])
    p2=math.asin(math.sin(p1)*math.cos(d)+math.cos(p1)*math.sin(d)*math.cos(b))
    l2=l1+math.atan2(math.sin(b)*math.sin(d)*math.cos(p1),math.cos(d)-math.sin(p1)*math.sin(p2))
    return (math.degrees(p2),(math.degrees(l2)+540)%360-180)
def midpoint(a,b):return ((a[0]+b[0])/2,(a[1]+b[1])/2)
def path_length(pts):return sum(haversine(pts[i],pts[i+1]) for i in range(len(pts)-1))
def bbox(pts):
    la=[p[0] for p in pts];lo=[p[1] for p in pts];return (min(la),min(lo),max(la),max(lo))
def bbox_union(a,b):return (min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3]))
def bbox_intersects(a,b):return not(a[2]<b[0] or b[2]<a[0] or a[3]<b[1] or b[3]<a[1])
def bbox_contains(b,p):return b[0]<=p[0]<=b[2] and b[1]<=p[1]<=b[3]
def bbox_expand(b,m):
    dl=m/111320.0;dn=m/(111320.0*max(0.01,math.cos(math.radians((b[0]+b[2])/2))))
    return (b[0]-dl,b[1]-dn,b[2]+dl,b[3]+dn)
def bbox_around(p,r):return bbox_expand((p[0],p[1],p[0],p[1]),r)
class LocalProjection:
    """Equirectangular projection to metres around an origin: x=east, y=north."""
    def __init__(s,lat0,lon0):
        s.lat0=lat0;s.lon0=lon0;s.kx=math.radians(1)*R*math.cos(math.radians(lat0));s.ky=math.radians(1)*R
    def fwd(s,p):return ((p[1]-s.lon0)*s.kx,(p[0]-s.lat0)*s.ky)
    def inv(s,xy):return (s.lat0+xy[1]/s.ky,s.lon0+xy[0]/s.kx)
    def fwd_many(s,pts):return [s.fwd(p) for p in pts]
def mercator(p):
    x=math.radians(p[1])*6378137.0;y=math.log(math.tan(math.pi/4+math.radians(max(-85.0511,min(85.0511,p[0])))/2))*6378137.0;return x,y
def mercator_inv(xy):
    return (math.degrees(2*math.atan(math.exp(xy[1]/6378137.0))-math.pi/2),math.degrees(xy[0]/6378137.0))
def tile_xy(p,z):
    n=2**z;x=int((p[1]+180)/360*n);r=math.radians(p[0]);y=int((1-math.asinh(math.tan(r))/math.pi)/2*n);return x,y
def utm_zone(lon):return int((lon+180)//6)+1
def signed_area(xy):
    a=0.0;n=len(xy)
    for i in range(n):
        x1,y1=xy[i];x2,y2=xy[(i+1)%n];a+=x1*y2-x2*y1
    return a/2
def area(xy):return abs(signed_area(xy))
def is_ccw(xy):return signed_area(xy)>0
def ensure_ccw(xy):return xy if is_ccw(xy) else xy[::-1]
def ensure_cw(xy):return xy[::-1] if is_ccw(xy) else xy
def perimeter(xy):return sum(math.dist(xy[i],xy[(i+1)%len(xy)]) for i in range(len(xy)))
def centroid(xy):
    a=signed_area(xy)
    if abs(a)<1e-9:
        return (sum(p[0] for p in xy)/len(xy),sum(p[1] for p in xy)/len(xy))
    cx=cy=0.0;n=len(xy)
    for i in range(n):
        x1,y1=xy[i];x2,y2=xy[(i+1)%n];c=x1*y2-x2*y1;cx+=(x1+x2)*c;cy+=(y1+y2)*c
    return (cx/(6*a),cy/(6*a))
def point_in_poly(p,xy):
    x,y=p;ins=False;n=len(xy);j=n-1
    for i in range(n):
        xi,yi=xy[i];xj,yj=xy[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi+1e-300)+xi:ins=not ins
        j=i
    return ins
def point_in_poly_holes(p,outer,holes=()):
    return point_in_poly(p,outer) and not any(point_in_poly(p,h) for h in holes)
def seg_point_dist(p,a,b):
    ax,ay=a;bx,by=b;px,py=p;dx=bx-ax;dy=by-ay;l=dx*dx+dy*dy
    t=0 if l==0 else max(0,min(1,((px-ax)*dx+(py-ay)*dy)/l))
    return math.hypot(px-ax-t*dx,py-ay-t*dy),t,(ax+t*dx,ay+t*dy)
def nearest_on_line(p,line):
    best=(1e18,0,None,0)
    for i in range(len(line)-1):
        d,t,q=seg_point_dist(p,line[i],line[i+1])
        if d<best[0]:best=(d,i+t,q,i)
    return best  # dist, fractional index, point, segment
def seg_intersect(a,b,c,d):
    def cr(o,p,q):return (p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0])
    d1=cr(c,d,a);d2=cr(c,d,b);d3=cr(a,b,c);d4=cr(a,b,d)
    if ((d1>0)!=(d2>0)) and ((d3>0)!=(d4>0)):
        t=d1/(d1-d2);return (a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
    return None
def rdp(pts,eps):
    if len(pts)<3:return list(pts)
    keep=[False]*len(pts);keep[0]=keep[-1]=True;st=[(0,len(pts)-1)]
    while st:
        i,j=st.pop();md=0;mi=-1
        for k in range(i+1,j):
            d=seg_point_dist(pts[k],pts[i],pts[j])[0]
            if d>md:md=d;mi=k
        if md>eps:keep[mi]=True;st+=[(i,mi),(mi,j)]
    return [p for p,k in zip(pts,keep) if k]
def resample(line,step):
    out=[line[0]];acc=0.0
    for i in range(len(line)-1):
        a,b=line[i],line[i+1];l=math.dist(a,b)
        while acc+l>=step and l>0:
            t=(step-acc)/l;a=(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]));l=math.dist(a,b);out.append(a);acc=0
        acc+=l
    if out[-1]!=line[-1]:out.append(line[-1])
    return out
def point_along(line,dist):
    for i in range(len(line)-1):
        l=math.dist(line[i],line[i+1])
        if dist<=l and l>0:
            t=dist/l;return (line[i][0]+t*(line[i+1][0]-line[i][0]),line[i][1]+t*(line[i+1][1]-line[i][1]))
        dist-=l
    return line[-1]
def offset_line(line,d):
    """Parallel offset (left positive) with mitred joins, metres."""
    n=len(line)
    if n<2:return list(line)
    out=[];nm=[]
    for i in range(n-1):
        dx=line[i+1][0]-line[i][0];dy=line[i+1][1]-line[i][1];l=math.hypot(dx,dy) or 1;nm.append((-dy/l,dx/l))
    for i in range(n):
        if i==0:v=nm[0];k=1
        elif i==n-1:v=nm[-1];k=1
        else:
            a,b=nm[i-1],nm[i];sx,sy=a[0]+b[0],a[1]+b[1];sl=math.hypot(sx,sy)
            if sl<1e-9:v=a;k=1
            else:v=(sx/sl,sy/sl);k=min(3,1/max(0.3,v[0]*a[0]+v[1]*a[1]))
        out.append((line[i][0]+v[0]*d*k,line[i][1]+v[1]*d*k))
    return out
def convex_hull(pts):
    P=sorted(set(pts))
    if len(P)<3:return P
    def cr(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[]
    for p in P:
        while len(lo)>1 and cr(lo[-2],lo[-1],p)<=0:lo.pop()
        lo.append(p)
    up=[]
    for p in reversed(P):
        while len(up)>1 and cr(up[-2],up[-1],p)<=0:up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
def oriented_bbox(xy):
    """Min-area rectangle: returns (cx,cy,w,h,angle_rad)."""
    h=convex_hull(xy);best=None
    if len(h)<3:return None
    for i in range(len(h)):
        a,b=h[i],h[(i+1)%len(h)];ang=math.atan2(b[1]-a[1],b[0]-a[0]);c,s=math.cos(-ang),math.sin(-ang)
        r=[(x*c-y*s,x*s+y*c) for x,y in h];x0=min(p[0] for p in r);x1=max(p[0] for p in r);y0=min(p[1] for p in r);y1=max(p[1] for p in r)
        ar=(x1-x0)*(y1-y0)
        if best is None or ar<best[0]:best=(ar,ang,x0,x1,y0,y1)
    _,ang,x0,x1,y0,y1=best;cx,cy=(x0+x1)/2,(y0+y1)/2;c,s=math.cos(ang),math.sin(ang)
    return (cx*c-cy*s,cx*s+cy*c,x1-x0,y1-y0,ang)
def clip_polygon_rect(poly,r):
    """Sutherland–Hodgman against rect (x0,y0,x1,y1)."""
    x0,y0,x1,y1=r
    def run(pts,inside,inter):
        out=[]
        for i in range(len(pts)):
            a=pts[i-1];b=pts[i]
            if inside(b):
                if not inside(a):out.append(inter(a,b))
                out.append(b)
            elif inside(a):out.append(inter(a,b))
        return out
    def ix(x):return lambda a,b:(x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))
    def iy(y):return lambda a,b:(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y)
    p=poly
    for ins,it in ((lambda q:q[0]>=x0,ix(x0)),(lambda q:q[0]<=x1,ix(x1)),(lambda q:q[1]>=y0,iy(y0)),(lambda q:q[1]<=y1,iy(y1))):
        if not p:break
        p=run(p,ins,it)
    return p
def clip_line_rect(line,r):
    x0,y0,x1,y1=r;out=[];cur=[]
    def inside(p):return x0<=p[0]<=x1 and y0<=p[1]<=y1
    for i in range(len(line)-1):
        a,b=line[i],line[i+1]
        # Liang-Barsky
        dx=b[0]-a[0];dy=b[1]-a[1];t0,t1=0.0,1.0;ok=True
        for p,q in ((-dx,a[0]-x0),(dx,x1-a[0]),(-dy,a[1]-y0),(dy,y1-a[1])):
            if p==0:
                if q<0:ok=False;break
            else:
                t=q/p
                if p<0:t0=max(t0,t)
                else:t1=min(t1,t)
        if ok and t0<=t1:
            A=(a[0]+t0*dx,a[1]+t0*dy);B=(a[0]+t1*dx,a[1]+t1*dy)
            if not cur:cur=[A]
            cur.append(B)
            if t1<1:out.append(cur);cur=[]
        elif cur:out.append(cur);cur=[]
    if cur:out.append(cur)
    return out
def triangulate(poly):
    """Ear-clipping of a simple CCW polygon. Returns index triples (for 3D extrusion)."""
    n=len(poly)
    if n<3:return []
    idx=list(range(n))
    if signed_area(poly)<0:idx.reverse()
    tris=[];guard=0
    def cr(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    while len(idx)>3 and guard<10*n*n:
        guard+=1;ear=False
        for k in range(len(idx)):
            i0,i1,i2=idx[k-1],idx[k],idx[(k+1)%len(idx)];a,b,c=poly[i0],poly[i1],poly[i2]
            if cr(a,b,c)<=1e-12:continue
            if any(j not in(i0,i1,i2) and cr(a,b,poly[j])>=0 and cr(b,c,poly[j])>=0 and cr(c,a,poly[j])>=0 for j in idx):continue
            tris.append((i0,i1,i2));idx.pop(k);ear=True;break
        if not ear:break
    if len(idx)==3:tris.append(tuple(idx))
    return tris
def smooth_line(line,iters=2):
    for _ in range(iters):
        if len(line)<3:break
        o=[line[0]]
        for i in range(len(line)-1):
            a,b=line[i],line[i+1];o+= [(0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]),(0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1])]
        o.append(line[-1]);line=o
    return line
def curvature(line):
    out=[0.0]*len(line)
    for i in range(1,len(line)-1):
        a,b,c=line[i-1],line[i],line[i+1];A=math.dist(a,b);B=math.dist(b,c);C=math.dist(a,c)
        ar=abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/2
        out[i]=0 if A*B*C==0 else 4*ar/(A*B*C)
    return out
