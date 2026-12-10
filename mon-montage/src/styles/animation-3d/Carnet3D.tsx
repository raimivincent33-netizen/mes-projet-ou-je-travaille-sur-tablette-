import React, { useEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { anim, clamp, EffetProps, encre, FLUIDE } from "./outils";
import type { Theme } from "./theme";

// Effet 14 - Carnet 3D (le produit en vedette) :
// 1) un carnet à spirale tombe du haut et rebondit, couverture visible ;
// 2) la couverture s'ouvre autour de la spirale, la caméra recule pour montrer la double page ;
// 3) les pages tournent une à une (vraies pages du livre, en image) ;
// 4) option tampon : un grand tampon (ex. « OUTILS 100 % GRATUITS ») s'écrase avec un rebond.
// Thème : livre = { couverture, pages: [gauche, droite, gauche, droite, ...] } (images dans public/).
// Options : tampon (texte), couleurSpirale.

// Repères (fraction de la scène) : utiles pour caler les bruitages.
export const REPERES_CARNET = {
  ouverture: [0.22, 0.36] as const,
  tours: (n: number) => new Array(n).fill(0).map((_, k) => [0.42 + (k * 0.4) / Math.max(1, n), 0.42 + ((k + 0.8) * 0.4) / Math.max(1, n)] as const),
  tampon: 0.86,
};
// Image (depuis le début de la scène) où le carnet touche le sol la première fois.
export const imageImpactCarnet = (fps: number) => {
  for (let k = 0; k < fps * 3; k++) if (spring({ frame: k, fps, config: { damping: 10, mass: 1 } }) >= 1) return k;
  return Math.round(fps * 0.4);
};

const useTextures = (srcs: string[]) => {
  const [tex, setTex] = useState<THREE.Texture[] | null>(null);
  const [handle] = useState(() => delayRender("textures carnet"));
  const cle = srcs.join("|");
  useEffect(() => {
    const loader = new THREE.TextureLoader();
    Promise.all(
      srcs.map(
        (s) =>
          new Promise<THREE.Texture>((ok) =>
            loader.load(
              s.startsWith("http") ? s : staticFile(s),
              (t) => {
                t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = 8;
                ok(t);
              },
              undefined,
              () => ok(new THREE.Texture()),
            ),
          ),
      ),
    ).then((t) => {
      setTex(t);
      continueRender(handle);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, handle]);
  return tex;
};

const PW = 2; // largeur d'une page
const PH = 2.32; // hauteur d'une page

// Une feuille : recto (à droite, face caméra) et verso (vu une fois tournée à gauche).
const Feuille: React.FC<{ recto: THREE.Texture; verso: THREE.Texture; angle: number; z: number }> = ({ recto, verso, angle, z }) => {
  const geoRecto = useMemo(() => new THREE.PlaneGeometry(PW, PH, 1, 1).translate(PW / 2, 0, 0), []);
  const geoVerso = useMemo(() => new THREE.PlaneGeometry(PW, PH, 1, 1).translate(-PW / 2, 0, 0), []);
  return (
    <group position={[0, 0, z]} rotation={[0, -angle, 0]}>
      <mesh geometry={geoRecto}>
        <meshStandardMaterial map={recto} roughness={0.85} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={geoVerso} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial map={verso} roughness={0.85} side={THREE.FrontSide} />
      </mesh>
    </group>
  );
};

export { useTextures as useTexturesCarnet, PW as LARGEUR_PAGE, PH as HAUTEUR_PAGE };

// Le carnet seul (objet 3D réutilisable, spirale en x = 0, pages vers +x quand il est fermé).
// tex = [couverture, page gauche, page droite, ...] ; ouvre et tours de 0 à 1.
export const CarnetObjet: React.FC<{ tex: THREE.Texture[]; ouvre: number; tours: number[]; couleur: string; spirale?: string; matiere?: "papier" | "brillant" }> = ({
  tex,
  ouvre,
  tours,
  couleur,
  spirale = "#e7a593",
}) => {
  const [couv, ...pages] = tex;
  const nDoubles = Math.floor(pages.length / 2);
  const feuilles: { recto: THREE.Texture; verso: THREE.Texture; p: number }[] = [{ recto: couv, verso: pages[0], p: ouvre }];
  for (let k = 1; k < nDoubles; k++) feuilles.push({ recto: pages[2 * k - 1], verso: pages[2 * k], p: tours[k - 1] ?? 0 });
  const fond = pages[2 * nDoubles - 1] ?? couv;
  const n = feuilles.length;
  return (
    <>
        {/* Dos du carnet (carton) */}
        <mesh position={[PW / 2, 0, -0.05]}>
          <boxGeometry args={[PW + 0.06, PH + 0.06, 0.06]} />
          <meshPhysicalMaterial color={couleur} roughness={0.45} clearcoat={0.6} />
        </mesh>
        {ouvre > 0.5 && (
          <mesh position={[-PW / 2, 0, -0.05]}>
            <boxGeometry args={[PW + 0.06, PH + 0.06, 0.06]} />
            <meshPhysicalMaterial color={couleur} roughness={0.45} clearcoat={0.6} />
          </mesh>
        )}
        {/* Page de droite tout en dessous */}
        <mesh position={[PW / 2, 0, -0.015]}>
          <planeGeometry args={[PW, PH]} />
          <meshStandardMaterial map={fond} roughness={0.85} />
        </mesh>
        {feuilles.map((fe, k) => {
          const z = fe.p < 0.5 ? 0.004 * (n - k) : 0.004 * (k + 1);
          return <Feuille key={k} recto={fe.recto} verso={fe.verso} angle={fe.p * Math.PI} z={z} />;
        })}
        {/* Spirale */}
        {new Array(9).fill(0).map((_, k) => (
          <mesh key={k} position={[0, -PH / 2 + 0.2 + (k * (PH - 0.4)) / 8, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.1, 0.022, 12, 32]} />
            <meshStandardMaterial color={spirale} metalness={0.5} roughness={0.3} />
          </mesh>
        ))}
    </>
  );
};

const Scene: React.FC<{ duree: number; theme: Theme; tex: THREE.Texture[]; spirale: string }> = ({ duree, theme, tex, spirale }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const D = duree;
  const sec = f / fps;
  const nDoubles = Math.floor((tex.length - 1) / 2);
  const tours = REPERES_CARNET.tours(Math.max(0, nDoubles - 1));

  // Chute avec rebond
  const chute = spring({ frame: f, fps, config: { damping: 10, mass: 1 } });
  const y = (1 - chute) * 7;
  const ecrase = Math.max(0, chute - 1) * 0.5;
  // Ouverture de la couverture
  const ouvre = anim(f, [D * REPERES_CARNET.ouverture[0], D * REPERES_CARNET.ouverture[1]], [0, 1], Easing.bezier(0.5, 0, 0.2, 1));
  const anglesTours = tours.map(([a, b]) => anim(f, [D * a, D * b], [0, 1], FLUIDE));

  // Caméra : cadre le carnet fermé, puis la double page
  const aspect = width / height;
  const t = Math.tan((35 / 2) * (Math.PI / 180));
  const dist = (w: number, h: number) => Math.max(w / (2 * t * aspect), h / (2 * t));
  const dFerme = dist(PW * 1.35, PH * 1.35);
  const dOuvert = dist(PW * 2 * 1.16, PH * 1.3);
  const pousse = interpolate(f, [D * 0.4, D], [1, 0.95], clamp);
  const camZ = interpolate(ouvre, [0, 1], [dFerme, dOuvert]) * pousse;

  // Feuilles : la couverture, puis une feuille par double page suivante

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[1.5, 3, 6]} intensity={0.7} />
      {/* Caméra placée à la main pour pouvoir l'animer */}
      <CameraZ z={camZ} />
      <group
        position={[interpolate(ouvre, [0, 1], [-PW / 2, 0]), y, 0]}
        rotation={[-0.32 + Math.sin(sec * 1.1) * 0.05, Math.sin(sec * 0.8) * 0.11 + (1 - ouvre) * 0.25, Math.sin(sec * 0.6) * 0.02]}
        scale={[1 + ecrase * 0.4, 1 - ecrase, 1]}
      >
        <CarnetObjet tex={tex} ouvre={ouvre} tours={anglesTours} couleur={theme.couleur} spirale={spirale} />
      </group>
    </>
  );
};

// Petite aide : place la caméra à z donné à chaque image.
const CameraZ: React.FC<{ z: number }> = ({ z }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  return null;
};

export const Carnet3D: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  const livre = theme.livre ?? { couverture: "", pages: [] };
  const tex = useTextures([livre.couverture, ...livre.pages]);
  const tampon = options?.tampon as string | undefined;
  const spirale = (options?.couleurSpirale as string | undefined) ?? "#e7a593";
  const tT = duree * REPERES_CARNET.tampon;
  const tp = spring({ frame: f - tT, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${theme.couleur}, ${theme.fond} 85%)` }}>
      {/* Grille de points, comme sur la couverture */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.12) 1.5px, transparent 1.5px)", backgroundSize: `${34 * u}px ${34 * u}px`, opacity: 0.6 }} />
      {tex && (
        <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 8], fov: 35 }}>
          <Scene duree={duree} theme={theme} tex={tex} spirale={spirale} />
        </ThreeCanvas>
      )}
      {tampon && f >= tT - 1 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: height * 0.12 }}>
          <div
            style={{
              fontFamily: theme.police,
              fontWeight: 900,
              fontSize: 104 * u,
              lineHeight: 1.05,
              textAlign: "center",
              color: encre(theme.couleur2),
              background: theme.couleur2,
              padding: `${18 * u}px ${34 * u}px`,
              borderRadius: 26 * u,
              border: `${6 * u}px solid ${theme.couleur}`,
              boxShadow: `0 ${20 * u}px ${50 * u}px rgba(0,0,0,0.45)`,
              transform: `scale(${interpolate(tp, [0, 1], [3, 1])}) rotate(${interpolate(tp, [0, 1], [-14, -4])}deg)`,
              opacity: interpolate(tp, [0, 0.15], [0, 1], clamp),
              whiteSpace: "pre-line",
            }}
          >
            {tampon}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
