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

const W = 1080, H = 1920, DUR = 27.5, FPS = 30;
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
  add(new THREE.BoxGeometry(0.55, 12, 0.55), M.dark, x, 6, -6.5);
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
const FORCE = new THREE.Group(); FORCE.position.set(RACK_X - 0.3, 0, -5.4); scene.add(FORCE);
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
const LOGO_X = -54;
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
const PLATE_T = 4.4;
const barY = t => { const up = eio(seg(t, 19.4, 20.7)), settle = spring(t - 20.7, 18, 0.35); return 0.9 + up * 1.35 + (t > 20.7 ? (1 - settle) * -0.08 : 0); };
const plateX = t => 9.5 * (1 - eo4(clamp((t - 0.3) / (PLATE_T - 0.3)))) + (t > PLATE_T ? 0 : 0);
function animateObjects(t) {
  // disque : roule vers la gauche, freine, oscille et se pose
  const x = plateX(t), rock = t > PLATE_T ? Math.sin((t - PLATE_T) * 9) * Math.exp(-(t - PLATE_T) * 3.2) * 0.09 : 0;
  plate.position.set(x, 0.9, 0.2); plate.rotation.set(0, 0, (9.5 - x) / 0.9 * 1 + rock);
  plate.rotation.x = rock * 0.6;
  // haltères : petite vague quand la caméra passe
  bells.forEach((b, i) => { const k = spring(t - (5.6 + (9 - i % 5) * 0.12 + (i > 4 ? 0.08 : 0)), 16, 0.4); b.position.x = -2.9 + (i % 5) * 1.45; b.rotation.x = (1 - k) * 0.0; b.rotation.z = Math.sin(k * Math.PI) * 0.0; b.scale.setScalar(t < 5 ? 1 : 1); });
  // FORCE : chaque lettre se lève depuis le sol (rotation sur l'arête, ressort)
  forceLetters.forEach((g, i) => { const k = spring(t - (7.2 + i * 0.16), 11, 0.5); g.rotation.x = -(1 - k) * Math.PI / 2; g.position.y = 0; });
  // kettlebell : lévite et tourne
  const kk = seg(t, 13.6, 14.6);
  kb.position.y = 0.5 + eo(kk) * 0.35 + Math.sin(t * 2.2) * 0.04 * kk;
  kb.rotation.y = -0.6 + t * 0.55;
  
  ringGlow.scale.setScalar(1 + 0.04 * Math.sin(t * 3));
  // barre : décolle et monte au-dessus de la tête
  bar.position.y = barY(t);
  bar.rotation.x = Math.sin(seg(t, 19.4, 20.7) * Math.PI) * 0.08;
  // magnésie
  const ct = t - 19.4;
  for (let i = 0; i < CH; i++) {
    const [dx, sp, dz, side, life] = chalkSeed[i], u = ct * (0.6 + sp);
    const sx = (side > 0.5 ? 1 : -1) * (1.2 + Math.abs(dx) * 0.6);
    chalkPos[i * 3] = BAR_X + sx + dx * u * 0.9; chalkPos[i * 3 + 1] = 0.15 + u * (0.9 + life) - u * u * 0.25; chalkPos[i * 3 + 2] = dz * u * 0.9;
  }
  chalkGeo.attributes.position.needsUpdate = true;
  chalk.material.opacity = ct > 0 ? 0.65 * Math.exp(-ct * 0.9) * clamp(ct * 8) : 0;
  // logo : lettres qui tombent avec rebond, puis CLUB qui bascule
  L1.forEach((g, i) => { const k = spring(t - (24.4 + i * 0.09), 13, 0.42); g.position.y = 0.86 + (1 - k) * 5; g.rotation.z = (1 - k) * 0.25 * (i % 2 ? 1 : -1); });
  L2.forEach((g, i) => { const k = spring(t - (25.4 + i * 0.1), 12, 0.45); g.rotation.x = -(1 - k) * Math.PI / 2; });
  logoLine.scale.x = Math.max(0.001, eo(seg(t, 25.2, 26.2)));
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
  { a: 0, b: 5.0, f: t => { // aérienne : vue de haut qui tourne et descend pendant que le disque arrive
      const k = eio(t / 5.0), ang = lerp(-0.7, 0.45, k), r = lerp(0.9, 6.0, k);
      return { p: V3(Math.sin(ang) * r, lerp(14, 2.7, k), Math.cos(ang) * r), l: V3(lerp(plateX(t) * 0.6, 0, k), lerp(0, 0.75, k), 0), f: 38 }; } },
  { a: 6.4, b: 11.6, f: t => { // travelling lent le long du rack, un peu en plongée : on lit chaque haltère
      const k = (t - 6.4) / 5.2, x = lerp(-9.6, -12.6, k);
      return { p: V3(x + 0.5, 1.75, 2.6), l: V3(x - 0.2, 0.7, -1.6), f: 40 }; } },
  { a: 13.0, b: 17.4, f: t => { // kettlebell : spirale qui descend depuis la verticale
      const k = eio((t - 13.0) / 4.4), ang = lerp(1.2, -0.7, k), r = lerp(1.0, 3.4, k);
      return { p: V3(KB_X + Math.sin(ang) * r, lerp(8.5, 1.5, k), Math.cos(ang) * r), l: V3(KB_X, lerp(0.8, 1.6, k), 0), f: 38 }; } },
  { a: 18.6, b: 22.4, f: t => { // barre : contre-plongée au ras du sol puis grue jusqu'à la vue de dessus
      const k = eio((t - 18.6) / 3.8);
      return { p: V3(BAR_X + lerp(3.0, 0.4, k), lerp(0.35, 9.5, k), lerp(3.6, 1.0, k)), l: V3(BAR_X - lerp(0.3, 0, k), lerp(0.7, barY(t) * 0.6, k), 0), f: lerp(42, 38, k) }; } },
  { a: 23.6, b: 27.5, f: t => { // logo : vue de dessus qui descend jusqu'en face
      const k = eio(seg(t, 23.6, 26.8));
      return { p: V3(LOGO_X + lerp(0.3, 0, k), lerp(9.5, 1.9, k), lerp(1.0, 12.5, k)), l: V3(LOGO_X, lerp(0.3, 0.7, k), -0.6), f: 36 }; } },
];
// raccords : la caméra monte, glisse au-dessus de la salle et redescend (vol aérien accompagné)
const joins = [
  { a: 5.0, b: 6.4, e: eio, lift: 2.0 },
  { a: 11.6, b: 13.0, e: eio, lift: 2.2 },
  { a: 17.4, b: 18.6, e: eio, lift: 2.0 },
  { a: 22.4, b: 23.6, e: eio, lift: 1.5 },
];
function camAt(t) {
  for (const s of shots) if (t >= s.a && t <= s.b) return s.f(t);
  for (let i = 0; i < joins.length; i++) {
    const j = joins[i]; if (t > j.a && t < j.b) {
      const A = shots[i].f(j.a), Bq = shots[i + 1].f(j.b), u = j.e((t - j.a) / (j.b - j.a));
      const p = A.p.clone().lerp(Bq.p, u), l = A.l.clone().lerp(Bq.l, u);
      p.y += Math.sin(u * Math.PI) * j.lift; l.y -= Math.sin(u * Math.PI) * j.lift * 0.3;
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
  const b = Math.min(14, sp.px * 0.12);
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
  txt('t1', t, 0.7, 4.6, { dx: -seg(t, 0.7, 4.6) * 40 });
  txt('t2', t, 7.0, 11.2, { dx: -seg(t, 7.0, 11.2) * 50 });
  txt('t3', t, 13.8, 17.0, {});
  txt('t4', t, 19.5, 22.2, {});
  txt('t5', t, 25.4, 28, {});
  txt('t6', t, 26.0, 28, { from: 30 });
  [...$('t4b').children].forEach((s, i) => { const k = spring(t - (19.6 + i * 0.045), 16, 0.6); s.style.transform = `translateY(${(1 - k) * 120}px)`; s.style.opacity = clamp(k * 2); });
  const lab = t < 5 ? 'CAM 01 · AÉRIENNE ↓' : t < 6.4 ? 'VOL ←' : t < 11.6 ? 'CAM 02 · TRAVELLING ←' : t < 13 ? 'VOL ←' : t < 17.4 ? 'CAM 03 · SPIRALE' : t < 18.6 ? 'VOL ←' : t < 22.4 ? 'CAM 04 · GRUE ↑' : t < 23.6 ? 'VOL ←' : 'CAM 05 · DESCENTE';
  $('lab').textContent = lab;
  const f = Math.floor((t + 3.5) * FPS), s = Math.floor(f / FPS);
  $('tc').textContent = `00:00:${String(s).padStart(2, '0')}:${String(f % FPS).padStart(2, '0')}`;
  $('fade').style.opacity = 1 - seg(t, 0, 0.5) + seg(t, 27.2, 27.5);
}

