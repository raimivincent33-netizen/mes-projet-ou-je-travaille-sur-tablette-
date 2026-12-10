import React from "react";
import { RoundedBox } from "@react-three/drei";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, CalculateMetadataFunction, Easing, interpolate, random, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { CarnetObjet, HAUTEUR_PAGE, LARGEUR_PAGE, useTexturesCarnet } from "./styles/animation-3d/Carnet3D";
import { TexteClavier } from "./styles/animation-3d/FinLogoClavier";
import { FuiteLumiere, Grain, Vignettage } from "./styles/animation-3d/PostFilm";
import { Camera, Lumieres, Poussiere, Studio, Titre3D, usePolice3D } from "./styles/animation-3d/Studio3D";
import { VOIX } from "./pubia/minutage";

// Pub TikTok « Pub IA à 0 € » - version 2, tournée dans un studio 3D (façon Blender) :
// 5 plans, chacun avec un effet qui illustre sa phrase. Le rythme suit la voix Adam.

const FPS = 60;
const v = VOIX.morceaux;
const P = { orange: "#ff6b2c", rose: "#ff2e88", violet: "#7b5cff", cyan: "#00c8ff", jaune: "#ffd23f", rouge: "#ff3b5c" };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FLUIDE = Easing.bezier(0.65, 0, 0.35, 1);

export const TEXTES = [
  "Tu veux faire des pubs pro avec l'IA, sans payer un seul abonnement ?",
  "Le problème : trop d'outils, trop d'abonnements, et tu ne sais pas par où commencer.",
  "Pub IA à zéro euro, c'est le guide qui te prend par la main.",
  "Des affiches, des vidéos pub : avec ChatGPT, Gemini, Canva ou Claude, en version gratuite.",
  "Des prompts à copier, des exercices à tester, plus de soixante pages, étape par étape.",
  "Quinze dollars au lieu de trente-cinq. Commente Chariow, ou clique sur le lien dans ma bio.",
];
// Moment (en secondes, depuis le début de la phrase) où un mot est dit : estimé par sa place dans la phrase.
const quand = (ligne: number, mot: string) => (Math.max(0, TEXTES[ligne].indexOf(mot)) / TEXTES[ligne].length) * v[ligne];

// --- Plans et voix ---
const D = [v[0] + 0.6, v[1] + 0.8, v[2] + v[3] + 1.2, v[4] + 0.8, v[5] + 2.0].map((x) => Math.round(x * FPS));
const DEBUTS = D.map((_, i) => D.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = D.reduce((a, b) => a + b, 0);
const DEC = 0.12; // la voix commence 0,12 s après le début du plan
const VOIX_DEBUT = [0, 1, 2, 2, 3, 4].map((plan, i) => DEBUTS[plan] + Math.round((DEC + (i === 3 ? v[2] + 0.3 : 0)) * FPS));
// Début de la phrase k, en secondes depuis le début de son plan
const debutLigne = (k: number) => (VOIX_DEBUT[k] - DEBUTS[[0, 1, 2, 2, 3, 4][k]]) / FPS;

const useT = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, sec: f / fps, width, height };
};
const chute = (f: number, a: number, fps: number, amorti = 8) => spring({ frame: f - a, fps, config: { damping: amorti, mass: 0.9 } });

const Plan3D: React.FC<{ lumieres: Lumieres; fond: string; children: React.ReactNode; poussiere?: string }> = ({ lumieres, fond, children, poussiere = "#ffffff" }) => {
  const { width, height } = useT();
  return (
    <AbsoluteFill style={{ background: fond }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.5, 8], fov: 40 }}>
        <Studio lumieres={lumieres} fond={fond}>
          <Poussiere couleur={poussiere} />
          {children}
        </Studio>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// 1) ACCROCHE : des titres 3D en chrome tombent et rebondissent ; « 0 € » arrive en dernier.
