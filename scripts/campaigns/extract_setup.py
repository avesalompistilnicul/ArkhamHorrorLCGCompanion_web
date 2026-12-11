"""Extract a scenario's "Setup" section, step by step, with its encounter-set icons, from a campaign guide.

Usage:
  python3 scripts/campaigns/extract_setup.py public/pdfs/<Guide>.pdf <page>[,<page>...]          # print for checking
  python3 scripts/campaigns/extract_setup.py public/pdfs/<Guide>.pdf <page>,... --write <id>     # write data + icons

Reading starts after the "Setup" heading on <page> and goes on, column by column and onto the
following pages, until "You are now ready to begin". The guide's own bullets give the steps: Æ is a
step, = a sub-step. Other paragraphs (conditions, footnotes) are kept as notes under the step. Lines
set entirely in bold are the names of an encounter-set grid; each set's icon is the vector drawing
just left of its name, written to public/img/sets/<slug>.svg (fill is replaced by the text colour
in the app). Symbols from the Arkham icon font inside the text are written as {g:<codepoint>} and
their SVGs to public/img/glyphs/u<codepoint>.svg.

--write <id> merges the result into src/data/setup/<id>.json under the key given by --step <stepId>
(or the page number). Always compare the printout with the page before using it.
Needs: pip install pymupdf fonttools
"""
import io, json, os, re, sys
import pymupdf

SETS_DIR = 'public/img/sets'
GLYPH_DIR = 'public/img/glyphs'
# Icon-font code points (as pdf.js / PyMuPDF report them) that match a symbol the app already has.
# A new one is written as u<codepoint>.svg: look at it, then name it here.
GLYPH_NAMES = {0xf263: 'per-investigator', 0xf25c: 'token-cultist'}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('’', '').replace("'", '').replace('*', '')).strip('-')


