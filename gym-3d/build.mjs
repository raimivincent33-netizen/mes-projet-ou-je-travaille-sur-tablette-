// Assemble index.src.html -> build/index.html (Three.js empaqueté, polices et lib en ligne)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildSync } from '/home/user/mes-projet-ou-je-travaille-sur-tablette-/mon-montage/node_modules/esbuild/lib/main.js';
const V2 = '../gym-v2/';
const font = (fam, file, style = 'normal', weight = '400') =>
  `@font-face{font-family:"${fam}";src:url(data:font/woff2;base64,${readFileSync(V2 + 'fonts/' + file).toString('base64')}) format("woff2");font-style:${style};font-weight:${weight};}`;
const FONTS = font('Instrument Serif', 'InstrumentSerif.woff2', 'italic');
const scene = buildSync({ entryPoints: ['scene.js'], bundle: true, format: 'iife', minify: true, write: false, loader: { '.json': 'json' } }).outputFiles[0].text;
mkdirSync('build', { recursive: true });
const html = readFileSync('index.src.html', 'utf8').replace('/*FONTS*/', () => FONTS).replace('<!--LIB-->', () => `<script>\n${readFileSync(V2 + 'lib.js', 'utf8')}\n</script>`).replace('/*SCENE*/', () => scene.replace(/<\/script/g, '<\\/script'));
writeFileSync('build/index.html', html); console.log('build/index.html', (html.length / 1e6).toFixed(2), 'Mo');
