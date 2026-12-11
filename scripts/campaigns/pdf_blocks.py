"""List the text blocks of campaign guide pages, numbered, so story passages can be picked.

Usage: python3 scripts/campaigns/pdf_blocks.py public/pdfs/<Guide>.pdf 3,6,11 [--all]

Each line is  <page>:<n>  <font> <size>  <text>.  Story text (narration) is set in
ArnoPro-Italic 9 pt in the 2026 guides; "Intro 1:" style passages start in ArnoPro-Bold.
By default only italic blocks and headings are listed; --all lists every block.
Blocks are ordered by column (left, then right) and then from top to bottom.
"""
import sys
import pymupdf


def blocks(doc, page):
    pg = doc[page - 1]
    mid = pg.rect.width / 2
    out = []
    for b in pg.get_text('dict')['blocks']:
        if b['type'] != 0:
            continue
        spans = [s for l in b['lines'] for s in l['spans']]
        text = ' '.join(' '.join(s['text'] for s in l['spans']) for l in b['lines'])
        text = ' '.join(text.split())
        if not text:
            continue
        total = sum(len(s['text']) for s in spans) or 1
        italic = sum(len(s['text']) for s in spans if 'Italic' in s['font']) / total
        col = 0 if b['bbox'][0] < mid - 20 else 1
        out.append({'col': col, 'y': b['bbox'][1], 'italic': italic, 'font': spans[0]['font'],
                    'size': round(spans[0]['size'], 1), 'text': text})
    out.sort(key=lambda x: (x['col'], x['y']))
    return out


if __name__ == '__main__':
    doc = pymupdf.open(sys.argv[1])
    show_all = '--all' in sys.argv
    for p in [int(x) for x in sys.argv[2].split(',')]:
        print(f'=== page {p}')
        for i, b in enumerate(blocks(doc, p)):
            if show_all or b['italic'] > 0.5 or b['size'] > 13:
                print(f"{p}:{i}  {b['font']} {b['size']}  {b['text'][:160]}")
