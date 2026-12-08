import React, { useMemo } from "react";
import { Line } from "@react-three/drei";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, interpolate, random, spring, useVideoConfig } from "remotion";
import * as THREE from "three";
import { anim, clamp } from "./outils";
import type { Theme, Ville } from "./theme";

// Effet 12 - Transition « Globe 3D » (rebond) :
// 1) un globe à points tombe au centre et rebondit, la scène derrière s'assombrit ;
// 2) il tourne, des villes s'allument une à une (pop) et des arcs les relient ;
// 3) il grossit d'un coup et un trou rond s'ouvre à sa place (avec rebond) sur la scène suivante.

export const VILLES_PAR_DEFAUT: Ville[] = [
  { nom: "Paris", lat: 48.85, lon: 2.35 },
  { nom: "New York", lat: 40.7, lon: -74 },
  { nom: "Dakar", lat: 14.7, lon: -17.4 },
  { nom: "Tokyo", lat: 35.7, lon: 139.7 },
  { nom: "São Paulo", lat: -23.5, lon: -46.6 },
];

// Même formule que les sommets de THREE.SphereGeometry (u = longitude, v = latitude).
const versPoint = (lat: number, lon: number, r = 1) => {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const theta = ((90 - lat) / 180) * Math.PI;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(theta), r * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta));
};

// Continents simplifiés (ellipses en longitude / latitude) pour dessiner une planète à points.
const TERRES = [
  [-100, 45, 38, 20], [-75, 60, 25, 12], [-60, -15, 18, 28], [15, 50, 25, 12], [20, 5, 22, 30],
  [90, 45, 55, 20], [105, 15, 20, 12], [135, -25, 18, 11], [45, 25, 15, 10], [-40, 72, 12, 7],
];

