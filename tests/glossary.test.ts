// Reads the bundled Grimoire with pdf.js in Node and checks the glossary parser.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { isKeyword, readGlossary } from '../src/model/officialGlossary';

describe('official glossary', () => {
  it('reads all 160 Grimoire glossary entries', async () => {
    const data = new Uint8Array(readFileSync('public/pdfs/Grimoire.pdf'));
    const doc = await getDocument({ data, verbosity: 0 }).promise;
    const entries = await readGlossary(doc as never);
    expect(entries).toHaveLength(160);
    const alert = entries.find((e) => e.heading === 'Alert')!;
    expect(alert.page).toBe(4);
    expect(isKeyword(alert)).toBe(true);
    expect(alert.paragraphs[2]).toMatch(/^• This attack occurs/);
    expect(entries.find((e) => e.heading === 'Activate Action')!.paragraphs[1]).toContain('[action] icons');
  }, 60000);
});
