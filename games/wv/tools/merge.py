import sqlite3, numpy as np, math, glob, sys
out = sys.argv[1] if len(sys.argv) > 1 else '/home/user/w6/world.sqlite'
db = sqlite3.connect(out)
db.executescript('''PRAGMA journal_mode=OFF;PRAGMA synchronous=OFF;
CREATE TABLE lines(id INTEGER PRIMARY KEY, k TEXT, t TEXT, c BLOB);
CREATE TABLE areas(id INTEGER PRIMARY KEY, k TEXT, t TEXT, c BLOB);
CREATE TABLE pois(id INTEGER PRIMARY KEY, k TEXT, t TEXT, x INTEGER, y INTEGER);''')
for f in (sys.argv[2:] or sorted(glob.glob('/home/user/w6/db/*.sqlite'))):
    db.execute(f"ATTACH '{f}' AS s")
    for tb in ('lines', 'areas', 'pois'): db.execute(f'INSERT OR IGNORE INTO {tb} SELECT * FROM s.{tb}')
    db.commit(); db.execute('DETACH s'); print('merged', f, flush=True)
# block index at z8
def fxy(x, y, z):
    lon = x / 1e7; lat = y / 1e7; n = 2 ** z
    fx = (lon + 180) / 360 * n
    fy = (1 - np.log(np.tan(np.radians(lat)) + 1 / np.cos(np.radians(lat))) / np.pi) / 2 * n
    return fx, fy
db.execute('CREATE TABLE idx(b INTEGER, tb INTEGER, id INTEGER)')
rows = []
def push():
    global rows
    db.executemany('INSERT INTO idx VALUES(?,?,?)', rows); rows = []
for tb, ti in (('lines', 0), ('areas', 1)):
    for id_, k, c in db.execute(f'SELECT id,k,c FROM {tb}').fetchall():
        a = np.frombuffer(c, dtype=np.int32)
        if ti == 1:
            # rings: flag,len,coords...; take all coords
            xs = []; ys = []; i = 0
            while i < len(a):
                n = a[i + 1]; seg = a[i + 2:i + 2 + 2 * n]; xs.append(seg[0::2]); ys.append(seg[1::2]); i += 2 + 2 * n
            xs = np.concatenate(xs); ys = np.concatenate(ys)
        else: xs, ys = a[0::2], a[1::2]
        if k == 'b':  # buildings belong to one block (first vertex)
            fx, fy = fxy(xs[:1], ys[:1], 8); rows.append((int(fx[0]) * 1000 + int(fy[0]), ti, id_))
        else:
            fx, fy = fxy(np.array([xs.min(), xs.max()]), np.array([ys.min(), ys.max()]), 8)
            for bx in range(int(fx.min()), int(fx.max()) + 1):
                for by in range(int(fy.min()), int(fy.max()) + 1): rows.append((bx * 1000 + by, ti, id_))
        if len(rows) > 100000: push()
    print('indexed', tb, flush=True)
for id_, x, y in db.execute('SELECT id,x,y FROM pois').fetchall():
    fx, fy = fxy(np.array([x]), np.array([y]), 8); rows.append((int(fx[0]) * 1000 + int(fy[0]), 2, id_))
    if len(rows) > 100000: push()
push(); db.execute('CREATE INDEX ib ON idx(b)'); db.commit()
print(db.execute('SELECT count(distinct b) FROM idx').fetchone(), db.execute('select k,count(*) from areas group by k').fetchall(), db.execute('select k,count(*) from pois group by k').fetchall())
