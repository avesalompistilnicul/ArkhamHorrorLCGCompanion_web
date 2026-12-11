// Copies the pdf.js decoders (JPEG 2000 images in the rules PDFs need openjpeg.wasm) and the
// standard font data into public/pdfjs/, so they are served next to the app. Runs before dev and build.
import { cpSync, mkdirSync } from 'node:fs';

const from = 'node_modules/pdfjs-dist';
const to = 'public/pdfjs';
mkdirSync(to, { recursive: true });
for (const dir of ['wasm', 'standard_fonts', 'iccs']) cpSync(`${from}/${dir}`, `${to}/${dir}`, { recursive: true });
console.log('pdf.js assets copied to', to);