const textureGlobe = (theme: Theme) => {
  const W = 2048;
  const H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0c0e14";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo((i * W) / 12, 0);
    ctx.lineTo((i * W) / 12, H);
    ctx.stroke();
  }
  for (let j = 1; j < 6; j++) {
    ctx.beginPath();
    ctx.moveTo(0, (j * H) / 6);
    ctx.lineTo(W, (j * H) / 6);
    ctx.stroke();
  }
  ctx.fillStyle = theme.couleur;
  const pas = 14;
  for (let y = pas / 2; y < H; y += pas) {
    const lat = 90 - (y / H) * 180;
    const serre = Math.max(0.2, Math.cos((lat * Math.PI) / 180)); // moins de points vers les pôles
    for (let x = pas / 2; x < W; x += pas / serre) {
      const lon = (x / W) * 360 - 180;
      const terre = TERRES.some(([cx, cy, rx, ry]) => ((lon - cx) / rx) ** 2 + ((lat - cy) / ry) ** 2 < 1 - random(`t${x}-${y}`) * 0.25);
      if (terre) {
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const arc = (a: THREE.Vector3, b: THREE.Vector3, n = 48) =>
  new Array(n + 1).fill(0).map((_, i) => {
    const t = i / n;
    const p = a.clone().lerp(b, t).normalize();
    return p.multiplyScalar(1 + 0.32 * Math.sin(Math.PI * t) * a.distanceTo(b) * 0.6);
  });

const Globe: React.FC<{ theme: Theme; k: number; L: number; rayon: number }> = ({ theme, k, L, rayon }) => {
  const { fps, width, height } = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  const tex = useMemo(() => textureGlobe(theme), [theme]);
  const villes = theme.villes && theme.villes.length > 1 ? theme.villes : VILLES_PAR_DEFAUT;
  const points = useMemo(() => villes.map((v) => versPoint(v.lat, v.lon, 1.0)), [villes]);
  const arcs = useMemo(() => points.slice(1).map((p) => arc(points[0], p)), [points]);
  const q = k / L;

  // 1) Chute avec rebond
  const chute = spring({ frame: k, fps, config: { damping: 9, stiffness: 120, mass: 0.9 } });
  const y = (1 - chute) * 3.2;
  const ecrase = Math.max(0, chute - 1) * 0.6; // petit écrasement au rebond
  // 3) Ouverture : le globe grossit et s'efface
  const ouvre = spring({ frame: k - L * 0.62, fps, config: { damping: 11 }, durationInFrames: Math.round(L * 0.38) });
  const echelle = rayon * (1 + ouvre * 3.5);
  const opacite = interpolate(ouvre, [0.4, 0.95], [1, 0], clamp);

  // 2) Rotation : le premier point (ville centrale) passe face à la caméra au milieu
  const hub = points[0];
  const face = Math.atan2(-hub.x, hub.z);
  const rotY = face + (0.5 - q) * 2.2;
  const rotX = (villes[0].lat * Math.PI) / 180 * 0.55;

  return (
    <>
      <ambientLight intensity={1} />
      <group position={[0, y, 0]} scale={[echelle * (1 + ecrase), echelle * (1 - ecrase), echelle]} rotation={[rotX, 0, 0]}>
        <group rotation={[0, rotY, 0]}>
          <mesh>
            <sphereGeometry args={[1, 96, 64]} />
            <meshBasicMaterial map={tex} toneMapped={false} transparent opacity={opacite} />
          </mesh>
          {points.map((p, i) => {
            const pop = spring({ frame: k - L * (0.28 + i * 0.07), fps, config: { damping: 8, stiffness: 180 } });
            const onde = ((k - L * (0.28 + i * 0.07)) / (fps * 0.5)) % 1;
            return (
              <group key={i} position={p.toArray()}>
                <mesh scale={pop * (i === 0 ? 1.4 : 1)}>
                  <sphereGeometry args={[0.035, 24, 16]} />
                  <meshBasicMaterial color={theme.couleur2} toneMapped={false} transparent opacity={opacite} />
                </mesh>
                {pop > 0.05 && (
                  <mesh scale={0.03 + Math.max(0, onde) * 0.12}>
                    <sphereGeometry args={[1, 24, 16]} />
                    <meshBasicMaterial color={theme.couleur2} toneMapped={false} transparent opacity={(1 - Math.max(0, onde)) * 0.5 * opacite} />
                  </mesh>
                )}
              </group>
            );
          })}
          {arcs.map((pts, i) => {
            const n = Math.floor(anim(q, [0.34 + i * 0.05, 0.56 + i * 0.05], [0, pts.length]));
            if (n < 2) return null;
            return <Line key={i} points={pts.slice(0, n)} color={theme.couleur2} lineWidth={4 * u} transparent opacity={opacite} />;
          })}
        </group>
        {/* Halo d'atmosphère */}
        <mesh scale={1.07}>
          <sphereGeometry args={[1, 64, 32]} />
          <meshBasicMaterial color={theme.couleur} transparent opacity={0.14 * opacite} side={THREE.BackSide} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
};

// La scène qui part, habillée par le globe. k = image depuis le début de la transition, L = sa durée.
export const SortieGlobe: React.FC<{ theme: Theme; k: number; L: number; children: React.ReactNode }> = ({ theme, k, L, children }) => {
  const { width: W, height: H, fps } = useVideoConfig();
  const q = k / L;
  // Taille du globe en unités 3D : environ 55 % du petit côté de l'image
  const FOV = 40;
  const DIST = 4;
  const demiH = Math.tan(((FOV / 2) * Math.PI) / 180) * DIST;
  const demiW = demiH * (W / H);
  const rayon = Math.min(demiH, demiW) * 0.55;
  const ouvre = spring({ frame: k - L * 0.62, fps, config: { damping: 11 }, durationInFrames: Math.round(L * 0.38) });
  const trou = q >= 0.99 ? 99999 : Math.max(0, ouvre) * (Math.hypot(W, H) / 2 + 40);
  const masque = `radial-gradient(circle at 50% 50%, transparent ${trou}px, black ${trou + 2}px)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ WebkitMaskImage: masque, maskImage: masque }}>
        {children}
        <AbsoluteFill style={{ background: "black", opacity: anim(q, [0, 0.3], [0, 0.55]) }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <ThreeCanvas width={W} height={H} camera={{ position: [0, 0, DIST], fov: FOV }} gl={{ alpha: true }}>
          <Globe theme={theme} k={k} L={L} rayon={rayon} />
        </ThreeCanvas>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
