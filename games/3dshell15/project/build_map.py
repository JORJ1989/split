import xml.etree.ElementTree as ET, math, json, collections, glob, re, os
FILES=sorted(glob.glob('/home/claude/osm/*.osm'))
lat0=38.49023;lon0=-81.34621
ky=111132.0;kx=111320*math.cos(math.radians(lat0))
BX=[1e18,-1e18,1e18,-1e18]
N={};WD={}
for f in FILES:
    r=ET.parse(f).getroot();b=r.find('bounds').attrib
    x0=(float(b['minlon'])-lon0)*kx;x1=(float(b['maxlon'])-lon0)*kx;z0=-(float(b['maxlat'])-lat0)*ky;z1=-(float(b['minlat'])-lat0)*ky
    BX=[min(BX[0],x0),max(BX[1],x1),min(BX[2],z0),max(BX[3],z1)]
    for n in r.findall('node'):
        i=n.get('id')
        if i in N:continue
        N[i]=[(float(n.get('lon'))-lon0)*kx,-(float(n.get('lat'))-lat0)*ky,{c.get('k'):c.get('v') for c in n.findall('tag')}]
    for w in r.findall('way'):
        i=w.get('id')
        if i in WD:continue
        WD[i]=({c.get('k'):c.get('v') for c in w.findall('tag')},[x.get('ref') for x in w.findall('nd')])
XOFF=round((BX[0]+BX[1])/2);ZOFF=round((BX[2]+BX[3])/2)
HX=(BX[1]-BX[0])/2;HZ=(BX[3]-BX[2])/2
HALF=int(math.ceil((max(HX,HZ)+200)/250.0)*250)
for k in N:N[k][0]-=XOFF;N[k][1]-=ZOFF
W=[]
for i,(tags,ids) in WD.items():
    W.append((i,tags,[(N[j][0],N[j][1]) for j in ids if j in N]))
print('files',[os.path.basename(f) for f in FILES],'XOFF',XOFF,'ZOFF',ZOFF,'HX',round(HX),'HZ',round(HZ),'HALF',HALF)

import math, json
LIMX=min(HALF-30,HX+150);LIMZ=min(HALF-30,HZ+150);LIM=LIMX
def inb(p): return abs(p[0])<=LIMX and abs(p[1])<=LIMZ
def clip(p):
    out=[];cur=[]
    for q in p:
        if inb(q):cur.append(q)
        else:
            if len(cur)>1:out.append(cur)
            cur=[]
    if len(cur)>1:out.append(cur)
    return out
def dp(pts,tol):
    if len(pts)<3:return pts
    a,b=pts[0],pts[-1];dx,dz=b[0]-a[0],b[1]-a[1];L=math.hypot(dx,dz)
    md=-1;mi=0
    for i in range(1,len(pts)-1):
        p=pts[i]
        d=abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)/L if L>1e-9 else math.hypot(p[0]-a[0],p[1]-a[1])
        if d>md:md=d;mi=i
    if md>tol:return dp(pts[:mi+1],tol)[:-1]+dp(pts[mi:],tol)
    return [a,b]
def rnd(p):return [round(p[0]),round(p[1])]
D={}
# rivers
rv=[w for w in W if w[1].get('waterway')=='river']
cr=[w for w in W if w[1].get('waterway')=='stream']
def lines(ws,tol):
    o=[]
    for i,t,p in ws:
        for c in clip(p):o.append([rnd(q) for q in dp(c,tol)])
    return o
D['river']=lines(rv,4);D['creek']=lines(cr,4)
print('river parts',[len(x) for x in D['river']],'creek',[len(x) for x in D['creek']])
# river monotonic in x?
for part in D['river']:
    print('river part',len(part),part[0],part[-1])
    continue
for part in []:
    xs=[p[0] for p in part];print('river x monotonic',all(b>=a for a,b in zip(xs,xs[1:])) or all(b<=a for a,b in zip(xs,xs[1:])),xs[0],xs[-1],part[0],part[-1])
# roads
roads=[]
for i,t,p in W:
    h=t.get('highway')
    if h not in('primary','tertiary','residential','service','unclassified'):continue
    ref=t.get('ref','');nm=t.get('name','')
    if h=='primary':ty,w='art',14
    elif h=='tertiary':ty,w='ave',11
    elif h in('residential','unclassified'):
        ty,w=('ave',10) if ref=='CR 4/1' else ('st',8)
    else:ty,w='st',6
    for c in clip(p):
        c2=[rnd(q) for q in dp(c,2.2)]
        L=sum(math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(c2,c2[1:]))
        if h=='service' and L<15:continue
        if L<3:continue
        roads.append({'n':nm,'r':ref,'t':ty,'w':w,'p':c2})
