#!/usr/bin/env python3
"""Write the shared improvement layer (src/*.js, game.css) into index.html.

Run:  python3 src/build.py      then bump the cache version in sw.js.
"""
import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
INDEX = SRC.parent / 'index.html'


def read(name):
    text = (SRC / name).read_text(encoding='utf-8')
    if '</script' in text.lower():
        raise SystemExit(name + ' must not contain a closing script tag')
    return text


css = json.dumps((SRC / 'game.css').read_text(encoding='utf-8')).replace('</', '<\\/')
blocks = {
    'gd__qae': ('text/plain', read('early.js')),
    'gd__qa': ('text/plain', read('game.js').replace('__QACSS__', css)),
    'qahub': (None, read('hub.js')),
}
head = '<script id="qastore">' + read('store.js') + '</script>'


with open(INDEX, encoding='utf-8', newline='') as f:
    html = f.read()

for ident, (kind, body) in blocks.items():
    tag = '<script%s id="%s">' % (' type="%s"' % kind if kind else '', ident)
    block = tag + body + '</script>'
    if tag in html:
        html = re.sub(re.escape(tag) + r'.*?</script>', lambda m: block, html, count=1, flags=re.S)
    else:
        # game layers must be parsed before the loader can run, so they sit with gd__gx
        at = html.index('<script type="text/plain" id="gd__gx">') if kind else html.rindex('</body>')
        html = html[:at] + block + html[at:]

# the storage repair must run before any other script
if '<script id="qastore">' in html:
    html = re.sub(r'<script id="qastore">.*?</script>', lambda m: head, html, count=1, flags=re.S)
else:
    at = html.index('>', html.index('<meta charset')) + 1
    html = html[:at] + head + html[at:]

# make the game loader add the layer to every game document
hook = 'var qe=document.getElementById(\'gd__qae\'),qa=document.getElementById(\'gd__qa\');'
if hook not in html:
    old = "t=bi>=0?t.slice(0,bi)+gs+t.slice(bi):t+gs}return t}"
    if html.count(old) != 1:
        raise SystemExit('game loader not found')
    new = ("t=bi>=0?t.slice(0,bi)+gs+t.slice(bi):t+gs}" + hook +
           "if(qa){var qs='<script>'+qa.textContent+'<\\/script>',qi=t.lastIndexOf('</body>');"
           "t=qi>=0?t.slice(0,qi)+qs+t.slice(qi):t+qs}"
           "if(qe){var es='<script>'+qe.textContent+'<\\/script>';"
           "t=t.indexOf('<head>')>=0?t.replace('<head>',function(){return '<head>'+es}):es+t}return t}")
    html = html.replace(old, new)

with open(INDEX, 'w', encoding='utf-8', newline='') as f:
    f.write(html)
print('Updated', INDEX)
