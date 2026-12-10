// Convertit une police OTF/TTF en police « typeface » pour les textes 3D de three.js (TextGeometry).
// Usage : node scripts/police-3d.cjs entree.otf sortie.json
const opentype = require("opentype.js");
const fs = require("fs");
const [, , entree, sortie] = process.argv;
const font = opentype.loadSync(entree);
const scale = (1000 * 100) / ((font.unitsPerEm || 2048) * 72);
const texte = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~«»€°’…ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜàâäçéèêëîïôöùûüœŒ";
const glyphs = {};
for (const ch of texte) {
  const g = font.charToGlyph(ch);
  if (!g) continue;
  const token = { ha: Math.round(g.advanceWidth * scale), x_min: Math.round((g.xMin || 0) * scale), x_max: Math.round((g.xMax || 0) * scale), o: "" };
  for (const c of g.path.commands) {
    const r = (v) => Math.round(v * scale);
    if (c.type === "M") token.o += `m ${r(c.x)} ${r(c.y)} `;
    else if (c.type === "L") token.o += `l ${r(c.x)} ${r(c.y)} `;
    else if (c.type === "Q") token.o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    else if (c.type === "C") token.o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  glyphs[ch] = token;
}
const out = {
  glyphs,
  familyName: font.names.fontFamily.en,
  ascender: Math.round(font.ascender * scale),
  descender: Math.round(font.descender * scale),
  underlinePosition: Math.round((font.tables.post.underlinePosition || 0) * scale),
  underlineThickness: Math.round((font.tables.post.underlineThickness || 0) * scale),
  boundingBox: { yMin: Math.round(font.tables.head.yMin * scale), xMin: Math.round(font.tables.head.xMin * scale), yMax: Math.round(font.tables.head.yMax * scale), xMax: Math.round(font.tables.head.xMax * scale) },
  resolution: 1000,
  original_font_information: font.tables.name,
  cssFontWeight: "normal",
  cssFontStyle: "normal",
};
fs.writeFileSync(sortie, JSON.stringify(out));
console.log("Police 3D :", sortie, Object.keys(glyphs).length, "caractères");
