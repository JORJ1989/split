"""Build one self-contained HTML (code + chosen islands' data inlined) for previewing in chat."""
import re, json, base64, math, sys, os
SITE = 'site'; OUT = sys.argv[1]; KEEP = set(int(i) for i in sys.argv[2].split(','))
order = ['gl', 'data', 'terrain', 'sky', 'lines', 'flora', 'post', 'audio', 'expeditions', 'main']
parts = []
for m in order:
    src = open(f'{SITE}/js/{m}.js', encoding='utf8').read()
    exports = re.findall(r'^export (?:async )?(?:function|const|let|class) (\w+)', src, re.M)
    src = re.sub(r'^export ', '', src, flags=re.M)
    def imp(mm):
        names, mod = mm.group(1), mm.group(2)
        return f'const {{{names}}} = M_{mod};'
    src = re.sub(r"^import \{([^}]*)\} from '\./(\w+)\.js';", imp, src, flags=re.M)
    parts.append(f'const M_{m} = (() => {{\n{src}\nreturn {{{", ".join(exports)}}};\n}})();')
code = '\n'.join(parts)
ix = json.load(open(f'{SITE}/data/index.json', encoding='utf8'))
X0, Y0, T = ix['x0'], ix['y0'], ix['tile']
C = [[-160.15, 21.9], [-159.53, 22.06], [-157.97, 21.47], [-157.0, 21.13], [-156.93, 20.83], [-156.33, 20.8], [-156.6, 20.55], [-155.5, 19.6]]
KX = 111320 * math.cos(math.radians(20.6))
isl = lambda x, y: min(range(8), key=lambda i: ((C[i][0] + 157.5) * KX - x) ** 2 + ((C[i][1] - 20.6) * 110574 - y) ** 2)
packs = [p for p in ix['packs'] if isl(X0 + (p[0] * 4 + 2) * T, Y0 + (p[1] * 4 + 2) * T) in KEEP]
ix['packs'] = packs
ix['trails'] = [t if t['isl'] in KEEP else dict(t, len=0) for t in ix['trails']]   # keep ids stable
data = {'data/index.json': base64.b64encode(json.dumps(ix, ensure_ascii=False, separators=(',', ':')).encode()).decode()}
for f in ('overview.bin', 'maplines.bin'): data['data/' + f] = base64.b64encode(open(f'{SITE}/data/{f}', 'rb').read()).decode()
for p in packs:
    k = f'data/packs/p{p[0]}_{p[1]}.bin'; data[k] = base64.b64encode(open(f'{SITE}/{k}', 'rb').read()).decode()
shim = '''
const __DATA = ''' + json.dumps(data) + ''';
const __fetch = window.fetch.bind(window);
window.fetch = async (u, o) => {
  const k = String(u).replace(/^\\.\\//, '');
  if (k in __DATA) {
    const s = atob(__DATA[k]), b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return new Response(b, { status: 200 });
  }
  if (k.startsWith('data/')) return new Response('', { status: 404 });
  return __fetch(u, o);
};
'''
html = open(f'{SITE}/index.html', encoding='utf8').read()
html = html.replace('<script type="module" src="js/main.js"></script>', '<script>\n' + shim + '\n{\n' + code + '\n}\n</script>')
names = ', '.join(ix['islands'][i] for i in sorted(KEEP))
html = html.replace('A survival hike across every island, from your own OpenStreetMap data.', f'A survival hike from your own OpenStreetMap data. This single-file preview includes {names}.')
open(OUT, 'w', encoding='utf8').write(html)
print(OUT, round(os.path.getsize(OUT) / 1e6, 2), 'MB', len(packs), 'packs')
