"""Build src/data/story/<campaign>.json from a story spec and the campaign guide PDF.

Usage: python3 scripts/campaigns/build_story.py scripts/campaigns/<campaign>.story.json

The spec lists passages; each paragraph is a block reference "page:n" from pdf_blocks.py.
Optional per-paragraph edits: {"ref": "3:4", "strip": ["Setup"], "drop_prefix": "Intro 1:"}.

"sections" adds resolution-style passages found by pdf_sections.py ("Resolution 1:", "If no
resolution was reached…:", "Friends in Low Places 2:", "Epilogue 1:"):
  {"step": "<step id>", "pages": "4", "kind": "resolution", "only": {"<head>": {"when": …}}}
kind defaults to "resolution"; "only" (optional) keeps just those heads, with extra fields.
Each gets "head" (the heading as printed), "paragraphs" (its story text) and "instructions".
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import pymupdf
from pdf_blocks import blocks
from pdf_sections import sections
import re

spec = json.load(open(sys.argv[1]))
doc = pymupdf.open(spec['pdf'])
cache = {}
out = {'campaign': spec['campaign'], 'passages': []}
for p in spec['passages']:
    paras = []
    for ref in p['paragraphs']:
        r = ref if isinstance(ref, dict) else {'ref': ref}
        page, n = map(int, r['ref'].split(':'))
        if page not in cache:
            cache[page] = blocks(doc, page)
        text = cache[page][n]['text']
        if r.get('drop_prefix') and text.startswith(r['drop_prefix']):
            text = text[len(r['drop_prefix']):].strip()
        for s in r.get('strip', []):
            if text.endswith(s):
                text = text[: -len(s)].strip()
        text = text.replace(' ,', ',').replace(' .', '.').replace('“ ', '“').replace(' ”', '”')
        paras.append(text)
    q = {k: v for k, v in p.items() if k != 'paragraphs'}
    q['paragraphs'] = paras
    q['audio'] = f"audio/{spec['campaign']}/{p['id']}.mp3"
    out['passages'].append(q)
def short(head):
    if head.startswith('If no resolution'):
        return 'No resolution'
    if head.startswith('Before reading'):
        return 'Before any resolution'
    return head


for sec in spec.get('sections', []):
    for x in sections(doc, [int(p) for p in str(sec['pages']).split(',')]):
        only = sec.get('only')
        if only is not None and x['head'] not in only:
            continue
        slug = re.sub(r'[^a-z0-9]+', '-', short(x['head']).lower()).strip('-')
        q = {'id': f"{sec['step']}-{slug}", 'step': sec['step'], 'kind': sec.get('kind', 'resolution'),
             'title': short(x['head']), 'head': x['head'], 'page': x['page']}
        q.update((only or {}).get(x['head'], {}))
        q['paragraphs'] = [x['story']] if x['story'] else []
        q['instructions'] = x['instructions']
        q['audio'] = f"audio/{spec['campaign']}/{q['id']}.mp3"
        out['passages'].append(q)

dest = os.path.join('src', 'data', 'story', f"{spec['campaign']}.json")
os.makedirs(os.path.dirname(dest), exist_ok=True)
json.dump(out, open(dest, 'w'), indent=1, ensure_ascii=False)
print('wrote', dest, len(out['passages']), 'passages')
