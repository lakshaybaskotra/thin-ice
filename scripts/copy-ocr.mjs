// Puts the screenshot reader's files in public/ocr so it runs in the visitor's
// browser and never loads code or sends pictures anywhere else.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
mkdirSync('public/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js');
for (const f of readdirSync('node_modules/tesseract.js-core'))
  if (/lstm.*\.wasm(\.js)?$/.test(f)) cpSync(`node_modules/tesseract.js-core/${f}`, `public/ocr/${f}`);
cpSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'public/ocr/eng.traineddata.gz');
