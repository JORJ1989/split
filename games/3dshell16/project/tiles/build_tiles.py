"""Cut a PBF into game map tiles.  usage: python3 build_tiles.py FILE.pbf OUTDIR
Tile = 0.036 deg lat x 0.0466 deg lon (~4 km). Coordinates are ints in 1e-5 deg relative to the tile's SW corner.
Features: roads, water lines, trails/rail, buildings (min-area rects), woods, parking, POIs (businesses, schools, hospitals ...)."""
import sys,os,json,gzip,math,time
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','osmkit'))
from array import array
import numpy as np
from osmkit.pbf import PBF,iter_block,block_kinds
LAT0=37.0;LON0=-83.0;DLAT=0.036;DLON=0.0466
def tile_of(lat,lon):return int(math.floor((lat-LAT0)/DLAT)),int(math.floor((lon-LON0)/DLON))
ROADS={'motorway':0,'motorway_link':0,'trunk':0,'trunk_link':0,'primary':0,'primary_link':0,'secondary':1,'secondary_link':1,'tertiary':1,'tertiary_link':1,'residential':2,'unclassified':2,'living_street':2,'service':3}
RW={0:14,1:11,2:8,3:6}
POI_KEYS=('amenity','shop','tourism','office','healthcare','leisure','historic','craft','emergency')
SKIP_AM={'bench','waste_basket','parking_space','parking_entrance','bicycle_parking','post_box','vending_machine','shelter','recycling','drinking_water','fire_hydrant','telephone','grave_yard','atm','toilets','bbq','clock','motorcycle_parking','waste_disposal','charging_station','give_box','hunting_stand','table','bicycle_repair_station'}
def log(*a):print('[%.0fs]'%(time.time()-T0),*a,flush=True)
T0=time.time()
def main(path,out):
    p=PBF(path);p.read_header()
    ids=array('q');la=array('i');lo=array('i');pois=[]
    nblocks=0
    for raw in p.blocks():
        ks=block_kinds(raw)
        if 'node' in ks:
            for n in iter_block(raw,('node',)):
                ids.append(n.id);la.append(int(round(n.lat*1e7)));lo.append(int(round(n.lon*1e7)))
                t=n.tags
                if t and ('name' in t or 'shop' in t):
                    k=None
                    for key in POI_KEYS:
                        v=t.get(key)
                        if v and not (key=='amenity' and v in SKIP_AM) and not (key in('leisure','historic') and 'name' not in t):k=key+'='+v;break
                    if k and ('name' in t or k.startswith('shop')):pois.append((n.lat,n.lon,k,t.get('name',''),t.get('brand',''),t.get('addr:housenumber','')+' '+t.get('addr:street','')))
            nblocks+=1
        elif ks:break
    ids=np.frombuffer(ids,dtype=np.int64);la=np.frombuffer(la,dtype=np.int32);lo=np.frombuffer(lo,dtype=np.int32)
    log('nodes',len(ids),'sorted',bool(np.all(ids[1:]>ids[:-1])),'pois',len(pois))
    W=[]  # (tags subset, lat array, lon array)
    for raw in p.blocks():
        ks=block_kinds(raw)
        if 'way' not in ks:continue
        for w in iter_block(raw,('way',)):
            t=w.tags
            if not t:continue
            hw=t.get('highway');kind=None
            if hw in ROADS or hw in('cycleway','path','footway','track'):kind='r'
            elif 'building' in t:kind='b'
            elif t.get('waterway') in('river','stream','canal'):kind='w'
            elif t.get('natural')=='wood' or t.get('landuse')=='forest':kind='f'
            elif t.get('railway') in('rail','abandoned','disused'):kind='t'
            elif t.get('amenity')=='parking':kind='p'
            elif any(k in t for k in('amenity','shop','tourism','office','healthcare','leisure')) and (t.get('name')):kind='q'
            if not kind:continue
            if kind=='r' and hw in('footway','path','track'):continue
            ix=np.searchsorted(ids,np.asarray(w.refs,dtype=np.int64))
            ix=ix[(ix<len(ids))]
            ok=ids[np.minimum(ix,len(ids)-1)]==np.asarray(w.refs,dtype=np.int64)[:len(ix)]
            ix=ix[ok]
            if len(ix)<2:continue
            W.append((kind,{k:t[k] for k in('highway','name','ref','maxspeed','building','amenity','shop','tourism','office','healthcare','leisure','waterway','railway','natural','landuse','brand','addr:housenumber','addr:street','oneway','bridge','tunnel','layer') if k in t},la[ix]*1e-7,lo[ix]*1e-7))
    log('ways kept',len(W))
    del ids,la,lo
    tiles={}
    def T(i,j):
        k=(i,j)
        if k not in tiles:tiles[k]={'o':[round(LAT0+i*DLAT,5),round(LON0+j*DLON,5)],'roads':[],'water':[],'trail':[],'bld':[],'wood':[],'park':[],'poi':[]}
        return tiles[k]
    def enc(i,j,lat,lon):
        return [int(round((a-(LAT0+i*DLAT))*1e5)) for a in lat],[int(round((b-(LON0+j*DLON))*1e5)) for b in lon]
    def dp(pts,tol):
        if len(pts)<3:return pts
        a=pts[0];b=pts[-1];dx=b[0]-a[0];dz=b[1]-a[1];L=math.hypot(dx,dz);md=-1;mi=0
        for k in range(1,len(pts)-1):
            q=pts[k];d=abs((q[0]-a[0])*dz-(q[1]-a[1])*dx)/L if L>1e-9 else math.hypot(q[0]-a[0],q[1]-a[1])
            if d>md:md=d;mi=k
        if md>tol:return dp(pts[:mi+1],tol)[:-1]+dp(pts[mi:],tol)
        return [a,b]
    def simp(lat,lon,tol):
        ky=111132.0;kx=111320*math.cos(math.radians(float(lat[0])))
        pts=[((float(lon[k])-float(lon[0]))*kx,(float(lat[k])-float(lat[0]))*ky) for k in range(len(lat))]
        keep=dp_idx(pts,tol)
        return [lat[k] for k in keep],[lon[k] for k in keep]
    def dp_idx(pts,tol):
        n=len(pts)
        if n<3:return list(range(n))
        keep=[False]*n;keep[0]=keep[-1]=True;st=[(0,n-1)]
        while st:
            i,j=st.pop();a=pts[i];b=pts[j];dx=b[0]-a[0];dz=b[1]-a[1];L=math.hypot(dx,dz);md=-1;mi=-1
            for k in range(i+1,j):
                q=pts[k];d=abs((q[0]-a[0])*dz-(q[1]-a[1])*dx)/L if L>1e-9 else math.hypot(q[0]-a[0],q[1]-a[1])
                if d>md:md=d;mi=k
            if md>tol:keep[mi]=True;st+=[(i,mi),(mi,j)]
        return [k for k in range(n) if keep[k]]
    def split_tiles(lat,lon):
        """yield (i,j,lat_seg,lon_seg) chunks of a polyline by tile of segment midpoints"""
        cur=None;seg=([],[])
        for k in range(len(lat)-1):
            mi,mj=tile_of((lat[k]+lat[k+1])/2,(lon[k]+lon[k+1])/2)
            if cur!=(mi,mj):
                if cur and len(seg[0])>1:yield cur[0],cur[1],seg[0],seg[1]
                cur=(mi,mj);seg=([lat[k]],[lon[k]])
            seg[0].append(lat[k+1]);seg[1].append(lon[k+1])
        if cur and len(seg[0])>1:yield cur[0],cur[1],seg[0],seg[1]
    for kind,t,lat,lon in W:
        lat=[float(x) for x in lat];lon=[float(x) for x in lon]
        if kind=='r':
            ty=ROADS.get(t['highway'])
            if ty is None:continue
            nm=t.get('name','');ref=t.get('ref','')
            for i,j,a,b in split_tiles(lat,lon):
                a,b=simp(a,b,2.2)
                la_,lo_=enc(i,j,a,b)
                flat=[v for pair in zip(la_,lo_) for v in pair]
                if ty==3 and len(flat)<=4 and abs(la_[0]-la_[-1])+abs(lo_[0]-lo_[-1])<14:continue
                bridge=1 if t.get('bridge') not in(None,'no') else 0
                T(i,j)['roads'].append([ty,nm,ref,bridge,flat])
        elif kind in('w','t'):
            for i,j,a,b in split_tiles(lat,lon):
                a,b=simp(a,b,4 if kind=='w' else 3);la_,lo_=enc(i,j,a,b);flat=[v for pair in zip(la_,lo_) for v in pair]
                if kind=='w':T(i,j)['water'].append([0 if t['waterway']=='river' else 1,flat])
                else:T(i,j)['trail'].append([1,flat])
        elif kind=='b' or kind=='q' or kind=='p' or kind=='f':
            if len(lat)<4:continue
            ci=(sum(lat)/len(lat),sum(lon)/len(lon));i,j=tile_of(*ci)
            if kind=='f':
                a,b=simp(lat,lon,12)
                if len(a)<4:continue
                la_,lo_=enc(i,j,a,b);T(i,j)['wood'].append([v for pair in zip(la_,lo_) for v in pair]);continue
            if kind=='p':
                la_,lo_=enc(i,j,[ci[0]],[ci[1]]);T(i,j)['park'].append([la_[0],lo_[0]]);continue
            ky=111132.0;kx=111320*math.cos(math.radians(ci[0]))
            pts=[((lon[k]-ci[1])*kx,(lat[k]-ci[0])*ky) for k in range(len(lat)-1)]
            best=None
            for k in range(len(pts)):
                a=pts[k];b=pts[(k+1)%len(pts)];ang=math.atan2(b[1]-a[1],b[0]-a[0]);c,s=math.cos(ang),math.sin(ang)
                xs=[(q[0]-a[0])*c+(q[1]-a[1])*s for q in pts];zs=[-(q[0]-a[0])*s+(q[1]-a[1])*c for q in pts]
                w,d=max(xs)-min(xs),max(zs)-min(zs)
                if best is None or w*d<best[0]:
                    cx=(max(xs)+min(xs))/2;cz=(max(zs)+min(zs))/2;best=(w*d,w,d,ang,a[0]+cx*c-cz*s,a[1]+cx*s+cz*c)
            A,w,d,ang,cx,cz=best
            if A<14 and kind=='b':continue
            clat=ci[0]+cz/ky;clon=ci[1]+cx/kx;i,j=tile_of(clat,clon);la_,lo_=enc(i,j,[clat],[clon])
            k=t.get('amenity') or t.get('shop') or t.get('tourism') or t.get('office') or t.get('healthcare') or t.get('leisure') or ''
            nm=t.get('name','')
            if kind=='q':
                T(i,j)['poi'].append([la_[0],lo_[0],('amenity=' if t.get('amenity') else 'shop=' if t.get('shop') else 'x=')+k,nm,t.get('brand',''),(t.get('addr:housenumber','')+' '+t.get('addr:street','')).strip()]);continue
            if A<25 and not nm:continue
            kk=''
            am=t.get('amenity');bd=t.get('building')
            if am=='hospital' or bd=='hospital':kk='hosp'
            elif am in('school','college','university','kindergarten') or bd in('school','college','university'):kk='school'
            elif am=='fire_station' or bd=='fire_station':kk='fire'
            elif am=='library':kk='lib'
            elif am=='place_of_worship' or bd in('church','chapel','cathedral'):kk='church'
            elif am=='bank':kk='bank'
            elif am in('restaurant','fast_food','cafe','pub','bar') or bd=='restaurant':kk='rest'
            elif t.get('shop')=='supermarket':kk='grocery'
            elif am=='fuel':kk='gas'
            elif am=='townhall' or am=='courthouse':kk='hall'
            elif am=='post_office':kk='post'
            elif am=='police' or am=='prison':kk='jail'
            elif t.get('shop'):kk='shop'
            elif t.get('tourism') in('hotel','motel'):kk='hotel'
            elif bd in('industrial','warehouse'):kk='ware'
            T(i,j)['bld'].append([la_[0],lo_[0],round(w,1),round(d,1),round(ang,2),kk,nm])
    # POI nodes
    for lat,lon,k,nm,br,ad in pois:
        i,j=tile_of(lat,lon);la_,lo_=enc(i,j,[lat],[lon]);T(i,j)['poi'].append([la_[0],lo_[0],k,nm,br,ad.strip()])
    log('tiles',len(tiles))
    os.makedirs(out,exist_ok=True);idx={};tot=0
    for (i,j),d in tiles.items():
        if not any(d[k] for k in('roads','bld','water','wood','trail','poi','park')):continue
        for key in('roads','water','trail','bld','wood','park','poi'):
            if not d[key]:del d[key]
        s=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
        g=gzip.compress(s,9);fn='%d_%d.json.gz'%(i,j);open(os.path.join(out,fn),'wb').write(g);idx['%d_%d'%(i,j)]=len(g);tot+=len(g)
    json.dump({'lat0':LAT0,'lon0':LON0,'dlat':DLAT,'dlon':DLON,'tiles':idx},open(os.path.join(out,'index.json'),'w'),separators=(',',':'))
    log('wrote',len(idx),'tiles',tot/1e6,'MB gz')
if __name__=='__main__':main(sys.argv[1],sys.argv[2])
