"""Streaming PBF reader (zlib/raw blobs) with optional metadata."""
import struct,zlib
from .protobuf import fields,packed,packed_signed,collect,zz,s64
from .model import Node,Way,Relation,Member,Meta
TYPES=('node','way','relation')
def read_blobs(f):
    while True:
        h=f.read(4)
        if len(h)<4:return
        L=struct.unpack('>I',h)[0];bh=collect(f.read(L))
        typ=bh[1][0].decode();size=bh[3][0];blob=collect(f.read(size))
        if 1 in blob:raw=blob[1][0]
        elif 3 in blob:raw=zlib.decompress(blob[3][0])
        else:raise ValueError('unsupported blob compression (lzma/bzip2/lz4/zstd)')
        yield typ,raw
def parse_header(raw):
    d=collect(raw);h={'required':[x.decode() for x in d.get(4,[])],'optional':[x.decode() for x in d.get(5,[])],
      'program':d[16][0].decode() if 16 in d else None,'source':d[17][0].decode() if 17 in d else None}
    if 1 in d:
        b=collect(d[1][0]);g=lambda k:zz(b[k][0])*1e-9 if k in b else 0
        h['bbox']=(g(4),g(1),g(3),g(2))  # south,west,north,east
    if 32 in d:h['replication_timestamp']=d[32][0]
    if 33 in d:h['replication_seq']=d[33][0]
    return h
def _tags(strs,ks,vs):
    return {strs[k]:strs[v] for k,v in zip(ks,vs)}
def _block(raw):
    pb=collect(raw);strs=[s.decode('utf8','replace') for s in collect(pb[1][0]).get(1,[])] if 1 in pb else []
    gran=pb[17][0] if 17 in pb else 100;lat0=s64(pb[19][0]) if 19 in pb else 0;lon0=s64(pb[20][0]) if 20 in pb else 0
    dg=pb[18][0] if 18 in pb else 1000
    return pb.get(2,[]),strs,gran,lat0,lon0,dg
def _meta(strs,d,dg,i=None):
    return Meta(d.get(1,0),d.get(2,0)*dg//1000 if 2 in d else 0,d.get(3,0),d.get(4,0),strs[d[5]] if 5 in d and d[5]<len(strs) else '')
def iter_block(raw,kinds=('node','way','relation'),meta=False):
    groups,strs,gran,lat0,lon0,dg=_block(raw)
    k=1e-9*gran
    for g in groups:
        gd=collect(g)
        if 'node' in kinds:
            for nb in gd.get(1,[]):
                d=collect(nb);ks=packed(d[2][0]) if 2 in d else [];vs=packed(d[3][0]) if 3 in d else []
                m=None
                if meta and 4 in d:
                    x=collect(d[4][0]);m=Meta(x.get(1,[0])[0],x.get(2,[0])[0]*dg//1000,x.get(3,[0])[0],x.get(4,[0])[0],strs[x[5][0]] if 5 in x else '')
                yield Node(zz(d[1][0]),(lat0+gran*zz(d[8][0]))*1e-9,(lon0+gran*zz(d[9][0]))*1e-9,_tags(strs,ks,vs),m)
            for db in gd.get(2,[]):
                d=collect(db);ids=packed_signed(d[1][0]) if 1 in d else []
                la=packed_signed(d[8][0]) if 8 in d else [];lo=packed_signed(d[9][0]) if 9 in d else []
                kv=packed(d[10][0]) if 10 in d else []
                di=None
                if meta and 5 in d:
                    x=collect(d[5][0]);di={1:packed(x[1][0]) if 1 in x else [],2:packed_signed(x[2][0]) if 2 in x else [],3:packed_signed(x[3][0]) if 3 in x else [],4:packed_signed(x[4][0]) if 4 in x else [],5:packed_signed(x[5][0]) if 5 in x else []}
                i=0;j=0;a=b=c=0;ts=cs=us=ss=0
                for n in range(len(ids)):
                    a+=ids[n];b+=la[n];c+=lo[n];t={}
                    while j<len(kv) and kv[j]!=0:
                        t[strs[kv[j]]]=strs[kv[j+1]];j+=2
                    j+=1
                    m=None
                    if di:
                        ts+=di[2][n] if di[2] else 0;cs+=di[3][n] if di[3] else 0;us+=di[4][n] if di[4] else 0;ss+=di[5][n] if di[5] else 0
                        m=Meta(di[1][n] if di[1] else 0,ts*dg//1000,cs,us,strs[ss] if ss<len(strs) else '')
                    yield Node(a,(lat0+gran*b)*1e-9,(lon0+gran*c)*1e-9,t,m)
        if 'way' in kinds:
            for wb in gd.get(3,[]):
                d=collect(wb);ks=packed(d[2][0]) if 2 in d else [];vs=packed(d[3][0]) if 3 in d else []
                refs=packed_signed(d[8][0]) if 8 in d else [];acc=0;out=[]
                for r in refs:acc+=r;out.append(acc)
                m=None
                if meta and 4 in d:
                    x=collect(d[4][0]);m=Meta(x.get(1,[0])[0],x.get(2,[0])[0]*dg//1000,x.get(3,[0])[0],x.get(4,[0])[0],strs[x[5][0]] if 5 in x else '')
                yield Way(d[1][0],out,_tags(strs,ks,vs),m)
        if 'relation' in kinds:
            for rb in gd.get(4,[]):
                d=collect(rb);ks=packed(d[2][0]) if 2 in d else [];vs=packed(d[3][0]) if 3 in d else []
                roles=packed(d[8][0]) if 8 in d else [];mids=packed_signed(d[9][0]) if 9 in d else [];tys=packed(d[10][0]) if 10 in d else []
                acc=0;mem=[]
                for r,mi,t in zip(roles,mids,tys):
                    acc+=mi;mem.append(Member(TYPES[t],acc,strs[r]))
                m=None
                if meta and 4 in d:
                    x=collect(d[4][0]);m=Meta(x.get(1,[0])[0],x.get(2,[0])[0]*dg//1000,x.get(3,[0])[0],x.get(4,[0])[0],strs[x[5][0]] if 5 in x else '')
                yield Relation(d[1][0],mem,_tags(strs,ks,vs),m)
def block_kinds(raw):
    """Which element kinds a data block holds (cheap)."""
    ks=set()
    for f,v in fields(raw):
        if f==2:
            for gf,_ in fields(v):
                ks.add({1:'node',2:'node',3:'way',4:'relation'}.get(gf,'other'))
    return ks
class PBF:
    def __init__(s,path):s.path=path;s.header={}
    def blocks(s):
        with open(s.path,'rb') as f:
            for typ,raw in read_blobs(f):
                if typ=='OSMHeader':s.header=parse_header(raw)
                elif typ=='OSMData':yield raw
    def read_header(s):
        with open(s.path,'rb') as f:
            for typ,raw in read_blobs(f):
                if typ=='OSMHeader':s.header=parse_header(raw);return s.header
        return {}
    def elements(s,kinds=('node','way','relation'),meta=False):
        for raw in s.blocks():yield from iter_block(raw,kinds,meta)
    def nodes(s,**k):return s.elements(('node',),**k)
    def ways(s,**k):
        for raw in s.blocks():
            if 'way' in block_kinds(raw):yield from iter_block(raw,('way',),k.get('meta',False))
    def relations(s,**k):
        for raw in s.blocks():
            if 'relation' in block_kinds(raw):yield from iter_block(raw,('relation',),k.get('meta',False))
