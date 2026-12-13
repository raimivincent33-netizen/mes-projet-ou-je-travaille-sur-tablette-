// Convertit une police OTF en typeface JSON pour TextGeometry (glyphes utiles seulement)
import opentype from 'opentype.js'; import { writeFileSync } from 'node:fs';
const font = opentype.loadSync(process.argv[2]), scale = 100000 / ((font.unitsPerEm || 2048) * 72), r = v => Math.round(v * scale);
const glyphs = {};
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-!/ ') {
  const g = font.charToGlyph(ch); let o = '';
  for (const c of g.path.commands) {
    if (c.type === 'M') o += `m ${r(c.x)} ${r(c.y)} `; else if (c.type === 'L') o += `l ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'Q') o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    else if (c.type === 'C') o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: r(g.xMin || 0), x_max: r(g.xMax || 0), o };
}
writeFileSync(process.argv[3], JSON.stringify({ glyphs, familyName: font.names.fontFamily.en, ascender: r(font.ascender), descender: r(font.descender),
  underlinePosition: 0, underlineThickness: 0, boundingBox: { xMin: 0, yMin: r(font.descender), xMax: 0, yMax: r(font.ascender) }, resolution: 1000, original_font_information: {} }));
console.log(Object.keys(glyphs).length, 'glyphes');
