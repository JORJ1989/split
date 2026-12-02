"""Minimal fast OSM PBF reader (numpy varint decoding)."""
import struct, zlib, numpy as np

def rv(b, i):
    r = s = 0
    while True:
        c = b[i]; i += 1; r |= (c & 0x7f) << s; s += 7
        if c < 0x80: return r, i

def fields(b):
    i = 0; n = len(b)
    while i < n:
        k, i = rv(b, i); f, w = k >> 3, k & 7
        if w == 0: v, i = rv(b, i)
        elif w == 2:
            l, i = rv(b, i); v = b[i:i+l]; i += l
        elif w == 1: v = b[i:i+8]; i += 8
        elif w == 5: v = b[i:i+4]; i += 4
        else: raise ValueError(w)
        yield f, w, v

def packed(b):
    """Vectorised unsigned varint decode -> int64 array."""
    a = np.frombuffer(b, dtype=np.uint8)
    if a.size == 0: return np.zeros(0, np.int64)
    term = a < 128
    starts = np.flatnonzero(np.concatenate(([True], term[:-1])))
    grp = np.cumsum(np.concatenate(([0], term[:-1]))).astype(np.int64)
    pos = np.arange(a.size) - starts[grp]
    vals = (a & 0x7f).astype(np.uint64) << (7 * pos).astype(np.uint64)
    return np.add.reduceat(vals, starts).astype(np.int64)

def zz(a):
    return (a >> 1) ^ -(a & 1)

def blocks(path):
    with open(path, 'rb') as f:
        while True:
            h = f.read(4)
            if not h: break
            hl = struct.unpack('>I', h)[0]; hdr = f.read(hl); typ = None; ds = 0
            for fn, w, v in fields(hdr):
                if fn == 1: typ = v
                if fn == 3: ds = v
            blob = f.read(ds); raw = None
            for fn, w, v in fields(blob):
                if fn == 1: raw = v
                if fn == 3: raw = zlib.decompress(v)
            if typ != b'OSMData': continue
            st = []; groups = []; gran = 100; lato = lono = 0
            for fn, w, v in fields(raw):
                if fn == 1: st = [s.decode('utf8', 'replace') for g, _, s in fields(v) if g == 1]
                elif fn == 2: groups.append(v)
                elif fn == 17: gran = v
                elif fn == 19: lato = v
                elif fn == 20: lono = v
            yield st, groups, gran, lato, lono

def iterate(path, want_ways=True, want_rels=True):
    """Yields ('nodes', ids, lat, lon, tagged) / ('way', id, tags, refs) / ('rel', id, tags, members)."""
    for st, groups, gran, lato, lono in blocks(path):
        for g in groups:
            for fn, w, v in fields(g):
                if fn == 2:
                    ids = lat = lon = kv = None
                    for a, _, b in fields(v):
                        if a == 1: ids = np.cumsum(zz(packed(b)))
                        elif a == 8: lat = np.cumsum(zz(packed(b)))
                        elif a == 9: lon = np.cumsum(zz(packed(b)))
                        elif a == 10: kv = packed(b)
                    lat = (lato + gran * lat) * 1e-9; lon = (lono + gran * lon) * 1e-9
                    tagged = []
                    if kv is not None and kv.size:
                        # split on zeros
                        j = 0; idx = 0; kvl = kv.tolist(); n = len(kvl)
                        while j < n and idx < len(ids):
                            if kvl[j] == 0:
                                idx += 1; j += 1; continue
                            t = {}
                            while kvl[j] != 0:
                                t[st[kvl[j]]] = st[kvl[j+1]]; j += 2
                            tagged.append((idx, t)); idx += 1; j += 1
                    yield ('nodes', ids, lat, lon, tagged)
                elif fn == 3 and want_ways:
                    wid = 0; ks = vs = refs = None
                    for a, _, b in fields(v):
                        if a == 1: wid = b
                        elif a == 2: ks = packed(b)
                        elif a == 3: vs = packed(b)
                        elif a == 8: refs = np.cumsum(zz(packed(b)))
                    tags = {st[k]: st[x] for k, x in zip(ks.tolist(), vs.tolist())} if ks is not None else {}
                    yield ('way', wid, tags, refs)
                elif fn == 4 and want_rels:
                    rid = 0; ks = vs = None; roles = mids = types = None
                    for a, _, b in fields(v):
                        if a == 1: rid = b
                        elif a == 2: ks = packed(b)
                        elif a == 3: vs = packed(b)
                        elif a == 8: roles = packed(b)
                        elif a == 9: mids = np.cumsum(zz(packed(b)))
                        elif a == 10: types = packed(b)
                    tags = {st[k]: st[x] for k, x in zip(ks.tolist(), vs.tolist())} if ks is not None else {}
                    mem = []
                    if mids is not None:
                        for r, m, t in zip(roles.tolist(), mids.tolist(), types.tolist()):
                            mem.append((t, m, st[r]))
                    yield ('rel', rid, tags, mem)
