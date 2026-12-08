import React, { useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { dessinerLogo2D } from "./Logo3D";
import { MotsQuiTraversent } from "./MotsQuiTraversent";
import { anim, clamp, EffetProps } from "./outils";
import type { Theme } from "./theme";

// Effet 3 - Vol dans un tunnel 3D en spirale de miniatures (textures dessinées sur canvas),
// avec brouillard de profondeur ; le vol accélère.
// Effet 4 - des mots foncent vers la caméra (MotsQuiTraversent).
// Effet 5 - au bout du tunnel : un téléphone 3D, la caméra freine puis plonge dans l'écran,
// jusque dans le symbole blanc du logo (la scène suivante commence en blanc).
// Options : telephone (true), mots (theme.mots par défaut, [] pour aucun).

export const textureMiniature = (theme: Theme, i: number) => {
  const clip = theme.clips[i % theme.clips.length];
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 288);
  g.addColorStop(0, clip.a);
  g.addColorStop(1, clip.b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(60, 260, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.arc(470, 20, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = `900 ${clip.t.length > 8 ? 52 : 64}px ${theme.police}`;
  ctx.fillText(clip.t, 28, 86);
  ctx.fillStyle = "rgba(0,0,0,0.8)";
  ctx.fillRect(400, 236, 92, 34);
  ctx.fillStyle = "white";
  ctx.font = `700 24px ${theme.police}`;
  ctx.fillText(`${3 + (i % 9)}:${String((i * 17) % 60).padStart(2, "0")}`, 410, 262);
  ctx.fillStyle = theme.couleur;
  ctx.fillRect(0, 280, 140 + ((i * 53) % 300), 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

export const textureEcranTelephone = (theme: Theme) => {
  const c = document.createElement("canvas");
  c.width = 620;
  c.height = 1340;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = theme.couleur;
  ctx.fillRect(0, 0, 620, 1340);
  if (theme.logo.type === "image") {
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(310, 670, 80, 0, Math.PI * 2);
    ctx.fill();
  } else {
    dessinerLogo2D(ctx, theme.logo, 310, 670, 135, theme.police);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// Le téléphone 3D seul (réutilisable dans d'autres scènes).
export const Telephone3D: React.FC<{ ecran: THREE.Texture }> = ({ ecran }) => (
  <group>
    <RoundedBox args={[3.4, 7, 0.34]} radius={0.32} smoothness={8}>
      <meshPhysicalMaterial color="#16191d" metalness={0.6} roughness={0.25} clearcoat={1} />
    </RoundedBox>
    <mesh position={[0, 0, 0.18]}>
      <planeGeometry args={[3.1, 6.7]} />
      <meshBasicMaterial map={ecran} toneMapped={false} />
    </mesh>
  </group>
);

const ANNEAUX = 30;
const PAR = 9;
const RAYON = 3.4;
const ECART = 2.6;
const TEL_Z = -(ANNEAUX * ECART + 4);

const Scene3D: React.FC<{ duree: number; theme: Theme; telephone: boolean }> = ({ duree, theme, telephone }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const miniatures = useMemo(() => theme.clips.map((_, i) => textureMiniature(theme, i)), [theme]);
  const ecran = useMemo(() => textureEcranTelephone(theme), [theme]);
  const D = duree;
  const r = (n: number) => (n * D) / 415; // repères d'origine écrits pour 415 images
  const trajet = telephone
    ? interpolate(f, [0, D - r(70), D - r(12)], [0, -TEL_Z - 9, -TEL_Z + 4.62], { ...clamp, easing: Easing.bezier(0.45, 0, 0.55, 1) })
    : interpolate(f, [0, D], [0, -TEL_Z * 0.75], { ...clamp, easing: Easing.in(Easing.quad) });
  const rotation = (f / fps) * 0.24;
  return (
    <>
      <color attach="background" args={[theme.fond]} />
      <fog attach="fog" args={[theme.fond, 6, 34]} />
      <ambientLight intensity={1.2} />
      <pointLight position={[0, 0, 2]} intensity={30} color={theme.couleur} />
      <group position={[0, 0, trajet]}>
        {new Array(ANNEAUX).fill(0).map((_, k) =>
          new Array(PAR).fill(0).map((__, j) => {
            const a = (j / PAR) * Math.PI * 2 + k * 0.33 + rotation;
            const idx = (k * PAR + j) % miniatures.length;
            const rr = RAYON + random(`r${k}-${j}`) * 0.6;
            return (
              <mesh
                key={`${k}-${j}`}
                position={[Math.cos(a) * rr, Math.sin(a) * rr, -k * ECART - random(`z${k}-${j}`) * 1.2]}
                rotation={[Math.sin(a) * 0.55, -Math.cos(a) * 0.55, 0]}
              >
                <planeGeometry args={[1.9, 1.07]} />
                <meshBasicMaterial map={miniatures[idx]} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            );
          }),
        )}
        {telephone && (
          <group position={[0, 0, TEL_Z]}>
            <Telephone3D ecran={ecran} />
          </group>
        )}
      </group>
    </>
  );
};

export const Tunnel3D: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const telephone = options?.telephone !== false;
  const mots = (options?.mots as string[] | undefined) ?? theme.mots;
  const r = (n: number) => (n * duree) / 415;
  return (
    <AbsoluteFill style={{ background: theme.fond }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 5], fov: 60, near: 0.1, far: 120 }}>
        <Scene3D duree={duree} theme={theme} telephone={telephone} />
      </ThreeCanvas>
      {/* Vignette pour la profondeur */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.75) 100%)" }} />
      <MotsQuiTraversent mots={mots} debut={r(50)} fin={r(320)} couleur={theme.couleur} police={theme.police} />
      {/* On arrive en sortant d'un flash blanc */}
      <AbsoluteFill style={{ background: "white", opacity: anim(f, [0, r(14)], [1, 0]) }} />
      {!telephone && <AbsoluteFill style={{ background: "white", opacity: anim(f, [duree - r(20), duree], [0, 1]) }} />}
    </AbsoluteFill>
  );
};
