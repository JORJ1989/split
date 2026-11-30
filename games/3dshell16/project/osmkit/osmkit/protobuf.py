"""Minimal protobuf wire reader."""
def varint(b,i):
    r=0;sh=0
    while True:
        c=b[i];i+=1;r|=(c&127)<<sh
        if c<128:return r,i
        sh+=7
def fields(b):
    i=0;n=len(b)
    while i<n:
        k,i=varint(b,i);f=k>>3;w=k&7
        if w==0:v,i=varint(b,i)
        elif w==2:
            l,i=varint(b,i);v=b[i:i+l];i+=l
        elif w==1:v=int.from_bytes(b[i:i+8],'little');i+=8
        elif w==5:v=int.from_bytes(b[i:i+4],'little');i+=4
        else:raise ValueError('bad wire type %d'%w)
        yield f,v
def packed(b):
    out=[];i=0;n=len(b)
    while i<n:
        v,i=varint(b,i);out.append(v)
    return out
def zz(v):return (v>>1)^-(v&1)
def packed_signed(b):return [zz(v) for v in packed(b)]
def s64(v):return v-(1<<64) if v>>63 else v
def collect(b):
    """dict field -> list of values"""
    d={}
    for f,v in fields(b):d.setdefault(f,[]).append(v)
    return d
