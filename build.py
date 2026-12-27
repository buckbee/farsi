#!/usr/bin/env python3
"""Build index.html from the files in src/.

Usage:  python3 build.py
Edit the files in src/, run this, then open index.html (or push to GitHub Pages).
New cards are given numbers in src/cardnums.js along the way (needs Node).
"""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / 'src'
NUMS = SRC / 'cardnums.js'
CSS = ['base.css', 'extra.css']
JS = ['content.js', 'vocab.js', 'phrases.js', 'course.js', 'strokes.js', 'cardnums.js', 'app.js']   # order matters


def build():
    if not NUMS.exists():
        NUMS.write_text('var CARD_NUMS = {};\n', encoding='utf-8')
    template = (SRC / 'template.html').read_text(encoding='utf-8')
    css = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in CSS)
    js = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in JS)
    out = template.replace('{{CSS}}', css).replace('{{JS}}', js)
    (ROOT / 'index.html').write_text(out, encoding='utf-8')
    return out


out = build()
if shutil.which('node'):
    before = NUMS.read_text(encoding='utf-8')
    subprocess.run(['node', str(ROOT / 'tools' / 'number-cards.js')], check=True)
    if NUMS.read_text(encoding='utf-8') != before:
        out = build()   # include the new numbers
else:
    print('Node not found: new cards were not numbered')
print(f'Built index.html ({len(out):,} characters)')
