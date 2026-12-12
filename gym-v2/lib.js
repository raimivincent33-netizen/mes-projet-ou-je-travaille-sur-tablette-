// ===== helpers partagés (pur temps) =====
function spring(t, w = 14, z = 0.82) {
  if (t <= 0) return 0;
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
}
const track = (v0, keys) => t => { let v = v0, p = v0; for (const [tk, val, w, z] of keys) { v += (val - p) * spring(t - tk, w, z); p = val; } return v; };
const kf = keys => t => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) { const [a, va] = keys[i - 1], [b, vb, e = ease] = keys[i]; if (t <= b) return lerp(va, vb, e((t - a) / (b - a))); } return keys[keys.length - 1][1]; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = x => (x = clamp(x), 1 - Math.pow(1 - x, 3));
const ei = x => (x = clamp(x), x * x * x);
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const rng = s => () => (s = (s + 0x6D2B79F5) | 0, s = Math.imul(s ^ (s >>> 15), 1 | s), s ^= s + Math.imul(s ^ (s >>> 7), 61 | s), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
const $ = id => document.getElementById(id);
// entrée sur ressort, sortie courte et tôt, avec flou
function vis(t, tin, tout, dOut = 0.14, w = 26) {
  const e = spring(t - tin, w, 1), x = tout == null ? 0 : clamp((t - tout) / dOut), xo = x * x;
  return { o: e * (1 - xo), b: (1 - e) * 12 + xo * 12, dy: (1 - e) * 30 - xo * 16, e };
}
function applyVis(el, v, extra = '') {
  el.style.opacity = v.o; el.style.filter = v.b > 0.3 ? `blur(${v.b.toFixed(1)}px)` : 'none';
  el.style.transform = `translateY(${v.dy}px) ${extra}`;
}
function show(el, on) { el.style.display = on ? '' : 'none'; return on; }

// ===== grain (tuiles semées, cycle) =====
function makeGrain(seed = 7, n = 6, size = 256) {
  const r = rng(seed), tiles = [];
  for (let k = 0; k < n; k++) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'), im = g.createImageData(size, size);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); tiles.push(c.toDataURL());
  }
  return tiles;
}