D['roads']=roads
print('roads',len(roads),'km',sum(sum(math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(r['p'],r['p'][1:])) for r in roads)/1000,'pts',sum(len(r['p']) for r in roads))
# buildings: min-area rect
def rect(p):
    pts=p[:-1] if p[0]==p[-1] else p
    best=None
    for k in range(len(pts)):
        a,b=pts[k],pts[(k+1)%len(pts)];ang=math.atan2(b[1]-a[1],b[0]-a[0]);c,s=math.cos(ang),math.sin(ang)
        xs=[(q[0]-a[0])*c+(q[1]-a[1])*s for q in pts];zs=[-(q[0]-a[0])*s+(q[1]-a[1])*c for q in pts]
        w,d=max(xs)-min(xs),max(zs)-min(zs)
        if best is None or w*d<best[0]:
            cx=(max(xs)+min(xs))/2;cz=(max(zs)+min(zs))/2
            best=(w*d,w,d,ang,a[0]+cx*c-cz*s,a[1]+cx*s+cz*c)
    return best
bl=[]
for i,t,p in W:
    if 'building' not in t or len(p)<4:continue
    A,w,d,ang,cx,cz=rect(p)
    if not inb((cx,cz)) or A<14:continue
    nm=t.get('name','');k=''
    if t.get('amenity')=='fire_station':k='fire'
    elif t.get('amenity')=='library':k='lib'
    elif t.get('amenity')=='place_of_worship':k='church'
    elif t.get('amenity')=='bank':k='bank'
    elif t.get('amenity')=='restaurant' or t.get('building')=='restaurant':k='rest'
    elif t.get('shop')=='supermarket':k='grocery'
    elif t.get('amenity')=='fuel':k='gas'
    elif t.get('shop'):k='shop'
    elif 'Bank' in nm:k='bank'
    elif t.get('amenity')=='shelter':k='shelter'
    bl.append([round(cx),round(cz),round(w,1),round(d,1),round(ang,3),k,nm])
D['bld']=bl
print('buildings',len(bl),'named',sum(1 for b in bl if b[6]))

# ---- trail / abandoned rail (visual ribbons)
tr=[]
for i,t,p in W:
    if t.get('highway')=='cycleway' or t.get('railway')=='abandoned':
        for c in clip(p):tr.append({'k':'rail' if t.get('railway') else 'trail','p':[rnd(q) for q in dp(c,1.5)]})
D['trail']=tr
print('trail parts',len(tr),[ (x['k'],len(x['p'])) for x in tr])
# ---- woods (forest polygons, clamped to the world) for hill placement
wd=[]
for i,t,p in W:
    if t.get('natural')=='wood' and len(p)>3:
        q=[[max(-HALF,min(HALF,a)),max(-HALF,min(HALF,b))] for a,b in p]
        q=[rnd(x) for x in dp(q,12)]
        if len(q)>=4:wd.append(sum(q,[]))
D['wood']=wd
print('wood polys',len(wd))
# ---- generated (not in the export) roads
def ends(pred):
    o=[]
    for r in roads:
        if pred(r):
            for q in(r['p'][0],r['p'][-1]):o.append((q,r))
    return o
gen=[]
def seg_cross_river(a,b):
    # sample the segment, count river-side flips relative to RZ
    RV0=max(D['river'],key=len);rv=RV0 if RV0[0][0]<RV0[-1][0] else RV0[::-1]
    def rz(x):
        for i in range(len(rv)-1):
            if x<=rv[i+1][0]:
                t=(x-rv[i][0])/(rv[i+1][0]-rv[i][0]);return rv[i][1]+(rv[i+1][1]-rv[i][1])*t
        return rv[-1][1]
    sa=a[1]-rz(a[0]);sb=b[1]-rz(b[0]);return sa*sb<0
cand_n=[q for q,r in ends(lambda r:r['t']=='art')]
for side,(lo,hi) in(('SW',(-9999,-HX+500)),('NE',(HX-500,9999))):
    best=None
    allv=[(q,r) for r in roads for q in r['p'] if lo<=q[0]<=hi and r['t'] in('art','ave','st') and r['w']>=8]
    for qa,ra in allv:
        if ra['t']!='art':continue
        for qb,rb in allv:
            if rb is ra or rb['t']=='art':continue
            if not seg_cross_river(qa,qb):continue
            d=math.hypot(qa[0]-qb[0],qa[1]-qb[1])
            if best is None or d<best[0]:best=(d,qa,qb)
    if best:
        gen.append({'n':'Elk River bridge (generated)','r':'','t':'ave','w':11,'p':[best[1],best[2]],'g':1});print(side,'bridge',best)
