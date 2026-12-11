import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { DOCS, type RulesDocument } from './model/rules';
import { readGlossary, type OfficialEntry } from './model/officialGlossary';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const docs = new Map<RulesDocument, Promise<PDFDocumentProxy>>();

/** Opens a bundled PDF once. Range requests mean only the pages viewed are downloaded. */
export function openDocument(d: RulesDocument): Promise<PDFDocumentProxy> {
  let p = docs.get(d);
  if (!p) {
    const url = new URL(DOCS[d].url, document.baseURI).href;
    const assets = (dir: string) => new URL(`pdfjs/${dir}/`, document.baseURI).href;
    p = pdfjs.getDocument({
      url,
      disableAutoFetch: true,
      disableStream: true,
      wasmUrl: assets('wasm'),
      standardFontDataUrl: assets('standard_fonts'),
      iccUrl: assets('iccs'),
    }).promise;
    p.catch(() => docs.delete(d));
    docs.set(d, p);
    p.then(() => keepForOffline(url)).catch(() => {});
  }
  return p;
}

/** Once a PDF has been opened, download the whole file in the background into the service worker's
 *  cache, so the rules stay readable offline (range requests are then served from the cache). */
async function keepForOffline(url: string) {
  if (!('caches' in window) || !navigator.serviceWorker?.controller) return;
  const cache = await caches.open('rules-pdfs');
  if (!(await cache.match(url))) await cache.add(url);
}

const CACHE_KEY = 'arkham-aid-official-glossary-v1';
let glossary: Promise<OfficialEntry[]> | null = null;

/** The Grimoire glossary, read from the PDF the first time and then cached on this device. */
export function loadOfficialGlossary(): Promise<OfficialEntry[]> {
  if (!glossary) {
    glossary = (async () => {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) return JSON.parse(cached) as OfficialEntry[];
      } catch { /* ignore */ }
      const entries = await readGlossary(await openDocument('grimoire'));
      try { if (entries.length) localStorage.setItem(CACHE_KEY, JSON.stringify(entries)); } catch { /* quota */ }
      return entries;
    })();
    glossary.catch(() => { glossary = null; });
  }
  return glossary;
}