const Accroche: React.FC<{ font: Font | null }> = ({ font }) => {
  const { f, fps, sec } = useT();
  const s0 = debutLigne(0);
  const mots = [
    { t: "DES PUBS PRO", taille: 0.3, y: 1.35, m: "chrome" as const, c: "#ffffff", e: undefined, a: (s0 + quand(0, "pubs")) * fps - 10 },
    { t: "AVEC L'IA", taille: 0.46, y: 0.5, m: "brillant" as const, c: P.rose, e: P.rose, a: (s0 + quand(0, "avec")) * fps - 8 },
    { t: "0 €", taille: 1.15, y: -0.85, m: "chrome" as const, c: "#ffb347", e: undefined, a: (s0 + quand(0, "sans")) * fps - 6 },
  ];
  const p = interpolate(f, [0, D[0]], [0, 1], clamp);
  return (
    <Plan3D lumieres={{ cle: P.rose, contre: P.violet, ambiance: "#5a2a8a" }} fond="#0e0618" poussiere="#ffc2e8">
      <Camera position={[Math.sin(sec * 0.7) * 0.6, interpolate(p, [0, 1], [2.2, 0.6], { easing: FLUIDE }), interpolate(p, [0, 1], [10.5, 7.9], { easing: FLUIDE })]} cible={[0, 0.25, 0]} />
      {font &&
        mots.map((m) => {
          if (f < m.a - 1) return null;
          const s = chute(f, m.a, fps);
          return (
            <Titre3D
              key={m.t}
              font={font}
              texte={m.t}
              taille={m.taille}
              profondeur={m.taille * 0.4}
              matiere={m.m}
              couleur={m.c}
              emissif={m.e}
              emission={m.e ? 0.5 : 0}
              position={[0, m.y + (1 - s) * 6, 0]}
              rotation={[(1 - s) * -1.1, Math.sin(sec * 0.9 + m.y) * 0.12, 0]}
            />
          );
        })}
    </Plan3D>
  );
};

// 2) PROBLÈME : des cartes d'abonnement 3D pleuvent et s'empilent sous une lumière d'alarme, puis un « ? » géant s'écrase.
const CARTES = [
  ["IA PRO", "-20 $ / MOIS", "#2a0f2e"],
  ["VIDÉO", "-29 $ / MOIS", "#3b0a1a"],
  ["DESIGN", "-12 $ / MOIS", "#1d0c38"],
  ["MUSIQUE", "-10 $ / MOIS", "#33091f"],
  ["MONTAGE", "-25 $ / MOIS", "#0f1338"],
  ["STOCKAGE", "-5 $ / MOIS", "#2e0a0a"],
];
const Probleme: React.FC<{ font: Font | null }> = ({ font }) => {
  const { f, fps, sec } = useT();
  const s1 = debutLigne(1);
  const p = interpolate(f, [0, D[1]], [0, 1], clamp);
  const tQ = (s1 + quand(1, "et tu")) * fps;
  const sq = chute(f, tQ, fps, 9);
  return (
    <Plan3D lumieres={{ cle: P.rouge, contre: P.violet, ambiance: "#401020" }} fond="#12040a" poussiere="#ff9db0">
      <pointLight position={[0, 2.5, 2.5]} intensity={18 + 16 * Math.sin(sec * 9)} color={P.rouge} />
      <Camera position={[Math.sin(sec * 0.5) * 0.7, interpolate(p, [0, 1], [-0.2, 0.7]), interpolate(p, [0, 1], [9, 7.6], { easing: FLUIDE })]} cible={[0, 0.25, 0]} />
      {font &&
        CARTES.map(([nom, prix, couleur], i) => {
          const a = (s1 + 0.05 + i * 0.42) * fps;
          if (f < a - 1) return null;
          const s = chute(f, a, fps, 10);
          const x = (random(`cx${i}`) - 0.5) * 1.1;
          const y = -1.15 + i * 0.33;
          const rz = (random(`cr${i}`) - 0.5) * 0.5;
          return (
            <group key={i} position={[x, y + (1 - s) * 7, (random(`cz${i}`) - 0.5) * 0.5]} rotation={[-0.35 + (1 - s) * 2.5, (random(`cy${i}`) - 0.5) * 0.6, rz + (1 - s) * 1.5]}>
              <RoundedBox args={[1.75, 1.05, 0.06]} radius={0.05} smoothness={4}>
                <meshPhysicalMaterial color={couleur} roughness={0.25} clearcoat={1} metalness={0.3} />
              </RoundedBox>
              <Titre3D font={font} texte={nom} taille={0.13} profondeur={0.02} matiere="brillant" couleur="#ffffff" position={[-0.45, 0.3, 0.05]} />
              <Titre3D font={font} texte={prix} taille={0.17} profondeur={0.03} matiere="brillant" couleur={P.rouge} emissif={P.rouge} emission={0.8} position={[0, -0.12, 0.05]} />
            </group>
          );
        })}
      {font && f >= tQ - 1 && (
        <Titre3D font={font} texte="?" taille={1.35} profondeur={0.45} matiere="chrome" couleur="#ff6b7f" position={[0.1, 1.7 + (1 - sq) * 6, 0.3]} rotation={[0, Math.sin(sec) * 0.3, (1 - sq) * 0.8]} />
      )}
    </Plan3D>
  );
};

