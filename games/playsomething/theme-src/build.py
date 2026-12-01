#!/usr/bin/env python3
"""Rebuild the Card Room theme inside index.html from the files in this folder.

Run from anywhere:  python3 theme-src/build.py
It replaces the embedded fonts and theme script in place. After a change,
bump the cache version in sw.js so installed copies update.
"""
import base64
import json
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent
INDEX = SRC.parent / 'index.html'


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def b64(name):
    return base64.b64encode((SRC / name).read_bytes()).decode()


def replace_block(html, pattern, body):
    html, count = re.subn(pattern, lambda m: m[1] + body + m[3], html, count=1, flags=re.S)
    if count != 1:
        raise SystemExit('Could not find block in index.html: ' + pattern)
    return html


font_css = (
    "@font-face{font-family:'Gelasio';font-style:normal;font-weight:400 700;font-display:swap;"
    "src:url(data:font/woff;base64,%s) format('woff')}"
    "@font-face{font-family:'DM Sans';font-style:normal;font-weight:100 1000;font-display:swap;"
    "src:url(data:font/woff;base64,%s) format('woff')}"
) % (b64('fonts/gelasio.woff'), b64('fonts/dmsans.woff'))

css = json.dumps(read('theme.css')).replace('</', '<\\/')
js = read('theme.js').replace('__GXCSS__', css)
if '</script' in js.lower():
    raise SystemExit('theme.js must not contain a closing script tag')

with open(INDEX, encoding='utf-8', newline='') as f:
    html = f.read()
html = replace_block(html, r'(<style id="gxfont">)(.*?)(</style>)', font_css)
html = replace_block(html, r'(<script type="text/plain" id="gd__gx">)(.*?)(</script>)', js)
with open(INDEX, 'w', encoding='utf-8', newline='') as f:
    f.write(html)
print('Updated', INDEX)
