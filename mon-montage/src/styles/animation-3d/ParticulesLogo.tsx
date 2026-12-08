import React, { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { dessinerLogo2D } from "./Logo3D";
import { anim, clamp, EffetProps, FLUIDE, useFormat } from "./outils";
import type { Theme } from "./theme";

// Effet 13 - Logo en particules :
// 1) des milliers de particules tournent en galaxie ;
// 2) elles sont aspirées en tourbillon et dessinent le logo (avec ses vraies couleurs) ;
// 3) le logo respire, puis explose (onde de choc) ;
// 4) les particules se reforment en tourbillon et écrivent le nom (option texte).
// Options : texte (theme.marque par défaut), nombre (9000 par défaut).

type Cible = { x: number; y: number; r: number; g: number; b: number }[];

const hexVersRgb = (hex: string) => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};

// Lit les pixels d'un canvas et garde un point sur « pas » là où c'est dessiné. Coordonnées centrées, largeur 1.
const echantillonner = (c: HTMLCanvasElement, pas: number): Cible => {
  const ctx = c.getContext("2d")!;
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const pts: Cible = [];
  for (let y = 0; y < c.height; y += pas) {
    for (let x = 0; x < c.width; x += pas) {
      const k = (y * c.width + x) * 4;
      if (d[k + 3] > 140) {
        pts.push({ x: x / c.width - 0.5, y: -(y - c.height / 2) / c.width, r: d[k] / 255, g: d[k + 1] / 255, b: d[k + 2] / 255 });
      }
    }
  }
  return pts;
};

const cibleLogo = (theme: Theme, image: HTMLImageElement | null): Cible => {
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 420;
  const ctx = c.getContext("2d")!;
  const logo = theme.logo;
  if (logo.type === "image") {
    if (image) {
      const s = Math.min(400 / image.width, 400 / image.height);
      ctx.drawImage(image, 210 - (image.width * s) / 2, 210 - (image.height * s) / 2, image.width * s, image.height * s);
    }
  } else {
    ctx.fillStyle = theme.couleur;
    ctx.beginPath();
    if (logo.corps === "rond") ctx.arc(210, 210, 190, 0, Math.PI * 2);
    else if (logo.corps === "carre") ctx.roundRect(30, 30, 360, 360, 70);
    else ctx.roundRect(10, 70, 400, 280, 70);
    ctx.fill();
    dessinerLogo2D(ctx, logo, 210, 210, 210, theme.police);
  }
  return echantillonner(c, 3);
};

