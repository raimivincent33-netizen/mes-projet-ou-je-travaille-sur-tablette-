// FORGE CLUB 3D: decor "studio Blender" (AgX, ombres douces, bloom, lumière volumétrique),
// caméra qui suit vers la gauche, travellings, orbite, grue et coups de fouet gauche / droite.
// Tout se calcule à partir de t (seek pur), aléatoire seedé.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fontJson from './font-black.json';

const W = 1080, H = 1920, DUR = 30, FPS = 30;
window.VIDEO = { w: W, h: H, duration: DUR, fps: FPS };
const LIME = 0xC8FF2E, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- rendu ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('gl').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const BG = 0x08090c;
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 14, 46);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.32;

const camera = new THREE.PerspectiveCamera(38, W / H, 0.05, 200);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.32, 0.3, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- utilitaires temps ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => (x = clamp(x), x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eio5 = x => (x = clamp(x), x < .5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2);
const eo = x => (x = clamp(x), 1 - Math.pow(1 - x, 3));
const eo4 = x => (x = clamp(x), 1 - Math.pow(1 - x, 4));
const spring = (t, w = 14, z = 0.55) => { if (t <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); };
const rng = s => () => (s = (s + 0x6D2B79F5) | 0, s = Math.imul(s ^ (s >>> 15), 1 | s), s ^= s + Math.imul(s ^ (s >>> 7), 61 | s), ((s ^ (s >>> 14)) >>> 0) / 4294967296);

// ---------- textures dessinées ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// sol : dalles de caoutchouc de salle, grain fin
const floorTex = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h);
  const R = rng(3), id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
  g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10);
});
floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(100, 15);
const roughTex = canvasTex(256, 256, (g, w, h) => {
  const R = rng(9); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = 140 + R() * 70; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
}, false);
roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping; roughTex.repeat.set(200, 30);
// halo vertical pour les cônes de lumière
const coneTex = canvasTex(64, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const dotTex = canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
// étiquette circulaire du disque
const plateLabel = canvasTex(1024, 1024, (g, w) => {
  g.clearRect(0, 0, w, w); g.translate(w / 2, w / 2);
  g.strokeStyle = '#C8FF2E'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 470, 0, 7); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 330, 0, 7); g.stroke();
  g.fillStyle = '#C8FF2E'; g.font = '900 92px "Inter Display", Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const txt = 'FORGE  CLUB  ·  20 KG  ·  ';
  const chars = [...(txt + txt)]; const step = Math.PI * 2 / chars.length;
  chars.forEach((ch, i) => { g.save(); g.rotate(i * step); g.translate(0, -400); g.fillText(ch, 0, 0); g.restore(); });
});

// ---------- matériaux ----------
const M = {
  floor: new THREE.MeshStandardMaterial({ map: floorTex, roughnessMap: roughTex, roughness: 0.55, metalness: 0 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x0f1014, roughness: 0.9 }),
  rubber: new THREE.MeshPhysicalMaterial({ color: 0x141518, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.16, envMapIntensity: 2.2 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 1, roughness: 0.38, envMapIntensity: 1.6 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1b1c21, metalness: 0.6, roughness: 0.4 }),
  lime: new THREE.MeshPhysicalMaterial({ color: LIME, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 }),
  limeGlow: new THREE.MeshStandardMaterial({ color: LIME, emissive: LIME, emissiveIntensity: 1.6, toneMapped: true }),
  marble: new THREE.MeshPhysicalMaterial({ color: 0x1d1e23, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }),
  label: new THREE.MeshStandardMaterial({ map: plateLabel, transparent: true, emissive: 0xffffff, emissiveMap: plateLabel, emissiveIntensity: 0.25, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }),
};
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

