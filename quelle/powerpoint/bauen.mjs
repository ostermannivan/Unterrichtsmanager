/* Baut ../../pptx.js aus @aiden0z/pptx-renderer (Apache-2.0), mit den Schriften Carlito und Caladea (OFL).
   npm i --ignore-scripts @aiden0z/pptx-renderer@1.4.0 @fontsource/carlito @fontsource/caladea esbuild
   node bauen.mjs <Ordner mit node_modules> */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const base = path.resolve(process.argv[2]), here = path.dirname(new URL(import.meta.url).pathname), nm = path.join(base, 'node_modules');
const esbuild = createRequire(path.join(base, 'x.js'))('esbuild');
const dist = path.join(nm, '@aiden0z/pptx-renderer/dist');
let s = readFileSync(path.join(dist, 'aiden0z-pptx-renderer.es.js'), 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) throw new Error('Stelle nicht eindeutig: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
/* Kennungen an Formen und Absätzen, damit die App die Animationen zuordnen kann */
rep('const x = Ya(y, d);', 'const x = Ya(y, d); x && (x.dataset.nid = y.id);');
rep('const P = document.createElement("div");\n    P.style.width = "100%", P.style.minWidth = "0px", P.style.maxWidth = "100%"', 'const P = document.createElement("div"); P.dataset.pi = E;\n    P.style.width = "100%", P.style.minWidth = "0px", P.style.maxWidth = "100%"');
/* Aptos gibt es nur mit Office: Carlito als Ersatz */
rep('aptos: ["Aptos", "system-ui"', 'aptos: ["Aptos", "Carlito", "system-ui"');
rep('"aptos display": ["Aptos Display", "Aptos", "system-ui"', '"aptos display": ["Aptos Display", "Aptos", "Carlito", "system-ui"');
writeFileSync(path.join(dist, 'gepatcht.js'), s);
const font = (fam) => [[400, 'normal'], [400, 'italic'], [700, 'normal'], [700, 'italic']].map(([w, st]) => [w, st, readFileSync(path.join(nm, `@fontsource/${fam}/files/${fam}-latin-${w}-${st}.woff2`)).toString('base64')]);
const entry = path.join(base, 'eingang.js');
writeFileSync(entry, `export { parseZip, buildPresentation, renderSlide, RECOMMENDED_ZIP_LIMITS } from ${JSON.stringify(path.join(dist, 'gepatcht.js'))};
const F = ${JSON.stringify({ Carlito: font('carlito'), Caladea: font('caladea') })};
export function loadFonts() { return Promise.all(Object.entries(F).flatMap(([fam, l]) => l.map(([w, st, b]) => new FontFace(fam, 'url(data:font/woff2;base64,' + b + ')', { weight: String(w), style: st }).load().then((f) => document.fonts.add(f)).catch(() => {})))); }
`);
await esbuild.build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', globalName: 'PptxLib', target: 'es2020', outfile: path.join(here, '../../pptx.js'), define: { 'process.env.NODE_ENV': '"production"' }, external: ['pdfjs-dist', 'pdfjs-dist/*'], legalComments: 'none', charset: 'utf8',
  banner: { js: '/*! pptx-renderer (aiden0z, Apache-2.0, angepasst: Kennungen an Formen und Absätzen, Ersatzschrift) · ECharts und ZRender (Apache-2.0, BSD-3) · JSZip (MIT) · mtx-decompressor (MPL-2.0) · Carlito und Caladea (SIL OFL 1.1). Lizenztexte: quelle/powerpoint/lizenzen */' } });