// 3) SOLUTION : le carnet tombe, s'ouvre, tourne ses pages au moment où la voix cite les outils ;
// les noms des outils apparaissent en 3D autour, puis le tampon « 100 % GRATUIT » s'écrase.
const LIVRE = ["ebook/couverture.jpg", "ebook/p0g.jpg", "ebook/p0d.jpg", "ebook/p1g.jpg", "ebook/p1d.jpg", "ebook/p2g.jpg", "ebook/p2d.jpg", "ebook/p3g.jpg", "ebook/p3d.jpg"];
const OUTILS = [
  { n: "ChatGPT", c: "#10a37f", pos: [-0.72, 2.05] },
  { n: "Gemini", c: "#4f7cff", pos: [0.72, 2.05] },
  { n: "Canva", c: "#7d2ae8", pos: [-0.72, -1.05] },
  { n: "Claude", c: "#d97757", pos: [0.72, -1.05] },
];
const Solution: React.FC<{ font: Font | null }> = ({ font }) => {
  const { f, fps, sec } = useT();
  const tex = useTexturesCarnet(LIVRE);
  const s2 = debutLigne(2);
  const s3 = debutLigne(3);
  const sc = 0.72;
  const tombe = chute(f, 4, fps, 10);
  const tOuvre = (s2 + quand(2, "c'est")) * fps;
  const ouvre = interpolate(f, [tOuvre, tOuvre + 0.7 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
  const tNom = (n: string) => (s3 + quand(3, n)) * fps;
  const tours = ["ChatGPT", "Canva", "Claude"].map((n) => interpolate(f, [tNom(n) - 6, tNom(n) + 0.45 * fps], [0, 1], { ...clamp, easing: FLUIDE }));
  const tTampon = (s3 + quand(3, "en version")) * fps;
  const st = spring({ frame: f - tTampon, fps, config: { damping: 9, stiffness: 160 } });
  const p = interpolate(f, [0, D[2]], [0, 1], clamp);
  return (
    <Plan3D lumieres={{ cle: P.orange, contre: P.cyan, ambiance: "#30204a" }} fond="#140a24" poussiere="#ffd9b0">
      <Camera position={[Math.sin(sec * 0.45) * 0.9, 0.7, interpolate(p, [0, 1], [8.6, 7.6])]} cible={[0, 0.35, 0]} />
      <spotLight position={[0, 6, 3]} angle={0.45} penumbra={0.6} intensity={120} color="#ffffff" />
      {tex && (
        <group position={[interpolate(ouvre, [0, 1], [(-LARGEUR_PAGE / 2) * sc, 0]), 0.45 + (1 - tombe) * 7, 0]} rotation={[-0.22 + Math.sin(sec) * 0.03, Math.sin(sec * 0.6) * 0.12 + (1 - ouvre) * 0.3, 0]} scale={sc}>
          <CarnetObjet tex={tex} ouvre={ouvre} tours={tours} couleur="#c4471f" />
        </group>
      )}
      {font &&
        OUTILS.map((o) => {
          const a = tNom(o.n);
          if (f < a - 1) return null;
          const s = spring({ frame: f - a, fps, config: { damping: 8, stiffness: 180 } });
          return (
            <group key={o.n} position={[o.pos[0], o.pos[1] + Math.sin(sec * 2 + o.pos[0]) * 0.05, 0.7]} scale={s} rotation={[0, Math.sin(sec * 1.3 + o.pos[1]) * 0.25, 0]}>
              <RoundedBox args={[1.25, 0.42, 0.16]} radius={0.15} smoothness={6}>
                <meshPhysicalMaterial color={o.c} roughness={0.2} clearcoat={1} metalness={0.2} emissive={o.c} emissiveIntensity={0.25} />
              </RoundedBox>
              <Titre3D font={font} texte={o.n} taille={0.17} profondeur={0.03} matiere="brillant" couleur="#ffffff" position={[0, 0, 0.1]} />
            </group>
          );
        })}
      {font && f >= tTampon - 1 && (
        <group position={[0, 0.35, 1.5]} rotation={[0, 0, interpolate(st, [0, 1], [-0.5, -0.12])]} scale={interpolate(st, [0, 1], [3.2, 1])}>
          <Titre3D font={font} texte="100 %" taille={0.5} profondeur={0.16} matiere="chrome" couleur="#ffd23f" position={[0, 0.2, 0]} />
          <Titre3D font={font} texte="GRATUIT" taille={0.3} profondeur={0.1} matiere="brillant" couleur="#ffffff" emissif={P.jaune} emission={0.3} position={[0, -0.3, 0]} />
        </group>
      )}
    </Plan3D>
  );
};

// 4) PREUVE : un tourbillon de pages s'envole autour d'un compteur 3D « 60+ », les points forts apparaissent.
const PAGES = LIVRE.slice(1);
const Preuve: React.FC<{ font: Font | null }> = ({ font }) => {
  const { f, fps, sec } = useT();
  const tex = useTexturesCarnet(PAGES);
  const s4 = debutLigne(4);
  const n = Math.round(60 * FLUIDE(interpolate(f, [0.1 * fps, (s4 + quand(4, "pages")) * fps], [0, 1], clamp)));
  const tFin = (s4 + quand(4, "pages")) * fps;
  const claque = spring({ frame: f - tFin, fps, config: { damping: 7, stiffness: 200 } });
  const points = [
    { t: "PROMPTS", c: P.jaune, a: (s4 + quand(4, "prompts")) * fps, y: -0.75 },
    { t: "EXERCICES", c: P.rose, a: (s4 + quand(4, "exercices")) * fps, y: -1.12 },
    { t: "ÉTAPE PAR ÉTAPE", c: "#ffffff", a: (s4 + quand(4, "étape")) * fps, y: -1.45 },
  ];
  const p = interpolate(f, [0, D[3]], [0, 1], clamp);
  return (
    <Plan3D lumieres={{ cle: P.cyan, contre: P.violet, ambiance: "#10304a" }} fond="#04101f" poussiere="#aef0ff">
      <Camera position={[Math.sin(sec * 0.6) * 1.2, interpolate(p, [0, 1], [-0.3, 1.0]), interpolate(p, [0, 1], [8.4, 7.2])]} cible={[0, 0.3, 0]} />
      {tex &&
        new Array(30).fill(0).map((_, i) => {
          const sortie = interpolate(f, [i * 2, i * 2 + 0.8 * fps], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          const ang = i * 0.62 + sec * 1.1;
          const r = (1.55 + (i % 3) * 0.3) * sortie;
          const y = -1.2 + (i % 10) * 0.32 + sec * 0.25;
          return (
            <mesh key={i} position={[Math.cos(ang) * r, y, Math.sin(ang) * r - 0.5]} rotation={[0.2, -ang + Math.PI / 2, Math.sin(i) * 0.3]} scale={sortie}>
              <planeGeometry args={[0.62, 0.72]} />
              <meshStandardMaterial map={tex[i % tex.length]} roughness={0.8} side={2} />
            </mesh>
          );
        })}
      {font && (
        <group position={[0, 0.55, 0.4]} scale={1 + claque * 0.08 * (f >= tFin ? 1 : 0)}>
          <Titre3D font={font} texte={`${n}+`} taille={0.8} profondeur={0.3} matiere="chrome" couleur="#9be9ff" />
          <Titre3D font={font} texte="PAGES" taille={0.26} profondeur={0.08} matiere="brillant" couleur={P.cyan} emissif={P.cyan} emission={0.6} position={[0, -0.8, 0]} />
        </group>
      )}
      {font &&
        points.map((pt) => {
          if (f < pt.a - 1) return null;
          const s = spring({ frame: f - pt.a, fps, config: { damping: 9, stiffness: 170 } });
          return <Titre3D key={pt.t} font={font} texte={pt.t} taille={0.2} profondeur={0.06} matiere="brillant" couleur={pt.c} emissif={pt.c} emission={0.35} position={[(1 - s) * 3, pt.y, 1]} scale={s} />;
        })}
    </Plan3D>
  );
};

// 5) ACTION : le carnet tourne sur un présentoir, « 35 $ » est barré, « 15 $ » tombe en chrome doré.
const Action: React.FC<{ font: Font | null }> = ({ font }) => {
  const { f, fps, sec } = useT();
  const tex = useTexturesCarnet(LIVRE);
  const s5 = debutLigne(5);
  const tBarre = (s5 + quand(5, "au lieu")) * fps;
  const tPrix = (s5 + 0.05) * fps;
  const barre = interpolate(f, [tBarre, tBarre + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const sp = chute(f, tPrix, fps, 7);
  const arrive = spring({ frame: f, fps, config: { damping: 12 } });
  const sc = 0.55;
  return (
    <Plan3D lumieres={{ cle: P.rose, contre: P.jaune, ambiance: "#4a1040" }} fond="#1a0626" poussiere="#ffd2f0">
      <Camera position={[Math.sin(sec * 0.5) * 0.5, 0.5, 7.8]} cible={[0, 0.35, 0]} />
      <spotLight position={[0, 6, 3]} angle={0.4} penumbra={0.7} intensity={110} color="#ffffff" />
      {tex && (
        <group position={[0, 1.05 + (1 - arrive) * 6, 0]} rotation={[0, Math.sin(sec * 1.3) * 0.55, 0]}>
          <group position={[(-LARGEUR_PAGE / 2) * sc, 0, 0]} scale={sc}>
            <CarnetObjet tex={tex} ouvre={0} tours={[0, 0, 0]} couleur="#c4471f" />
          </group>
        </group>
      )}
      <mesh position={[0, 1.05 - (HAUTEUR_PAGE * sc) / 2 - 0.08, 0]}>
        <cylinderGeometry args={[0.9, 0.95, 0.1, 64]} />
        <meshPhysicalMaterial color="#2a0a30" roughness={0.2} clearcoat={1} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.05 - (HAUTEUR_PAGE * sc) / 2 - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.015, 8, 80]} />
        <meshBasicMaterial color={P.rose} toneMapped={false} />
      </mesh>
      {font && (
        <group position={[-0.55, 0.0, 0.4]}>
          <Titre3D font={font} texte="35 $" taille={0.26} profondeur={0.08} matiere="brillant" couleur="#c9a4c9" />
          <mesh position={[0, 0, 0.12]} rotation={[0, 0, -0.25]} scale={[barre, 1, 1]}>
            <boxGeometry args={[0.85, 0.05, 0.05]} />
            <meshBasicMaterial color={P.rouge} toneMapped={false} />
          </mesh>
        </group>
      )}
      {font && f >= tPrix - 1 && (
        <Titre3D font={font} texte="15 $" taille={0.72} profondeur={0.26} matiere="chrome" couleur="#ffc94d" position={[0.2, -0.55 + (1 - sp) * 6, 0.6]} rotation={[0, Math.sin(sec * 1.2) * 0.2, 0]} />
      )}
    </Plan3D>
  );
};

// Texte d'appel à l'action (2D, net et lisible), au-dessus du plan 5.
const Appel: React.FC = () => {
  const { f, fps, sec } = useT();
  const s5 = debutLigne(5);
  const t0 = (s5 + quand(5, "Commente")) * fps;
  const tape = interpolate(f, [t0, t0 + 0.9 * fps], [0, 1], clamp);
  const sous = interpolate(f, [(s5 + quand(5, "ou clique")) * fps, (s5 + quand(5, "ou clique")) * fps + 12], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: "'Inter Display', Inter, sans-serif", color: "white" }}>
      <div style={{ position: "absolute", top: 1520, width: "100%", textAlign: "center", fontSize: 88, fontWeight: 900, letterSpacing: -1, textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>
        <TexteClavier texte={"Commente « CHARIOW »"} tape={tape} couleur={P.jaune} motCle="CHARIOW" curseurVisible={f >= t0 && (tape < 1 || Math.floor(sec * 3.3) % 2 === 0)} taille={88} />
      </div>
      <div style={{ position: "absolute", top: 1670, width: "100%", textAlign: "center", opacity: sous, transform: `translateY(${(1 - sous) * 40}px)` }}>
        <div style={{ fontSize: 52, fontWeight: 700 }}>ou clique sur le lien dans ma bio</div>
        <svg width={80} height={96} viewBox="0 0 90 110" style={{ marginTop: 14, transform: `translateY(${Math.sin(sec * 7) * 12}px)` }}>
          <path d="M45 105 L45 15 M12 45 L45 10 L78 45" stroke={P.jaune} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

// --- Événements (bruitages + secousses), en images depuis le début de la vidéo ---
type Ev = { son: string; image: number; volume: number; secousse?: number };
export const evenements = (): Ev[] => {
  const e: Ev[] = [];
  const add = (son: string, image: number, volume: number, secousse = 0) => e.push({ son, image: Math.max(0, Math.round(image)), volume, secousse });
  const sec = (plan: number, s: number) => DEBUTS[plan] + s * FPS;
  // 1
  ["pubs", "avec"].forEach((m) => add("coup.wav", sec(0, debutLigne(0) + quand(0, m)) + 4, 0.35, 6));
  add("impact.wav", sec(0, debutLigne(0) + quand(0, "sans")) + 8, 0.7, 18);
  // 2
  CARTES.forEach((_, i) => add("coup.wav", sec(1, debutLigne(1) + 0.05 + i * 0.42) + 10, 0.3, 5));
  add("impact.wav", sec(1, debutLigne(1) + quand(1, "et tu")) + 9, 0.75, 20);
  // 3
  add("impact.wav", DEBUTS[2] + 18, 0.6, 14);
  add("page.wav", sec(2, debutLigne(2) + quand(2, "c'est")), 0.55);
  ["ChatGPT", "Canva", "Claude"].forEach((n) => add("page.wav", sec(2, debutLigne(3) + quand(3, n)) - 4, 0.5));
  ["ChatGPT", "Gemini", "Canva", "Claude"].forEach((n) => add("pop.wav", sec(2, debutLigne(3) + quand(3, n)) + 2, 0.4));
  add("tampon.wav", sec(2, debutLigne(3) + quand(3, "en version")) + 6, 0.8, 16);
  // 4
  for (let x = 0.15; x < debutLigne(4) + quand(4, "pages"); x += 0.11) add("tick.wav", sec(3, x), 0.22);
  add("pop.wav", sec(3, debutLigne(4) + quand(4, "pages")), 0.6, 10);
  ["prompts", "exercices", "étape"].forEach((m) => add("coup.wav", sec(3, debutLigne(4) + quand(4, m)) + 3, 0.3));
  // 5
  add("impact.wav", sec(4, debutLigne(5) + 0.05) + 14, 0.7, 16);
  add("swoosh.wav", sec(4, debutLigne(5) + quand(5, "au lieu")), 0.25);
  const t0 = sec(4, debutLigne(5) + quand(5, "Commente"));
  for (let i = 0; i < 18; i++) add("clic.wav", t0 + i * 3, 0.3);
  // transitions
  DEBUTS.slice(1).forEach((d) => add("whoosh.wav", d - 14, 0.18));
  return e;
};

export const reperesMusique2 = () => DEBUTS.map((d) => +(d / FPS).toFixed(3));

export const calculerPubIA2: CalculateMetadataFunction<Record<string, unknown>> = () => ({ durationInFrames: TOTAL, fps: FPS, width: 1080, height: 1920 });

export const PubIA2: React.FC = () => {
  const frame = useCurrentFrame();
  const font = usePolice3D();
  const evs = evenements();
  const temps = (FPS * 60) / 128;
  const pulse = Math.exp(-((frame % temps) / FPS) / 0.11);
  let sx = 0;
  let sy = 0;
  for (const ev of evs) {
    const k = frame - ev.image;
    if (ev.secousse && k >= 0 && k < 16) {
      const a = ev.secousse * (1 - k / 16);
      sx += Math.sin(k * 1.9) * a;
      sy += Math.cos(k * 2.3) * a * 0.7;
    }
  }
  const voixActives = VOIX_DEBUT.map((d, i) => [d, d + v[i] * FPS] as const);
  const volumeMusique = (f: number) => {
    const parle = voixActives.some(([a, b]) => f >= a - 8 && f <= b + 8);
    return (parle ? 0.24 : 0.48) * interpolate(f, [TOTAL - FPS * 1.2, TOTAL], [1, 0], clamp) * interpolate(f, [0, 12], [0, 1], clamp);
  };
  const plans = [Accroche, Probleme, Solution, Preuve, Action];
  const couleursFuites = [
    [P.rose, P.violet, P.orange],
    [P.rouge, P.orange, P.jaune],
    [P.orange, P.cyan, "#ffffff"],
    [P.cyan, P.violet, P.rose],
  ];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${1.03 + pulse * 0.015})` }}>
        {plans.map((Plan, i) => (
          <Sequence key={i} from={DEBUTS[i]} durationInFrames={D[i]} name={`plan ${i + 1}`}>
            <Plan font={font} />
            {i === 4 && <Appel />}
          </Sequence>
        ))}
      </AbsoluteFill>
      {DEBUTS.slice(1).map((d, i) => (
        <Sequence key={`fl${i}`} from={d - 20} durationInFrames={40} name={`fuite ${i + 1}`}>
          <FuiteLumiere duree={40} seed={i + 1} couleurs={couleursFuites[i]} />
        </Sequence>
      ))}
      <Vignettage force={0.65} />
      <Grain opacite={0.08} />
      <Audio src={staticFile("sons/musique.wav")} volume={volumeMusique} />
      {evs.map((s, i) => (
        <Sequence key={i} from={s.image} durationInFrames={FPS * 2} layout="none" name={s.son}>
          <Audio src={staticFile(`sons/${s.son}`)} volume={s.volume} />
        </Sequence>
      ))}
      {VOIX.present &&
        VOIX_DEBUT.map((d, i) => (
          <Sequence key={`v${i}`} from={d} layout="none" name={`voix ${i}`}>
            <Audio src={staticFile(`pubia/voix-${i}.wav`)} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
