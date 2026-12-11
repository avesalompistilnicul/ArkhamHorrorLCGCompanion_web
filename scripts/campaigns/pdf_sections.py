"""Split guide pages into resolution-style sections ("Resolution 1:", "If no resolution was
reached …:", "Friends in Low Places 2:", "Investigator Defeat:") with their story text and
instructions.

Usage: python3 scripts/campaigns/pdf_sections.py public/pdfs/<Guide>.pdf 4,10 [--json]

Story text is the part before the first "Æ" instruction bullet; instructions are split on Æ
(main bullet) and = (sub-bullet). Text is read column by column, top to bottom.
"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import pymupdf
from pdf_blocks import blocks

HEAD = re.compile(r'(If no resolution was reached[^:]{0,120}:|Before reading any other resolution[^:]{0,80}:|Investigator Defeat:|Resolution \d+ ?:|Friends in Low Places \d+:|Epilogue \d+:)')
STOP = re.compile(r'(Design Notes|Codex:|Suggested Location Placement|DO NOT READ|Achievement List)')


def page_text(doc, pages):
    parts = []
    for p in pages:
        parts.append(f' §P{p}§ ')
        for b in blocks(doc, p):
            if b['font'].startswith(('Bolton', 'Teutonic')) or b['font'].startswith('ArkhamHorror'):
                if STOP.search(b['text']):
                    parts.append(' §STOP§ ')
                continue
            parts.append(b['text'])
    return ' '.join(parts)


def sections(doc, pages):
    text = page_text(doc, pages)
    out = []
    pieces = HEAD.split(text)
    page = pages[0]
    for i in range(1, len(pieces), 2):
        for m in re.finditer(r'§P(\d+)§', pieces[i - 1]):
            page = int(m.group(1))
        head = pieces[i].strip().rstrip(':').strip()
        body = re.sub(r'\s*§P\d+§\s*', ' ', pieces[i + 1].split('§STOP§')[0]).strip()
        story, _, rest = body.partition('Æ')
        instr = [x.strip() for x in re.split(r'\s*Æ\s*', 'Æ' + rest if rest else '') if x.strip()]
        instr = [re.sub(r'\s*=\s*', '\n  • ', x) for x in instr]
        clean = lambda t: re.sub(r'\s+', ' ', t).replace(' ,', ',').replace(' .', '.').replace(' :', ':').strip()
        out.append({'head': head, 'page': page, 'story': clean(story), 'instructions': [clean(x) if '\n' not in x else x for x in instr]})
    return out


if __name__ == '__main__':
    doc = pymupdf.open(sys.argv[1])
    res = sections(doc, [int(x) for x in sys.argv[2].split(',')])
    if '--json' in sys.argv:
        print(json.dumps(res, indent=1, ensure_ascii=False))
    else:
        for s in res:
            print('##', s['head']); print(s['story']); [print('  Æ', x) for x in s['instructions']]; print()
