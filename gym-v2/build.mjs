// Assemble chaque *.src.html en une page autonome (lib + polices en base64) dans build/
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const font = (fam, file, style = 'normal', weight = '400') =>
  `@font-face{font-family:"${fam}";src:url(data:font/woff2;base64,${readFileSync('fonts/' + file).toString('base64')}) format("woff2");font-style:${style};font-weight:${weight};}`;
const FONTS = font('Instrument Serif', 'InstrumentSerif.woff2', 'italic') + font('Caveat', 'Caveat.woff2', 'normal', '700');
const LIB = readFileSync('lib.js', 'utf8');
mkdirSync('build', { recursive: true });
for (const f of readdirSync('.').filter(f => f.endsWith('.src.html'))) {
  const out = f.replace('.src.html', '.html');
  writeFileSync('build/' + out, readFileSync(f, 'utf8').replace('/*FONTS*/', FONTS).replace('<!--LIB-->', `<script>\n${LIB}\n</script>`));
  console.log('build/' + out);
}