// ---------- décor ----------
const floor = add(new THREE.PlaneGeometry(400, 60), M.floor, -20, 0, 0, scene, false); floor.rotation.x = -Math.PI / 2;
const wall = add(new THREE.PlaneGeometry(400, 30), M.wall, -20, 15, -9, scene, false);
// néons verticaux sur le mur du fond (ils filent pendant les coups de fouet)
for (let x = -70; x <= 40; x += 4.5) {
  add(new THREE.BoxGeometry(0.09, 7, 0.09), M.limeGlow, x, 3.6, -8.8, scene, false);
}
// rampe horizontale basse
add(new THREE.BoxGeometry(400, 0.05, 0.05), M.limeGlow, -20, 0.03, -8.7, scene, false);
// piliers au premier plan (parallaxe des travellings)
for (let x = -64; x <= 36; x += 7.5) {
  if (Math.abs(x - 16) < 6 || Math.abs(x + 41) < 3) continue;
  add(new THREE.BoxGeometry(0.55, 12, 0.55), M.dark, x, 6, 2.0);
}
// lumières de station : spot + cône volumétrique + flaque
const coneMat = new THREE.MeshBasicMaterial({ color: 0xfff6e6, map: coneTex, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
function station(x, z = 0, power = 60) {
  const s = new THREE.SpotLight(0xfff1dc, power, 16, 0.42, 0.65, 1.6);
  s.position.set(x, 9, z + 0.5); s.target.position.set(x, 0, z); scene.add(s, s.target);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 3.6, 9, 48, 1, true), coneMat);
  cone.position.set(x, 4.5, z); scene.add(cone);
  return s;
}
// clé + ombres : une directionnelle qui suit la caméra
const sun = new THREE.DirectionalLight(0xfff0de, 1.4);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 30 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x9fb0ff, 0x101010, 0.25));
const rimA = new THREE.PointLight(LIME, 2.5, 7, 2); scene.add(rimA);

// ---------- objets ----------
// disque de musculation (profil tourné, comme un "Screw/Lathe" Blender)
const prof = [[0.11, -0.065], [0.24, -0.065], [0.3, -0.05], [0.76, -0.05], [0.84, -0.095], [0.9, -0.085], [0.9, 0.085], [0.84, 0.095], [0.76, 0.05], [0.3, 0.05], [0.24, 0.065], [0.11, 0.065], [0.11, -0.065]]
  .map(([r, y]) => new THREE.Vector2(r, y));
const plateGeo = new THREE.LatheGeometry(prof, 96); plateGeo.rotateX(Math.PI / 2);
function makePlate(mat = M.rubber, label = true) {
  const g = new THREE.Group();
  add(plateGeo, mat, 0, 0, 0, g);
  const hub = add(new THREE.CylinderGeometry(0.115, 0.115, 0.15, 48, 1, true), M.chrome, 0, 0, 0, g); hub.rotation.x = Math.PI / 2;
  const hubR = add(new THREE.RingGeometry(0.06, 0.12, 48), M.chrome, 0, 0, 0.072, g); const hubR2 = hubR.clone(); hubR2.position.z = -0.072; hubR2.rotation.y = Math.PI; g.add(hubR2);
  if (label) { const l = add(new THREE.CircleGeometry(0.77, 96), M.label, 0, 0, 0.0505, g, false); const l2 = l.clone(); l2.position.z = -0.0505; l2.rotation.y = Math.PI; g.add(l2); }
  return g;
}
// 1) le disque qui roule
const plate = makePlate(); scene.add(plate);
station(0, 0, 70);

