#!/usr/bin/env python3
"""Build the single-file game: inlines src/logic.js and src/game.js into src/shell.html -> index.html"""
import pathlib
root=pathlib.Path(__file__).parent
shell=(root/'src/shell.html').read_text(encoding='utf-8')
out=shell.replace('/*LOGIC*/',(root/'src/logic.js').read_text(encoding='utf-8')).replace('/*GAME*/',(root/'src/game.js').read_text(encoding='utf-8'))
(root/'index.html').write_text(out,encoding='utf-8')
print('Built index.html',len(out),'bytes')