# north link: Spencer Road far end -> Thorofare Road far end ("Bufflick Road" toward I-79)
sp=[q for r in roads if r['n']=='Spencer Road' for q in(r['p'][0],r['p'][-1])];sp=min(sp,key=lambda q:q[1])
th=[q for r in roads if r['n']=='Thorofare Road' for q in(r['p'][0],r['p'][-1])];th=min(th,key=lambda q:q[1]) if not False else th[0]
th=min([q for r in roads if r['n']=='Thorofare Road' for q in(r['p'][0],r['p'][-1])],key=lambda q:q[1])
print('spencer end',sp,'thorofare end',th)
n=14;pts=[]
for k in range(n+1):
    t=k/n;x=sp[0]+(th[0]-sp[0])*t;z=sp[1]+(th[1]-sp[1])*t+ -70*math.sin(math.pi*t)+35*math.sin(3*math.pi*t)
    pts.append([round(x),round(max(-(LIMZ-8),z))])
pts[0]=list(sp);pts[-1]=list(th)
gen.append({'n':'Bufflick Road (to I-79, generated)','r':'','t':'ave','w':10,'p':pts,'g':1})
D['roads']=roads+gen
# ---- generated landmark names (positions approximate; the export does not name these)
def nearest_unnamed(tx,tz,amin,amax,exclude=()):
    best=None
    for j,b in enumerate(bl):
        if b[6] or b[5] or j in exclude:continue
        A=b[2]*b[3]
        if A<amin or A>amax:continue
        d=math.hypot(b[0]-tx,b[1]-tz)
        if best is None or d<best[0]:best=(d,j)
    return best
used=set()
for tx,tz,k,nm,amin,amax in [(-285,215,'post','Clendenin Post Office',150,700),(-238,188,'shop','Roxy Theater',200,900),(-176,100,'bank','Clendenin State Bank',120,600),(-80,135,'hall','Clendenin City Hall',250,1400),(-250,262,'hotel','Monarch Hotel',200,1200),(10,80,'church','United Methodist Church (Koontz Ave)',100,700),(-330,-110,'church','Wood Memorial Church',100,700)]:
    r_=nearest_unnamed(tx-XOFF,tz-ZOFF,amin,amax,used)
    if r_:
        j=r_[1];used.add(j);bl[j][5]=k;bl[j][6]=nm;print('landmark',nm,'->',bl[j][0],bl[j][1],round(r_[0]),'m from target')
D['bld']=bl
D['half']=HALF;D['b']=[round(-HX),round(HX),round(-HZ),round(HZ)];D['files']=[os.path.basename(f) for f in FILES]
D['park']=[]
for i,t,p in W:
    if t.get('amenity')=='parking' and p:
        cx=sum(a for a,b in p)/len(p);cz=sum(b for a,b in p)/len(p)
        if inb((cx,cz)):D['park'].append([round(cx),round(cz)])
# extras: school, cemeteries, parking, named nodes
ex=[]
for i,t,p in W:
    if t.get('amenity')=='school':
        cx=sum(a for a,b in p)/len(p);cz=sum(b for a,b in p)/len(p);ex.append(['school',t.get('name',''),round(cx),round(cz)])
    if t.get('landuse')=='cemetery':
        cx=sum(a for a,b in p)/len(p);cz=sum(b for a,b in p)/len(p);ex.append(['cemetery',t.get('name',''),round(cx),round(cz)])
    if t.get('landuse')=='industrial':
        cx=sum(a for a,b in p)/len(p);cz=sum(b for a,b in p)/len(p);ex.append(['industrial',t.get('name',''),round(cx),round(cz)])
for k,(x,z,t) in N.items():
    if t.get('place') or (t.get('name') and (t.get('shop') or t.get('amenity'))):
        if inb((x,z)):ex.append(['node',t.get('name',''),round(x),round(z),t.get('shop') or t.get('amenity') or t.get('place')])
D['ex']=ex
# map-label road names near longest ways
lab=[]
for r in roads:
    if r['n'] and r['t']!='st' or r['n'] in('Koontz Avenue','Elk Avenue','Main Street','Spencer Road'):
        mid=r['p'][len(r['p'])//2];lab.append([r['n'],mid[0],mid[1]])
D['lab']=lab
js="const CLX="+str(-XOFF)+";const CLZ="+str(-ZOFF)+";// world offsets applied to all coordinates below (all OSM exports in /osm merged by build_map.py)\n// ================= CLENDENIN, WV: REAL OpenStreetMap DATA (© OpenStreetMap contributors, ODbL) =================\n// Origin = centre of the exported bbox (38.49023 N, 81.34621 W). x = east (m), z = south (m). Rivers, roads, street names and building footprints are real.\nconst CLD="+json.dumps(D,separators=(',',':'))+";\n"
open('/home/claude/p1c.js','w').write(js);print('bytes',len(js))