// 2) rack d'haltères
const RACK_X = -11;
const rack = new THREE.Group(); rack.position.set(RACK_X, 0, -1.6); scene.add(rack);
for (const [y, d] of [[0.55, 0.0], [1.05, -0.45]]) {
  const shelf = add(new THREE.BoxGeometry(7.2, 0.05, 0.42), M.steel, 0, y, d, rack); shelf.rotation.x = -0.18;
}
for (const x of [-3.6, 3.6]) for (const z of [0.15, -0.6]) add(new THREE.BoxGeometry(0.07, z > 0 ? 0.6 : 1.1, 0.07), M.dark, x, (z > 0 ? 0.6 : 1.1) / 2, z, rack);
const hexGeo = (r) => { const g = new THREE.CylinderGeometry(r, r, 0.13, 6); g.rotateZ(Math.PI / 2); return g; };
const handleGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.36, 24); handleGeo.rotateZ(Math.PI / 2);
function dumbbell(r) {
  const g = new THREE.Group();
  add(handleGeo, M.chrome, 0, 0, 0, g);
  for (const s of [-1, 1]) { add(hexGeo(r), M.rubber, s * 0.245, 0, 0, g); add(new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.012, 6).rotateZ(Math.PI / 2), M.limeGlow, s * 0.315, 0, 0, g, false); }
  return g;
}
const bells = [];
for (let i = 0; i < 10; i++) {
  const r = 0.085 + i * 0.008, tier = i < 5 ? 0 : 1, k = i % 5;
  const db = dumbbell(r); db.rotation.y = Math.PI / 2;
  db.position.set(-2.9 + k * 1.45, (tier ? 1.05 : 0.55) + r * 0.9 + 0.03, tier ? -0.45 : 0.0);
  rack.add(db); bells.push(db);
}
station(RACK_X, -1, 55);
// mot 3D "FORCE" derrière le rack
const font = new FontLoader().parse(fontJson);
function word(txt, size, depth, mat, bevel = 0.02) {
  const geo = new TextGeometry(txt, { font, size, depth, curveSegments: 6, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3 });
  geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -depth / 2);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const FORCE = new THREE.Group(); FORCE.position.set(RACK_X - 0.3, 0, -4.6); scene.add(FORCE);
const forceLetters = [];
{ let x = 0; const parts = [...'FORCE'].map(ch => word(ch, 1.9, 0.5, M.lime, 0.03));
  const widths = parts.map(p => { p.geometry.computeBoundingBox(); return p.geometry.boundingBox.max.x - p.geometry.boundingBox.min.x; });
  const tot = widths.reduce((a, b) => a + b, 0) + 0.12 * 4; x = -tot / 2;
  parts.forEach((p, i) => { const g = new THREE.Group(); g.add(p); g.position.x = x + widths[i] / 2; x += widths[i] + 0.12; FORCE.add(g); forceLetters.push(g); }); }

// 3) kettlebell héros sur socle
const KB_X = -27;
add(new THREE.CylinderGeometry(1.05, 1.1, 0.5, 96), M.marble, KB_X, 0.25, 0);
const ringGlow = add(new THREE.TorusGeometry(1.08, 0.018, 12, 128), M.limeGlow, KB_X, 0.5, 0, scene, false); ringGlow.rotation.x = Math.PI / 2;
const kb = new THREE.Group(); kb.position.set(KB_X, 0.5, 0); scene.add(kb);
{
  const body = add(new THREE.SphereGeometry(0.5, 96, 64), M.lime, 0, 0.47, 0, kb); body.scale.set(1, 0.93, 1);
  const base = add(new THREE.CylinderGeometry(0.3, 0.32, 0.06, 64), M.lime, 0, 0.03, 0, kb);
  const hd = add(new THREE.TorusGeometry(0.3, 0.055, 24, 96, Math.PI), M.lime, 0, 0.98, 0, kb);
  for (const s of [-1, 1]) { const p = add(new THREE.CylinderGeometry(0.055, 0.07, 0.2, 24), M.lime, s * 0.3, 0.9, 0, kb); p.rotation.z = s * 0.15; }
  const tag = add(new THREE.CircleGeometry(0.17, 64), M.label, 0, 0.47, 0.502, kb, false); tag.scale.setScalar(0.62); tag.position.z = 0.468 + 0.0;
  void base; void hd;
}
station(KB_X, 0, 80);
const kbRim = new THREE.PointLight(0xffffff, 10, 6, 2); kbRim.position.set(KB_X - 1.6, 2.2, -1.6); scene.add(kbRim);

