# v4: merge the per-state feature files from ext_v4.py, drop border duplicates, and write one gzip file per z14 tile
# usage: python3 bin_xtra.py OUTDIR state1.json state2.json ...   -> OUTDIR/14/x/y.json.gz and OUTDIR/index.json.gz
import json, os, gzip, sys
from collections import defaultdict
out, files = sys.argv[1], sys.argv[2:]
B = defaultdict(list); seen = set()
for f in files:
    for r in json.load(open(f)):
        tx, ty, k = r[0], r[1], r[2]
        key = (k, tx, ty, tuple(r[3][:4]) if isinstance(r[3], list) else (r[3], r[4]))
        if key in seen: continue
        seen.add(key); B[f'{tx},{ty}'].append(r[2:])
for key, L in B.items():
    tx, ty = key.split(','); os.makedirs(f'{out}/14/{tx}', exist_ok=True)
    with gzip.open(f'{out}/14/{tx}/{ty}.json.gz', 'wt') as g: g.write(json.dumps(L, separators=(',', ':')))
with gzip.open(f'{out}/index.json.gz', 'wt') as g: g.write(json.dumps(sorted(B.keys()), separators=(',', ':')))
print(len(B), 'tiles', len(seen), 'features')
