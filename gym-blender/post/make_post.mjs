// Fabrique les titres (PNG transparents) et la bande-son (WAV) depuis cards.html
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto('file://' + path.resolve('cards.html')); await p.evaluate(() => document.fonts.ready);
for (const id of 'ABCDE') await (await p.$('#' + id)).screenshot({ path: `card_${id}.png`, omitBackground: true });
const b64 = await p.evaluate(async () => {
  const sr = 48000, ctx = new OfflineAudioContext(2, sr * 24, sr); await buildAudio(ctx); const buf = await ctx.startRendering();
  const L = buf.getChannelData(0), R = buf.getChannelData(1), i16 = new Int16Array(L.length * 2);
  for (let i = 0; i < L.length; i++) { i16[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; i16[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
  const u8 = new Uint8Array(i16.buffer); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s);
});
writeFileSync('music.pcm', Buffer.from(b64, 'base64')); await b.close(); console.log('ok');
