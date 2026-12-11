"""Export the game's symbols as SVGs from the Arkham Horror icon font embedded in the PDFs.

Usage: python3 scripts/campaigns/extract_glyphs.py [--sheet]

Writes public/img/glyphs/<name>.svg for each symbol in GLYPHS. The font (ArkhamHorrorLCGU) is a
subset with no character map, so symbols are picked by glyph index; the indices below were
identified from a contact sheet (--sheet writes /tmp/glyph-sheet.html listing every glyph of every
embedded copy of the font). A new campaign guide may add a symbol (Children of Blood added the
blood token at index 47): run --sheet, find it, and add it to GLYPHS.
Needs: pip install pymupdf fonttools
"""
import io, sys
import pymupdf
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.boundsPen import BoundsPen

PDFS = ['Grimoire', 'Rulebook', 'BrethrenOfAsh', 'ChildrenOfBlood']
# name: (pdf the font comes from, glyph index)
GLYPHS = {
    'skill-agility': ('Grimoire', 4), 'skill-intellect': ('Grimoire', 5), 'skill-fight': ('Grimoire', 6),
    'skill-willpower': ('Grimoire', 19), 'skill-wild': ('Grimoire', 34),
    'action': ('Grimoire', 12), 'fast': ('Grimoire', 13), 'reaction': ('Grimoire', 36), 'unique': ('Grimoire', 22),
    'token-skull': ('Grimoire', 14), 'token-cultist': ('Grimoire', 15), 'token-autoFail': ('Grimoire', 16),
    'token-elderThing': ('Grimoire', 17), 'token-elderSign': ('Grimoire', 18), 'token-tablet': ('Grimoire', 20),
    'token-blood': ('ChildrenOfBlood', 47),
}


def fonts(pdf):
    doc = pymupdf.open(f'public/pdfs/{pdf}.pdf')
    seen = set()
    for page in doc:
        for f in page.get_fonts(full=True):
            if 'ArkhamHorrorLCGU' in f[3] and f[0] not in seen:
                seen.add(f[0])
                buf = doc.extract_font(f[0])[3]
                if buf:
                    yield TTFont(io.BytesIO(buf))


def largest(pdf):
    return max(fonts(pdf), key=lambda t: len([g for g in t.getGlyphOrder()]))


def svg(font, index):
    gs = font.getGlyphSet()
    name = font.getGlyphOrder()[index]
    bp = BoundsPen(gs); gs[name].draw(bp)
    if not bp.bounds:
        return None
    x0, y0, x1, y1 = bp.bounds
    pen = SVGPathPen(gs); gs[name].draw(pen)
    s = max(x1 - x0, y1 - y0) * 1.04; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{cx - s / 2:.0f} {-(cy + s / 2):.0f} {s:.0f} {s:.0f}">'
            f'<path transform="scale(1,-1)" d="{pen.getCommands()}"/></svg>\n')


if '--sheet' in sys.argv:
    html = ['<style>.c{display:inline-block;width:90px;font:10px sans-serif;text-align:center;border:1px solid #ccc;margin:2px}svg{width:60px;height:60px}</style>']
    for pdf in PDFS:
        f = largest(pdf)
        html.append(f'<h3>{pdf}</h3>')
        for i in range(len(f.getGlyphOrder())):
            html.append(f'<div class=c>{svg(f, i) or ""}<br>{i}</div>')
    open('/tmp/glyph-sheet.html', 'w').write(''.join(html))
    print('wrote /tmp/glyph-sheet.html')
else:
    cache = {}
    for name, (pdf, i) in GLYPHS.items():
        cache.setdefault(pdf, largest(pdf))
        open(f'public/img/glyphs/{name}.svg', 'w').write(svg(cache[pdf], i))
    print('wrote', len(GLYPHS), 'glyphs')
