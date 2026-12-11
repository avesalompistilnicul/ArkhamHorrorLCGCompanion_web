// Reads the Arkham Grimoire's glossary (section I, pages 3–25) from the bundled PDF at runtime,
// with its wording exactly as printed. Port of OfficialGlossaryReader in OfficialGlossary.swift.
//
// Layout facts this relies on: entry headings are set at 14 pt (Teutonic), body text at 9 pt (Arno Pro),
// bullets are an 11 pt ornament glyph ("Æ" for a bullet, "=" for a sub-bullet), and page numbers are
// 14 pt digits. Game icons are private-use glyphs and are replaced with a bracketed name. Font sizes are
// used rather than font names because pdf.js no longer exposes the names.
import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface OfficialEntry {
  heading: string;
  /** Page of the Grimoire where the entry starts. */
  page: number;
  /** Paragraphs and bullet points, in order. Formatting is dropped, the words are not. */
  paragraphs: string[];
}

export const isKeyword = (e: OfficialEntry) => /is a keyword/i.test(e.paragraphs[0] ?? '');
export const entryText = (e: OfficialEntry) => e.paragraphs.join('\n');

const ICONS: Record<number, string> = {
  0xf250: '[willpower]', 0xf251: '[agility]', 0xf252: '[intellect]', 0xf253: '[fight]',
  0xf259: '[action]', 0xf25a: '[free]', 0xf26d: '[reaction]',
  0xf254: '[rogue]', 0xf255: '[survivor]', 0xf256: '[guardian]', 0xf257: '[mystic]', 0xf258: '[seeker]',
  0xf25b: '[skull]', 0xf25c: '[cultist]', 0xf25d: '[auto-fail]', 0xf25e: '[elder thing]', 0xf25f: '[elder sign]', 0xf260: '[tablet]',
  0xf261: '[unique]', 0xf263: '[per investigator]', 0xf26c: '[wild]', 0xf278: '[codex]',
};

function clean(text: string): string {
  let out = '';
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    out += c >= 0xe000 && c <= 0xf8ff ? (ICONS[c] ?? '[icon]') : ch;
  }
  return out.replace(/\( /g, '(').replace(/ {2,}/g, ' ').trim();
}

interface Line { y: number; items: { str: string; size: number }[] }

export async function readGlossary(doc: PDFDocumentProxy, first = 3, last = 25): Promise<OfficialEntry[]> {
  const entries: OfficialEntry[] = [];
  let heading: string | null = null;
  let startPage = 0;
  let paragraphs: string[] = [];
  let lastY: number | null = null;
  const flush = () => {
    if (heading && paragraphs.length) entries.push({ heading, page: startPage, paragraphs });
  };

  for (let p = first; p <= Math.min(last, doc.numPages); p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();

    // pdf.js returns the text column by column; group it into lines.
    const lines: Line[] = [];
    let cur: (Line & { lastX: number }) | null = null;
    for (const raw of content.items) {
      if (!('str' in raw)) continue;
      const x = raw.transform[4], y = raw.transform[5], size = Math.abs(raw.transform[3]);
      if (!cur || Math.abs(y - cur.y) > 3 || x < cur.lastX - 20) {
        if (cur && cur.items.length) lines.push(cur);
        cur = { y, items: [], lastX: x };
      }
      if (raw.str !== '') cur.items.push({ str: raw.str, size });
      cur.lastX = x + (raw.width || 0);
      if (raw.hasEOL) { lines.push(cur); cur = null; }
    }
    if (cur && cur.items.length) lines.push(cur);

    lastY = null;
    for (const ln of lines) {
      const trimmed = ln.items.map((i) => i.str).join('').trim();
      if (!trimmed || trimmed === 'ARKHAM GRIMOIRE') continue;
      const lead = ln.items.find((i) => i.str.trim() !== '');
      if (!lead) continue;
      const line = clean(trimmed);

      if (lead.size >= 13.5 && lead.size <= 15 && !/^\d+$/.test(trimmed)) {
        flush();
        heading = line;
        startPage = p;
        paragraphs = [];
        lastY = null;
        continue;
      }
      if (!heading) continue;

      if (lead.size > 10 && lead.size < 12 && /^[Æ=]/.test(trimmed)) {
        let t = line;
        if (t.startsWith('Æ')) t = '• ' + t.slice(1).trim();
        else if (t.startsWith('=')) t = '    – ' + t.slice(1).trim();
        paragraphs.push(t);
      } else if (lead.size >= 8.5 && lead.size <= 9.5) {
        // A gap larger than normal line spacing starts a new paragraph. A jump up
        // (next column) or a new page continues the current one.
        const newParagraph = paragraphs.length === 0 || (lastY != null && lastY - ln.y > 13.5);
        if (newParagraph) paragraphs.push(line);
        else {
          const last = paragraphs.pop()!;
          paragraphs.push(last.endsWith('-') ? last + line : last + ' ' + line);
        }
      } else {
        continue; // page numbers, titles, text inside card images
      }
      lastY = ln.y;
    }
  }
  flush();
  return entries;
}