const cibleTexte = (texte: string, theme: Theme, deuxLignes: boolean): Cible => {
  const lignes = deuxLignes && texte.includes(" ") ? [texte.slice(0, texte.lastIndexOf(" ")), texte.slice(texte.lastIndexOf(" ") + 1)] : [texte];
  const c = document.createElement("canvas");
  const taille = 220;
  const ctx0 = c.getContext("2d")!;
  ctx0.font = `900 ${taille}px ${theme.police}`;
  const large = Math.max(...lignes.map((l) => ctx0.measureText(l).width)) + 40;
  c.width = Math.ceil(large);
  c.height = Math.ceil(lignes.length * taille * 1.05 + 40);
  const ctx = c.getContext("2d")!;
  ctx.font = `900 ${taille}px ${theme.police}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "white";
  lignes.forEach((l, i) => ctx.fillText(l, c.width / 2, 20 + taille * 1.05 * (i + 0.5)));
  return echantillonner(c, 4);
};

const textureRond = () => {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.85)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

const useImageLogo = (theme: Theme) => {
  const src = theme.logo.type === "image" ? theme.logo.src : null;
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [handle] = useState(() => (src ? delayRender("logo particules") : null));
  useEffect(() => {
    if (!src || handle === null) return;
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => {
      setImg(i);
      continueRender(handle);
    };
    i.onerror = () => continueRender(handle);
    i.src = src.startsWith("http") ? src : staticFile(src);
  }, [src, handle]);
  return { pret: !src || img !== null, img };
};

const Nuage: React.FC<{ duree: number; theme: Theme; texte: string; nombre: number; image: HTMLImageElement | null; visW: number; visH: number; vertical: boolean }> = ({
  duree,
  theme,
  texte,
  nombre,
  image,
  visW,
  visH,
  vertical,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = duree;
  const sec = f / fps;

  const donnees = useMemo(() => {
    const logo = cibleLogo(theme, image);
    const mot = cibleTexte(texte, theme, vertical);
    const tailleLogo = Math.min(3.4, visW * 0.68, visH * 0.42);
    const tailleMot = Math.min(visW * 0.9, 7.5);
    const marque = hexVersRgb(theme.couleur);
    const accent = hexVersRgb(theme.couleur2);
    const N = nombre;
    const depart = new Float32Array(N * 3);
    const L = new Float32Array(N * 3);
    const E = new Float32Array(N * 3);
    const T = new Float32Array(N * 3);
    const cL = new Float32Array(N * 3);
    const cT = new Float32Array(N * 3);
    const retard = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      // Galaxie : spirale à 3 bras
      const bras = i % 3;
      const r = 0.6 + Math.pow(random(`r${i}`), 1.4) * 6.5;
      const a = (bras / 3) * Math.PI * 2 + r * 0.55 + (random(`a${i}`) - 0.5) * 0.6;
      depart.set([Math.cos(a) * r, Math.sin(a) * r * 0.55, (random(`z${i}`) - 0.5) * 3 - 2], i * 3);
      const pl = logo[Math.floor(random(`l${i}`) * logo.length)] ?? { x: 0, y: 0, r: 1, g: 1, b: 1 };
      L.set([pl.x * tailleLogo + (random(`jx${i}`) - 0.5) * 0.02, pl.y * tailleLogo + (random(`jy${i}`) - 0.5) * 0.02, (random(`jz${i}`) - 0.5) * 0.25], i * 3);
      cL.set([pl.r, pl.g, pl.b], i * 3);
      const pm = mot[Math.floor(random(`m${i}`) * mot.length)] ?? { x: 0, y: 0 };
      T.set([pm.x * tailleMot, pm.y * tailleMot, (random(`tz${i}`) - 0.5) * 0.15], i * 3);
      const teinte = random(`c${i}`);
      const c = teinte < 0.62 ? [1, 1, 1] : teinte < 0.88 ? marque : accent;
      cT.set(c, i * 3);
      // Explosion : vers l'extérieur et vers la caméra
      const dx = pl.x + (random(`ex${i}`) - 0.5) * 0.6;
      const dy = pl.y + (random(`ey${i}`) - 0.5) * 0.6;
      const n = Math.hypot(dx, dy) || 1;
      const force = 1 + random(`ef${i}`) * 2.6;
      E.set([L[i * 3] + (dx / n) * force, L[i * 3 + 1] + (dy / n) * force, L[i * 3 + 2] + (random(`ez${i}`) - 0.3) * 2.2], i * 3);
      retard[i] = random(`d${i}`);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    return { depart, L, E, T, cL, cT, retard, geo, N };
  }, [theme, image, texte, nombre, visW, visH, vertical]);
  const sprite = useMemo(() => textureRond(), []);

  const { depart, L, E, T, cL, cT, retard, geo, N } = donnees;
  const pos = geo.attributes.position.array as Float32Array;
  const col = geo.attributes.color.array as Float32Array;
  const explosion = D * 0.54;
  for (let i = 0; i < N; i++) {
    const j = i * 3;
    const d = retard[i];
    // Phase 1 : tourbillon vers le logo
    const e1 = anim(f, [D * (0.04 + d * 0.16), D * (0.3 + d * 0.1)], [0, 1], FLUIDE);
    // Phase 2 : explosion
    const e2 = anim(f, [explosion, explosion + D * 0.1], [0, 1], Easing.out(Easing.cubic));
    // Phase 3 : reformation en texte
    const e3 = anim(f, [D * (0.6 + d * 0.1), D * (0.82 + d * 0.06)], [0, 1], FLUIDE);
    let x: number, y: number, z: number;
    if (e2 <= 0) {
      const tour = (1 - e1) * 2.6 + sec * 0.15 * (1 - e1);
      const bx = depart[j] + (L[j] - depart[j]) * e1;
      const by = depart[j + 1] + (L[j + 1] - depart[j + 1]) * e1;
      x = bx * Math.cos(tour) - by * Math.sin(tour);
      y = bx * Math.sin(tour) + by * Math.cos(tour);
      z = depart[j + 2] + (L[j + 2] - depart[j + 2]) * e1;
      // Le logo « respire » une fois formé
      const souffle = 1 + Math.sin(sec * 5) * 0.035 * e1;
      x *= souffle;
      y *= souffle;
    } else {
      const ex = L[j] + (E[j] - L[j]) * e2;
      const ey = L[j + 1] + (E[j + 1] - L[j + 1]) * e2;
      const ez = L[j + 2] + (E[j + 2] - L[j + 2]) * e2;
      const tour = (1 - e3) * -2.2 * e3 * 4;
      const bx = ex + (T[j] - ex) * e3;
      const by = ey + (T[j + 1] - ey) * e3;
      x = bx * Math.cos(tour) - by * Math.sin(tour);
      y = bx * Math.sin(tour) + by * Math.cos(tour);
      z = ez + (T[j + 2] - ez) * e3;
      // Une fois le texte formé : une vague de lumière le traverse
      z += Math.sin(x * 1.8 - sec * 5) * 0.18 * e3;
      y += Math.sin(x * 2.4 - sec * 4) * 0.03 * e3;
    }
    // Petit scintillement permanent : jamais immobile
    x += Math.sin(sec * 3 + i) * 0.012;
    y += Math.cos(sec * 2.6 + i * 1.3) * 0.012;
    pos[j] = x;
    pos[j + 1] = y;
    pos[j + 2] = z;
    // Couleurs : blanc bleuté dans la galaxie -> couleurs du logo -> couleurs du texte
    const k = e2 > 0 ? e3 : 0;
    for (let c = 0; c < 3; c++) {
      const galaxie = c === 2 ? 1 : 0.85;
      const logoC = galaxie + (cL[j + c] - galaxie) * e1;
      col[j + c] = e2 > 0 ? logoC + (cT[j + c] - logoC) * k + (1 - k) * e2 * 0.3 : logoC;
    }
  }
  geo.attributes.position.needsUpdate = true;
  geo.attributes.color.needsUpdate = true;

  const rotY = Math.sin(sec * 0.9) * 0.25 * anim(f, [D * 0.3, D * 0.4], [0, 1]) * (1 - anim(f, [explosion - D * 0.04, explosion], [0, 1]));
  return (
    <group rotation={[0, rotY, 0]}>
      <points geometry={geo}>
        <pointsMaterial size={0.075} map={sprite} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation toneMapped={false} />
      </points>
    </group>
  );
};

export const ParticulesLogo: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { orientation } = useFormat();
  const { pret, img } = useImageLogo(theme);
  const texte = (options?.texte as string | undefined) ?? theme.marque;
  const nombre = (options?.nombre as number | undefined) ?? 9000;
  const FOV = 45;
  const Z = 8;
  const visH = 2 * Z * Math.tan(((FOV / 2) * Math.PI) / 180);
  const visW = visH * (width / height);
  const explosion = duree * 0.54;
  const k = (f - explosion) / (duree * 0.12);
  const u = Math.min(width, height) / 1080;
  const pousse = interpolate(f, [0, duree], [0, 1.6], clamp);
  return (
    <AbsoluteFill style={{ background: theme.fond }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${theme.couleur}30, rgba(0,0,0,0) 60%)` }} />
      {pret && (
        <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, Z - pousse], fov: FOV }}>
          <Nuage duree={duree} theme={theme} texte={texte} nombre={nombre} image={img} visW={visW} visH={visH} vertical={orientation === "vertical"} />
        </ThreeCanvas>
      )}
      {/* Onde de choc + éclair au moment de l'explosion */}
      {k >= 0 && k < 1 && (
        <>
          <AbsoluteFill style={{ background: "white", opacity: (1 - k) * 0.35 * (k < 0.15 ? k / 0.15 : 1) }} />
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                width: 200 * u,
                height: 200 * u,
                borderRadius: "50%",
                border: `${10 * u * (1 - k)}px solid ${theme.couleur}`,
                boxShadow: `0 0 ${60 * u}px ${theme.couleur}`,
                transform: `scale(${1 + Easing.out(Easing.cubic)(k) * 12})`,
                opacity: 1 - k,
              }}
            />
          </AbsoluteFill>
        </>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.7) 100%)" }} />
    </AbsoluteFill>
  );
};