// ===== synthèse audio (Offline/AudioContext) =====
function Synth(ctx) {
  const sr = ctx.sampleRate, R = rng(1234);
  const nb = ctx.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  const master = ctx.createGain(); master.gain.value = 0.8; master.connect(comp); comp.connect(ctx.destination);
  const music = ctx.createGain(); music.gain.value = 0.55; music.connect(master);
  const sfx = ctx.createGain(); sfx.gain.value = 0.75; sfx.connect(master);
  const env = (g, t, a, peak, d, end = 0.0001) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); };
  const noise = (t, dur) => { const s = ctx.createBufferSource(); s.buffer = nb; s.start(t, R() * 1.0); s.stop(t + dur + 0.05); return s; };
  const pan = (node, p) => { if (!p) return node; const pn = ctx.createStereoPanner(); pn.pan.value = p; node.connect(pn); return pn; };
  const S = {
    music, sfx,
    kick(t, g = 1, bus = music) {
      const o = ctx.createOscillator(), a = ctx.createGain();
      o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
      env(a, t, 0.002, g, 0.38); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.45);
      const n = noise(t, 0.02), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 3000;
      env(b, t, 0.001, g * 0.25, 0.015); n.connect(f); f.connect(b); b.connect(bus);
    },
    clap(t, g = 0.5, bus = music) {
      for (const d of [0, 0.011, 0.023]) {
        const n = noise(t + d, 0.2), f = ctx.createBiquadFilter(), b = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 1.2;
        env(b, t + d, 0.001, g, d === 0.023 ? 0.16 : 0.02); n.connect(f); f.connect(b); b.connect(bus);
      }
    },
    hat(t, g = 0.12, open = false, bus = music) {
      const n = noise(t, 0.3), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 7500;
      env(b, t, 0.001, g, open ? 0.22 : 0.035); n.connect(f); f.connect(b); pan(b, 0.25).connect(bus);
    },
    snare(t, g = 0.35, bus = music) {
      const n = noise(t, 0.25), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.7;
      env(b, t, 0.001, g, 0.14); n.connect(f); f.connect(b); b.connect(bus);
      const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      env(a, t, 0.001, g * 0.5, 0.08); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.15);
    },
    bass(t, f, dur, g = 0.38, bus = music) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f / 2;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.setValueAtTime(g, t + dur * 0.7); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); o2.connect(lp); lp.connect(a); a.connect(bus); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    },
    pad(t, freqs, dur, g = 0.07, bus = music, cutoff = 1800) {
      const lp = ctx.createBiquadFilter(), a = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = cutoff;
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(0.4, dur / 3)); a.gain.setValueAtTime(g, t + dur * 0.75); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      lp.connect(a); a.connect(bus);
      freqs.forEach((f, i) => [-6, 6].forEach(dt => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; const p = pan(o, i % 2 ? 0.3 : -0.3); p.connect(lp); o.start(t); o.stop(t + dur + 0.05); }));
    },
    pluck(t, f, g = 0.12, bus = music, p = 0) {
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), a = ctx.createGain(); o.type = 'square'; o.frequency.value = f;
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(4000, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.25);
      env(a, t, 0.003, g, 0.28); o.connect(lp); lp.connect(a); pan(a, p).connect(bus); o.start(t); o.stop(t + 0.35);
    },
    riser(t0, t1, g = 0.22, bus = sfx) {
      const n = noise(t0, t1 - t0), f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 2.5;
      f.frequency.setValueAtTime(300, t0); f.frequency.exponentialRampToValueAtTime(7000, t1);
      a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g, t1 - 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t1 + 0.03);
      n.connect(f); f.connect(a); a.connect(bus);
    },
    impact(t, g = 0.8, bus = sfx) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.6);
      env(a, t, 0.003, g, 0.9); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 1);
      const n = noise(t, 0.5), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, t); f.frequency.exponentialRampToValueAtTime(200, t + 0.4);
      env(b, t, 0.002, g * 0.45, 0.4); n.connect(f); f.connect(b); b.connect(bus);
    },
    whoosh(t, dur = 0.35, g = 0.25, bus = sfx, p = 0) {
      const n = noise(t, dur), f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(3200, t + dur * 0.6); f.frequency.exponentialRampToValueAtTime(600, t + dur);
      a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + dur * 0.55); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(a); pan(a, p).connect(bus);
    },
    blip(t, f = 1200, g = 0.09, bus = sfx) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f;
      env(a, t, 0.002, g, 0.07); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.1);
    },
    click(t, g = 0.22, bus = sfx) {   // paire appui/relâche
      [[0, 1], [0.07, 0.55]].forEach(([d, k]) => {
        const n = noise(t + d, 0.02), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = d ? 3800 : 2600; f.Q.value = 3;
        env(b, t + d, 0.0008, g * k, 0.018); n.connect(f); f.connect(b); b.connect(bus);
      });
    },
    key(t, g = 0.1, bus = sfx) {
      const n = noise(t, 0.03), f = ctx.createBiquadFilter(), b = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 3000 + R() * 1500; f.Q.value = 4;
      env(b, t, 0.0008, g, 0.025); n.connect(f); f.connect(b); pan(b, R() * 0.4 - 0.2).connect(bus);
    },
    chime(t, f = 880, g = 0.12, bus = sfx, d = 1.2) {
      [1, 2, 3.01].forEach((m, i) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = f * m; env(a, t, 0.004, g / (i + 1), d / (i + 1)); o.connect(a); a.connect(bus); o.start(t); o.stop(t + d + 0.1); });
    },
    thump(t, g = 0.35, bus = sfx) {
      const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
      env(a, t, 0.002, g, 0.2); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.3);
    },
  };
  return S;
}
// notes (La = 440)
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);

// ===== lecteur d'aperçu (hors ?render) =====
function startPreview() {
  if (location.search.includes('render')) { document.body.classList.add('render'); seek(0); return; }
  const st = $('stage'), fit = () => { const k = Math.min(innerWidth / VIDEO.w, (innerHeight - 60) / VIDEO.h); st.style.transform = `scale(${k})`; st.style.transformOrigin = 'top left'; };
  fit(); addEventListener('resize', fit);
  const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:56px;background:#111;display:flex;gap:12px;align-items:center;padding:0 16px;font:14px system-ui;color:#fff;z-index:9';
  bar.innerHTML = '<button id="pp" style="font:inherit;padding:6px 14px">▶ Lecture</button><input id="sc" type="range" min="0" max="1000" value="0" style="flex:1"><span id="tc">0.00</span>';
  document.body.appendChild(bar);
  let buf, ac, src, startAt = 0, offset = 0, playing = false;
  async function play() {
    ac ??= new AudioContext();
    if (!buf && window.buildAudio) { const off = new OfflineAudioContext(2, Math.ceil(48000 * VIDEO.duration), 48000); await buildAudio(off); buf = await off.startRendering(); }
    if (buf) { src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start(0, offset % VIDEO.duration); }
    startAt = ac.currentTime; playing = true; $('pp').textContent = '❚❚ Pause';
  }
  function pause() { if (!playing) return; offset += ac.currentTime - startAt; src && src.stop(); playing = false; $('pp').textContent = '▶ Lecture'; }
  const now = () => playing ? (offset + ac.currentTime - startAt) % VIDEO.duration : offset;
  $('pp').onclick = () => playing ? pause() : play();
  $('sc').oninput = e => { const was = playing; pause(); offset = e.target.value / 1000 * VIDEO.duration; if (was) play(); };
  (function loop() { const t = now(); seek(t); $('tc').textContent = t.toFixed(2); if (playing) $('sc').value = t / VIDEO.duration * 1000; requestAnimationFrame(loop); })();
}