def glyph_svg(doc, pg, cp):
    """SVG of icon-font character cp as drawn on this page (the font subset has no cmap: use the glyph id)."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.boundsPen import BoundsPen
    gid = None
    for t in pg.get_texttrace():
        if 'ArkhamHorror' in t['font']:
            for c in t['chars']:
                if c[0] == cp:
                    gid = c[1]
    if gid is None:
        return None
    for f in pg.get_fonts(full=True):
        if 'ArkhamHorrorLCGU' in f[3]:
            buf = doc.extract_font(f[0])[3]
            font = TTFont(io.BytesIO(buf))
            gs = font.getGlyphSet(); name = font.getGlyphOrder()[gid]
            bp = BoundsPen(gs); gs[name].draw(bp)
            if not bp.bounds:
                continue
            x0, y0, x1, y1 = bp.bounds
            pen = SVGPathPen(gs); gs[name].draw(pen)
            s = max(x1 - x0, y1 - y0) * 1.04; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{cx - s / 2:.0f} {-(cy + s / 2):.0f} {s:.0f} {s:.0f}">'
                    f'<path transform="scale(1,-1)" d="{pen.getCommands()}"/></svg>\n')
    return None


def span_text(s):
    t = s['text']
    if 'ArkhamHorror' in s['font']:
        return ''.join(f"{{g:{GLYPH_NAMES.get(ord(c), f'u{ord(c):x}')}}}" for c in t if not c.isspace())
    return t


def page_lines(pg):
    mid = pg.rect.width / 2
    res = []
    for b in pg.get_text('dict')['blocks']:
        if b['type'] != 0:
            continue
        for l in b['lines']:
            spans = [s for s in l['spans'] if s['text'].strip()]
            if spans:
                x0 = spans[0]['bbox'][0]
                res.append({'col': 0 if x0 < mid - 10 else 1, 'x': x0, 'y': round(l['bbox'][1], 1), 'spans': spans})
    # two-column pages read left column first; a single-column page has (almost) no lines starting right of the middle
    two = sum(1 for l in res if l['col'] == 1 and 'Arno' in l['spans'][0]['font'] and 'Bold' not in l['spans'][0]['font']) > 3
    if not two:
        for l in res:
            l['col'] = 0
    res.sort(key=lambda l: (l['col'], l['y'], l['x']))
    return res


def svg_for(pg, rect):
    paths = []
    for d in pg.get_drawings():
        r = d['rect']
        if not rect.contains(r) or d.get('fill') is None or min(d['fill']) > 0.5:
            continue
        dstr, cur = '', None
        for it in d['items']:
            k = it[0]
            if k == 're':
                q = it[1]; dstr += f'M{q.x0:.2f} {q.y0:.2f}H{q.x1:.2f}V{q.y1:.2f}H{q.x0:.2f}Z'; cur = None; continue
            if k == 'qu':
                q = it[1]; dstr += f'M{q.ul.x:.2f} {q.ul.y:.2f}L{q.ur.x:.2f} {q.ur.y:.2f}L{q.lr.x:.2f} {q.lr.y:.2f}L{q.ll.x:.2f} {q.ll.y:.2f}Z'; cur = None; continue
            pts = it[1:]
            p0 = pts[0]
            if cur is None or abs(cur.x - p0.x) > 0.01 or abs(cur.y - p0.y) > 0.01:
                dstr += f'M{p0.x:.2f} {p0.y:.2f}'
            dstr += (f'L{pts[1].x:.2f} {pts[1].y:.2f}' if k == 'l' else 'C' + ' '.join(f'{p.x:.2f} {p.y:.2f}' for p in pts[1:]))
            cur = pts[-1]
        if d.get('closePath'):
            dstr += 'Z'
        if dstr:
            paths.append((dstr, 'evenodd' if d.get('even_odd') else 'nonzero'))
    if not paths:
        return None
    s = max(rect.width, rect.height)
    vb = f'{rect.x0 + rect.width / 2 - s / 2:.2f} {rect.y0 + rect.height / 2 - s / 2:.2f} {s:.2f} {s:.2f}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">' + ''.join(f'<path fill-rule="{fr}" d="{p}"/>' for p, fr in paths) + '</svg>\n'


def icon_rect(pg, name_x, cy):
    """Tight box around the drawing left of a set name."""
    box = None
    zone = pymupdf.Rect(name_x - 32, cy - 16, name_x - 1, cy + 16)
    for d in pg.get_drawings():
        if d.get('fill') is not None and min(d['fill']) <= 0.5 and zone.contains(d['rect']):
            box = d['rect'] if box is None else box | d['rect']
    return box


def extract(doc, first, write_icons=False):
    blocks = []   # {kind: step|sub|note|sets, text?, sets?}
    started = done = False
    for pno in range(first, min(first + 4, len(doc) + 1)):
        pg = doc[pno - 1]
        lines = page_lines(pg)
        i0 = 0
        if not started:
            i0 = next((i + 1 for i, l in enumerate(lines) if ''.join(s['text'] for s in l['spans']).strip().startswith('Setup')
                       and 'Teutonic' in l['spans'][0]['font']), None)
            if i0 is None:
                return None
            started = True
        last_x = None; cells = []
        for l in lines[i0:]:
            sp = l['spans']; f0 = sp[0]['font']
            if 'Ornament' in f0:
                mark = sp[0]['text'].strip()
                text = ''.join(span_text(s) for s in sp[1:])
                blocks.append({'kind': 'sub' if mark == '=' else 'step', 'text': text})
                last_x = (l['col'], sp[1]['bbox'][0] if len(sp) > 1 else l['x'])
                if text.strip().startswith('You are now ready to begin'):
                    done = True; break
                continue
            if not any('Arno' in s['font'] and s['size'] > 7.5 for s in sp):
                continue  # headings, page numbers, the text of cards drawn in diagrams
            arno = [s for s in sp if 'Arno' in s['font']]
            if all('Bold' in s['font'] for s in arno) and len(''.join(s['text'] for s in arno)) < 60:
                # encounter-set grid: one span per cell, two-line names continue the cell above
                for s in arno:
                    x0, y0 = s['bbox'][0], s['bbox'][1]
                    cell = next((c for c in cells if abs(c['x'] - x0) < 2 and 5 < y0 - c['y0'] < 14 and not c.get('two')), None)
                    if cell:
                        cell['name'] += ' ' + s['text'].strip(); cell['y1'] = s['bbox'][3]; cell['two'] = True
                    else:
                        cell = {'name': s['text'].strip(), 'x': x0, 'y0': y0, 'y1': s['bbox'][3], 'page': pno}
                        cells.append(cell)
                        if not blocks or blocks[-1]['kind'] != 'sets':
                            blocks.append({'kind': 'sets', 'cells': []})
                        blocks[-1]['cells'].append(cell)
                last_x = None
                continue
            text = ''.join(span_text(s) for s in sp)
            if blocks and blocks[-1]['kind'] != 'sets' and last_x and last_x[0] == l['col'] and abs(last_x[1] - l['x']) < 6:
                blocks[-1]['text'] += ' ' + text
            else:
                blocks.append({'kind': 'note', 'text': text})
                last_x = (l['col'], l['x'])
        if done:
            break
    glyphs = set()
    out = []
    for b in blocks:
        if b['kind'] == 'sets':
            sets = []
            for c in b['cells']:
                name = ' '.join(c['name'].split())
                pg = doc[c['page'] - 1]
                r = icon_rect(pg, c['x'], (c['y0'] + c['y1']) / 2)
                svg = svg_for(pg, r + (-0.5, -0.5, 0.5, 0.5)) if r else None
                ic = slug(name) if svg else None
                if svg and write_icons:
                    os.makedirs(SETS_DIR, exist_ok=True)
                    open(f'{SETS_DIR}/{ic}.svg', 'w').write(svg)
                sets.append({'name': name.rstrip('*'), **({'icon': ic} if ic else {}), **({'core': True} if name.endswith('*') else {})})
            out.append({'kind': 'sets', 'sets': sets})
        else:
            t = ' '.join(b['text'].replace('\t', ' ').split())
            t = re.sub(r'\s+([.,;:])', r'\1', t)
            glyphs |= set(re.findall(r'\{g:u([0-9a-f]+)\}', t)) | {f'{k:x}' for k, v in GLYPH_NAMES.items() if f'{{g:{v}}}' in t}
            out.append({'kind': b['kind'], 'text': t})
    if write_icons:
        for cp in glyphs:
            path = f"{GLYPH_DIR}/{GLYPH_NAMES.get(int(cp, 16), f'u{cp}')}.svg"
            if not os.path.exists(path):
                for pno in range(first, first + 4):
                    svg = glyph_svg(doc, doc[pno - 1], int(cp, 16))
                    if svg:
                        open(path, 'w').write(svg); break
    return out


if __name__ == '__main__':
    pdf, pages = sys.argv[1], [int(p) for p in sys.argv[2].split(',')]
    write = sys.argv[sys.argv.index('--write') + 1] if '--write' in sys.argv else None
    steps = sys.argv[sys.argv.index('--step') + 1].split(',') if '--step' in sys.argv else [str(p) for p in pages]
    doc = pymupdf.open(pdf)
    res = {}
    for p, key in zip(pages, steps):
        r = extract(doc, p, bool(write))
        res[key] = {'page': p, 'blocks': r}
        print(f'=== {key} (page {p})')
        if not r:
            print('  (no Setup heading)'); continue
        for b in r:
            if b['kind'] == 'sets':
                print('    [sets] ' + ', '.join(f"{s['name']}{'*' if s.get('core') else ''}{'' if s.get('icon') else ' (NO ICON)'}" for s in b['sets']))
            else:
                print({'step': '  * ', 'sub': '      - ', 'note': '    | '}[b['kind']] + b['text'])
    if write:
        path = f'src/data/setup/{write}.json'
        os.makedirs('src/data/setup', exist_ok=True)
        data = json.load(open(path)) if os.path.exists(path) else {}
        data.update(res)
        json.dump(data, open(path, 'w'), ensure_ascii=False, indent=1)
        print('wrote', path)
