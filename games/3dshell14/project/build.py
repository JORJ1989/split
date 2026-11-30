#!/usr/bin/env python3
"""Pack index.html, the CSS and all JS files into one file: dist/car1.html"""
import pathlib, re

root = pathlib.Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "css/style.css").read_text(encoding="utf-8")
loader = re.search(r'<script type="module">.*?</script>', html, re.S).group(0)
files = re.findall(r"'(js/[^']+\.js)'", loader)
code = "\n".join((root / f).read_text(encoding="utf-8").replace("'use strict';\n", "", 1) for f in files)
bundle = '<script type="module">\nimport * as THREE from \'three\';\n\n' + code + "</script>"
html = html.replace(loader, bundle)
html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + css + "</style>")
out = root / "dist"
out.mkdir(exist_ok=True)
(out / "car1.html").write_text(html, encoding="utf-8")
print("Built", out / "car1.html", "from", len(files), "JS files")
