"""python3 -m osmkit <command> FILE [options]"""
import argparse,sys,json,time
from . import *
from . import stats as S,export as X,geom as G
def bb(s):
    if not s:return None
    a=[float(x) for x in s.split(',')]
    if len(a)==4:return tuple(a)
    raise SystemExit('bbox must be south,west,north,east')
def around(s):
    lat,lon,r=[float(x) for x in s.split(',')];return G.bbox_around((lat,lon),r)
def main(argv=None):
    ap=argparse.ArgumentParser(prog='osmkit');ap.add_argument('cmd',choices=['info','scan','extract','search','geojson','csv','game','obj','route','stats','xml','catalog']);ap.add_argument('file',nargs='?')
    ap.add_argument('--bbox');ap.add_argument('--around',help='lat,lon,radius_m');ap.add_argument('--filter');ap.add_argument('--out');ap.add_argument('--text');ap.add_argument('--feature');ap.add_argument('--category')
    ap.add_argument('--from',dest='frm');ap.add_argument('--to');ap.add_argument('--mode',default='drive');ap.add_argument('--limit',type=int,default=50);ap.add_argument('--var',default='OSM')
    a=ap.parse_args(argv)
    if a.cmd=='catalog':
        if a.text:
            for f in search(a.text):print(f.id,'|',f.category,'|',f.label)
        else:
            from collections import Counter
            c=Counter(f.category for f in CATALOG.values());print(len(CATALOG),'feature types');[print(' ',k,v) for k,v in sorted(c.items())]
        return
    if not a.file:raise SystemExit('file required')
    if a.cmd=='info':
        p=PBF(a.file);print(json.dumps(p.read_header(),indent=1));return
    if a.cmd=='scan':
        from collections import Counter
        c=Counter();tk=Counter()
        for e in load_iter(a.file,filter=a.filter):
            c[e.kind]+=1
            for k in e.tags:tk[k]+=1
        print(dict(c));[print(' ',k,v) for k,v in tk.most_common(40)];return
    box=around(a.around) if a.around else bb(a.bbox)
    t=time.time();d=load(a.file,bbox=box,filter=a.filter,progress=lambda m:print(m,file=sys.stderr))
    feats=extract(d);print('loaded',d.stats(),'features',len(feats),'in %.1fs'%(time.time()-t),file=sys.stderr)
    if a.cmd=='extract':print(json.dumps(d.stats()))
    elif a.cmd=='search':
        for f in find(feats,text=a.text,ftype=a.feature,category=a.category,named=True)[:a.limit]:
            c=f.centroid();print('%-14s %-22s %-40s %.5f,%.5f'%(f.osm,f.ftype.id if f.ftype else '-',f.name,c[0],c[1]))
    elif a.cmd=='stats':
        print('categories');[print(' ',k,v) for k,v in S.category_histogram(feats).most_common()];print('top features');[print(' ',k,v) for k,v in S.feature_histogram(feats).most_common(40)]
    elif a.cmd=='geojson':X.geojson(feats,a.out or 'out.geojson');print('wrote',a.out or 'out.geojson')
    elif a.cmd=='csv':X.csv_points([f for f in feats if f.name],a.out or 'out.csv')
    elif a.cmd=='game':open(a.out or 'scene.js','w').write(X.game_js(feats,var=a.var));print('wrote',a.out or 'scene.js')
    elif a.cmd=='obj':print(X.obj_mesh(feats,a.out or 'buildings.obj'))
    elif a.cmd=='xml':write_xml(d,a.out or 'out.osm')
    elif a.cmd=='route':
        g=Graph.from_data(d,a.mode);A=[float(x) for x in a.frm.split(',')];B=[float(x) for x in a.to.split(',')]
        r=g.route(g.nearest(A),g.nearest(B));print(g.stats());print('none' if not r else '%.0f %s over %d edges'%(r[0],'s',len(r[2])))
if __name__=='__main__':main()