// 4) barre olympique
const BAR_X = -41;
const bar = new THREE.Group(); bar.position.set(BAR_X, 0.9, 0); scene.add(bar);
{
  const shaft = add(new THREE.CylinderGeometry(0.028, 0.028, 2.6, 32), M.chrome, 0, 0, 0, bar); shaft.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    const sl = add(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 32), M.chrome, s * 1.55, 0, 0, bar); sl.rotation.z = Math.PI / 2;
    const col = add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 32), M.steel, s * 1.33, 0, 0, bar); col.rotation.z = Math.PI / 2;
    const p1 = makePlate(M.rubber); p1.rotation.y = Math.PI / 2; p1.position.x = s * 1.43; bar.add(p1);
    const p2 = makePlate(M.lime, false); p2.rotation.y = Math.PI / 2; p2.scale.setScalar(0.82); p2.position.set(s * 1.6, 0, 0); bar.add(p2);
    const ec = add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 32), M.steel, s * 1.9, 0, 0, bar); ec.rotation.z = Math.PI / 2;
  }
}
station(BAR_X, 0, 70);
// magnésie : poussière qui jaillit quand la barre décolle
const CH = 420, chalkPos = new Float32Array(CH * 3), chalkSeed = [];
{ const R = rng(77); for (let i = 0; i < CH; i++) chalkSeed.push([R() * 2 - 1, R(), R() * 2 - 1, R(), R()]); }
const chalkGeo = new THREE.BufferGeometry(); chalkGeo.setAttribute('position', new THREE.BufferAttribute(chalkPos, 3));
const chalk = new THREE.Points(chalkGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.06, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfffaf0 }));
scene.add(chalk);

// 5) logo final FORGE / CLUB en 3D
const LOGO_X = 16;
const logo = new THREE.Group(); logo.position.set(LOGO_X, 0, -0.6); scene.add(logo);
const logoLetters = [];
function lineOf(txt, size, depth, mat, y, gap) {
  const parts = [...txt].map(ch => word(ch, size, depth, mat, 0.035));
  const widths = parts.map(p => { p.geometry.computeBoundingBox(); return p.geometry.boundingBox.max.x - p.geometry.boundingBox.min.x; });
  let x = -(widths.reduce((a, b) => a + b, 0) + gap * (parts.length - 1)) / 2;
  return parts.map((p, i) => { const g = new THREE.Group(); g.add(p); g.position.set(x + widths[i] / 2, y, 0); x += widths[i] + gap; logo.add(g); return g; });
}
const L1 = lineOf('FORGE', 0.88, 0.36, M.lime, 0.86, 0.05), L2 = lineOf('CLUB', 0.62, 0.28, M.steel, 0.0, 0.06);
logoLetters.push(...L1, ...L2);
add(new THREE.BoxGeometry(4.4, 0.05, 1.2), M.marble, LOGO_X, 0.025, -0.6);
const logoLine = add(new THREE.BoxGeometry(4.4, 0.02, 0.02), M.limeGlow, LOGO_X, 0.06, 0.0, scene, false);
station(LOGO_X, -0.6, 90);
const logoBack = new THREE.PointLight(LIME, 12, 8, 2); logoBack.position.set(LOGO_X, 1.6, -2.6); scene.add(logoBack);

// poussière dans l'air (toutes stations)
const DN = 900, dustPos = new Float32Array(DN * 3), dustSeed = [];
{ const R = rng(5); for (let i = 0; i < DN; i++) dustSeed.push([-60 + R() * 90, R() * 6, -6 + R() * 9, R() * 6.28, 0.2 + R() * 0.6]); }
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: dotTex, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff3d8 })));

// ---------- animation des objets ----------
const PLATE_T = 3.4;
const barY = t => { const up = eio(seg(t, 16.3, 17.6)), settle = spring(t - 17.6, 18, 0.35); return 0.9 + up * 1.35 + (t > 17.6 ? (1 - settle) * -0.08 : 0); };
const plateX = t => 9.5 * (1 - eo4(t / PLATE_T)) + (t > PLATE_T ? 0 : 0);
function animateObjects(t) {
  // disque : roule vers la gauche, freine, oscille et se pose
  const x = plateX(t), rock = t > PLATE_T ? Math.sin((t - PLATE_T) * 9) * Math.exp(-(t - PLATE_T) * 3.2) * 0.09 : 0;
  plate.position.set(x, 0.9, 0.2); plate.rotation.set(0, 0, (9.5 - x) / 0.9 * 1 + rock);
  plate.rotation.x = rock * 0.6;
  // haltères : petite vague quand la caméra passe
  bells.forEach((b, i) => { const k = spring(t - (5.6 + (9 - i % 5) * 0.12 + (i > 4 ? 0.08 : 0)), 16, 0.4); b.position.x = -2.9 + (i % 5) * 1.45; b.rotation.x = (1 - k) * 0.0; b.rotation.z = Math.sin(k * Math.PI) * 0.0; b.scale.setScalar(t < 5 ? 1 : 1); });
  // FORCE : chaque lettre se lève depuis le sol (rotation sur l'arête, ressort)
  forceLetters.forEach((g, i) => { const k = spring(t - (5.4 + i * 0.16), 11, 0.5); g.rotation.x = -(1 - k) * Math.PI / 2; g.position.y = 0; });
  // kettlebell : lévite et tourne
  const kk = seg(t, 10.2, 11.2);
  kb.position.y = 0.5 + eo(kk) * 0.35 + Math.sin(t * 2.2) * 0.04 * kk;
  kb.rotation.y = -0.6 + t * 0.55;
  
  ringGlow.scale.setScalar(1 + 0.04 * Math.sin(t * 3));
  // barre : décolle et monte au-dessus de la tête
  bar.position.y = barY(t);
  bar.rotation.x = Math.sin(seg(t, 16.3, 17.6) * Math.PI) * 0.08;
  // magnésie
  const ct = t - 16.3;
  for (let i = 0; i < CH; i++) {
    const [dx, sp, dz, side, life] = chalkSeed[i], u = ct * (0.6 + sp);
    const sx = (side > 0.5 ? 1 : -1) * (1.2 + Math.abs(dx) * 0.6);
    chalkPos[i * 3] = BAR_X + sx + dx * u * 0.9; chalkPos[i * 3 + 1] = 0.15 + u * (0.9 + life) - u * u * 0.25; chalkPos[i * 3 + 2] = dz * u * 0.9;
  }
  chalkGeo.attributes.position.needsUpdate = true;
  chalk.material.opacity = ct > 0 ? 0.65 * Math.exp(-ct * 0.9) * clamp(ct * 8) : 0;
  // logo : lettres qui tombent avec rebond, puis CLUB qui bascule
  L1.forEach((g, i) => { const k = spring(t - (20.9 + i * 0.09), 13, 0.42); g.position.y = 0.86 + (1 - k) * 5; g.rotation.z = (1 - k) * 0.25 * (i % 2 ? 1 : -1); });
  L2.forEach((g, i) => { const k = spring(t - (22.3 + i * 0.1), 12, 0.45); g.rotation.x = -(1 - k) * Math.PI / 2; });
  logoLine.scale.x = Math.max(0.001, eo(seg(t, 22.0, 23.0)));
  // poussière
  for (let i = 0; i < DN; i++) {
    const [x, y, z, ph, sp] = dustSeed[i];
    dustPos[i * 3] = x + Math.sin(t * 0.3 * sp + ph) * 0.4; dustPos[i * 3 + 1] = (y + t * 0.05 * sp) % 6; dustPos[i * 3 + 2] = z + Math.cos(t * 0.25 * sp + ph) * 0.3;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

// ---------- caméra : plans + raccords ----------
// chaque plan donne {p, l (cible), f (focale verticale)} à son temps local
const shots = [
  { a: 0, b: 5.0, f: t => { // suit le disque vers la gauche, au ras du sol, puis le dépasse
      const px = plateX(t), drift = eio(seg(t, 3.7, 5.0)) * 4.2;
      return { p: V3(px + 1.9 - drift, 0.42 + drift * 0.15, 3.6), l: V3(px - 0.5 - drift * 1.05, 0.85, 0), f: 36 }; } },
  { a: 5.0, b: 10.0, f: t => { // travelling latéral le long du rack, FORCE se lève
      const k = (t - 5.0) / 5.0, x = lerp(-4.2, -15.4, k);
      return { p: V3(x + 0.0, 1.25 + k * 0.4, 4.6), l: V3(x - 1.2, 1.25, -2.5), f: 40 }; } },
  { a: 10.55, b: 15.0, f: t => { // orbite autour de la kettlebell
      const k = (t - 10.55) / 4.45, ang = lerp(0.62, -0.75, k), r = lerp(3.8, 3.15, eio(k));
      return { p: V3(KB_X + Math.sin(ang) * r, lerp(1.5, 1.15, k), Math.cos(ang) * r), l: V3(KB_X, 1.75, 0), f: 38 }; } },
  { a: 15.7, b: 20.4, f: t => { // grue : du sol vers le haut pendant que la barre monte
      const k = eio((t - 15.7) / 4.7), by = barY(t);
      return { p: V3(BAR_X + lerp(3.4, 3.6, k), lerp(0.3, 2.6, k), lerp(3.2, 6.6, k)), l: V3(BAR_X - 0.4, lerp(0.55, by - 0.5, k), 0), f: 44 }; } },
  { a: 21.35, b: 30.0, f: t => { // gros plan sur les lettres puis recul en arc
      const k = eio(seg(t, 21.35, 26.5)), k2 = seg(t, 26.5, 30);
      return { p: V3(LOGO_X + lerp(-1.5, 0.5, k) + k2 * 0.3, lerp(0.8, 1.6, k) + k2 * 0.1, lerp(2.0, 14.2, k) + k2 * 1.0), l: V3(LOGO_X + lerp(-0.9, 0, k), lerp(1.0, 0.35, k), -0.6), f: lerp(30, 36, k) }; } },
];
// raccords : [début, fin, ease, type]
const joins = [
  { a: 10.0, b: 10.55, e: eio5, kind: 'whipL' },   // coup de fouet vers la gauche
  { a: 15.0, b: 15.7, e: eio, kind: 'crane' },     // transport en grue vers la gauche
  { a: 20.4, b: 21.35, e: eio5, kind: 'whipR' },   // grand coup de fouet vers la droite (traverse tout le décor)
];
function camAt(t) {
  for (const s of shots) if (t >= s.a && t <= s.b) return s.f(t);
  for (let i = 0; i < joins.length; i++) {
    const j = joins[i]; if (t > j.a && t < j.b) {
      const A = shots[i + 1].f(j.a), Bq = shots[i + 2].f(j.b), u = j.e((t - j.a) / (j.b - j.a));
      const p = A.p.clone().lerp(Bq.p, u), l = A.l.clone().lerp(Bq.l, u);
      if (j.kind === 'crane') p.y += Math.sin(u * Math.PI) * 1.6;           // la caméra passe par-dessus
      if (j.kind !== 'crane') { p.z += Math.sin(u * Math.PI) * 1.2; l.z -= Math.sin(u * Math.PI) * 2; }
      return { p, l, f: lerp(A.f, Bq.f, u) };
    }
  }
  return shots[shots.length - 1].f(Math.min(t, DUR));
}
// vitesse horizontale à l'écran (px par image) -> flou directionnel
function screenSpeed(t) {
  const dt = 1 / FPS, A = camAt(Math.max(0, t - dt / 2)), Bq = camAt(Math.min(DUR, t + dt / 2));
  const dist = A.p.distanceTo(A.l), vis = 2 * dist * Math.tan(THREE.MathUtils.degToRad(A.f) / 2) * (W / H);
  const dx = Math.hypot(Bq.p.x - A.p.x, Bq.p.z - A.p.z) + Math.hypot(Bq.l.x - A.l.x, Bq.l.z - A.l.z) * 0.5;
  return { px: dx / vis * W, dir: Math.sign(Bq.p.x - A.p.x) };
}

// ---------- surcouche 2D ----------
const $ = id => document.getElementById(id);
const blurNode = $('mbg'), glEl = renderer.domElement;
function seek(t) {
  t = clamp(t, 0, DUR);
  animateObjects(t);
  const c = camAt(t);
  camera.position.copy(c.p); camera.fov = c.f; camera.updateProjectionMatrix(); camera.lookAt(c.l);
  // la lumière clé suit la caméra (ombres nettes là où l'on regarde)
  sun.position.set(c.l.x + 3.5, 9, c.l.z + 5); sun.target.position.set(c.l.x, 0, c.l.z); sun.target.updateMatrixWorld();
  rimA.position.set(c.l.x - 2.5, 1.6, -2.5);
  // bloom plus fort pendant les fouets (les néons filent en traînées)
  const sp = screenSpeed(t);
  bloom.strength = 0.32 + clamp(sp.px / 120) * 0.4;
  composer.render();
  // flou de bougé horizontal
  const b = Math.min(42, sp.px * 0.22);
  if (b > 0.8) { blurNode.setAttribute('stdDeviation', `${b.toFixed(1)} ${(b * 0.06).toFixed(1)}`); glEl.style.filter = 'url(#mb)'; } else glEl.style.filter = 'none';
  overlay(t, sp);
}
window.seek = seek;

const vis = (t, a, b, fi = 0.35, fo = 0.3) => clamp(Math.min((t - a) / fi, (b - t) / fo));
function txt(id, t, a, b, { dx = 0, dy = 0, from = 60, blur = 10 } = {}) {
  const el = $(id), v = vis(t, a, b), kin = eo(seg(t, a, a + 0.6)), kout = seg(t, b - 0.3, b);
  el.style.opacity = v; el.style.display = v > 0.001 ? '' : 'none';
  el.style.transform = `translate(${dx}px, ${dy + (1 - kin) * from - kout * 30}px)`;
  el.style.filter = `blur(${((1 - kin) * blur + kout * blur).toFixed(1)}px)`;
}
function overlay(t, sp) {
  const par = -sp.dir * Math.min(140, sp.px * 1.4); // le texte glisse avec le mouvement
  txt('t1', t, 0.9, 4.6, { dx: -seg(t, 0.9, 4.6) * 40 });
  txt('t2', t, 6.2, 9.85, { dx: -seg(t, 6.2, 9.85) * 70 + par });
  txt('t3', t, 11.1, 14.85, { dx: par });
  txt('t4', t, 17.5, 20.3, { dx: par });
  txt('t5', t, 24.2, 30.5, {});
  txt('t6', t, 25.6, 30.5, { from: 30 });
  // mots lettre par lettre pour "DISCIPLINE."
  [...$('t4b').children].forEach((s, i) => { const k = spring(t - (17.6 + i * 0.045), 16, 0.6); s.style.transform = `translateY(${(1 - k) * 120}px)`; s.style.opacity = clamp(k * 2); });
  // HUD
  const lab = t < 5 ? 'CAM 01 · SUIVI ←' : t < 10 ? 'CAM 02 · TRAVELLING ←' : t < 10.55 ? 'FOUET ←' : t < 15 ? 'CAM 03 · ORBITE' : t < 15.7 ? 'GRUE ←' : t < 20.4 ? 'CAM 04 · GRUE ↑' : t < 21.35 ? 'FOUET →' : 'CAM 05 · RECUL';
  $('lab').textContent = lab;
  const f = Math.floor(t * FPS), s = Math.floor(f / FPS);
  $('tc').textContent = `00:00:${String(s).padStart(2, '0')}:${String(f % FPS).padStart(2, '0')}`;
  $('hud').style.opacity = t > 29.2 ? 0.55 * (1 - seg(t, 29.2, 29.8)) : 0.55;
  $('fade').style.opacity = 1 - seg(t, 0, 0.5) + seg(t, 29.55, 30);
}

// ---------- son ----------
window.buildAudio = async ctx => {
  const S = Synth(ctx), Mu = S.music, B = 0.5, at = b => b * B;
  const roots = [40, 36, 43, 38], chords = [[52, 55, 59], [48, 52, 55], [55, 59, 62], [50, 54, 57]];
  S.pad(0, chords[0].map(NOTE), 5.2, 0.05, Mu, 700);
  for (let i = 0; i < 14; i++) S.thump(0.5 + i * 0.2 * (1 + i * 0.05), 0.08 * (1 - i / 16));          // le disque roule
  S.whoosh(0.2, 3.2, 0.12, S.sfx, 0.6);
  S.thump(PLATE_T, 0.45); S.chime(PLATE_T + 0.02, NOTE(76), 0.05, S.sfx, 1.4);
  S.riser(3.4, 5.0, 0.18);
  for (let bb = 0; bb < 60; bb++) {
    const tt = at(bb), ci = Math.floor(bb / 8) % 4, k = bb % 4;
    if (bb < 10) { if (bb >= 4) S.hat(at(bb + 0.5), 0.04); continue; }
    if (bb >= 57) continue;
    const calm = bb >= 30 && bb < 32;            // respiration avant la grue
    if (!calm) S.kick(tt, bb >= 42 ? 1 : 0.9);
    if (k === 1 || k === 3) S.clap(tt, 0.36);
    S.hat(at(bb + 0.5), 0.08); if (bb >= 22) { S.hat(at(bb + 0.25), 0.035); S.hat(at(bb + 0.75), 0.035); }
    S.bass(at(bb + 0.5), NOTE(roots[ci]), B * 0.45, 0.3);
    if (k === 0 && bb % 8 === 0) S.pad(tt, chords[ci].map(NOTE), at(8), 0.03, Mu, 1500);
    if (bb >= 20 && k % 2 === 0) S.pluck(at(bb + 0.75), NOTE(chords[ci][(bb + k) % 3] + 12), 0.05, Mu, k ? .3 : -.3);
  }
  S.impact(5.0, 0.7);
  forceLetters.forEach((_, i) => S.thump(5.55 + i * 0.16, 0.25));
  S.whoosh(9.85, 0.75, 0.32, S.sfx, -0.6); S.impact(10.55, 0.55);                 // fouet gauche
  S.chime(11.1, NOTE(83), 0.05, S.sfx, 1.6);
  S.whoosh(14.95, 0.85, 0.22, S.sfx, -0.4);                                       // grue
  S.riser(16.2, 17.6, 0.22); S.impact(17.6, 0.75);                                 // barre en l'air
  S.whoosh(16.3, 1.2, 0.1, S.sfx, 0.2);
  for (let i = 0; i < 11; i++) S.key(17.6 + i * 0.045, 0.05);
  S.riser(19.6, 20.45, 0.2); S.whoosh(20.3, 1.1, 0.38, S.sfx, 0.7); S.impact(21.35, 0.95);  // grand fouet droite
  L1.forEach((_, i) => S.thump(20.95 + i * 0.09 + 0.12, 0.3));
  L2.forEach((_, i) => S.click(22.4 + i * 0.1, 0.16));
  S.pad(21.35, [40, 47, 52, 59, 64].map(NOTE), 8.6, 0.065, Mu, 1300);
  S.chime(24.2, NOTE(76), 0.07, S.sfx, 2.5); S.chime(25.6, NOTE(83), 0.05, S.sfx, 2.5);
  S.impact(28.5, 0.35);
};
startPreview();
