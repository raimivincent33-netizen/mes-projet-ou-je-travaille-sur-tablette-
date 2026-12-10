import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, CalculateMetadataFunction, interpolate, random, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Animation3D, Animation3DProps, Etincelle, imageImpactCarnet, planifier, REPERES_CARNET, Theme, totalImages } from "./styles/animation-3d";
import { VOIX } from "./pubia/minutage";

// Pub TikTok (9:16, ~30 s) de l'e-book « Pub IA à 0 € », dans le style Animation 3D.
// Le rythme suit la voix off : chaque scène dure le temps de sa phrase.

const FPS = 60;
const v = VOIX.morceaux;

export const THEME_PUBIA: Theme = {
  marque: "Pub IA à 0 €",
  couleur: "#c4471f",
  couleur2: "#ff9a4d",
  fond: "#240a05",
  police: "'Inter Display', Inter, Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Pub IA à 0 €",
  clips: [
    { t: "AFFICHES", a: "#c4471f", b: "#ff9a4d" },
    { t: "VIDÉOS", a: "#8f2f1c", b: "#e8692a" },
    { t: "PROMPTS", a: "#a33a22", b: "#f6b98c" },
    { t: "GRATUIT", a: "#e8692a", b: "#ffd2a8" },
    { t: "ÉTAPES", a: "#7a2614", b: "#c4471f" },
  ],
  titre: "Pub IA à 0 €",
  mots: ["Des pubs pro.", "avec l'IA.", "0 abonnement."],
  phrase: "",
  logo: { type: "forme", corps: "carre", symbole: "etoile" },
  compteur: { de: 0, a: 60, suffixe: "+", label: "pages" },
  notifications: [
    { app: "Banque", titre: "Prélèvement : abonnement IA", texte: "- 20 $ - renouvellement mensuel" },
    { app: "Banque", titre: "Prélèvement : outil vidéo", texte: "- 29 $ - renouvellement mensuel" },
    { app: "Banque", titre: "Prélèvement : design Pro", texte: "- 12 $ - renouvellement mensuel" },
    { app: "Banque", titre: "Solde faible", texte: "Trop d'abonnements ce mois-ci" },
  ],
  livre: {
    couverture: "ebook/couverture.jpg",
    pages: ["ebook/p0g.jpg", "ebook/p0d.jpg", "ebook/p1g.jpg", "ebook/p1d.jpg", "ebook/p2g.jpg", "ebook/p2d.jpg", "ebook/p3g.jpg", "ebook/p3d.jpg"],
  },
  offre: { avant: "35 $", apres: "15 $", badge: "PROMO", appel: "Commente «\u00a0CHARIOW\u00a0»", sousAppel: "ou clique sur le lien dans ma bio" },
};

const MARGE = 0.4;
// Palette mélangée : une couleur dominante différente par scène
const P = { orange: "#ff6b2c", rose: "#ff2e88", violet: "#7b5cff", cyan: "#00c8ff", jaune: "#ffd23f" };
export const PUBIA_PROPS: Animation3DProps = {
  theme: THEME_PUBIA,
  format: "vertical",
  fps: FPS,
  scenes: [
    {
      effet: "mots",
      duree: v[0] + MARGE,
      transition: "flash",
      theme: { fond: "#12061f", couleur2: P.jaune },
      options: { couleurs: [P.rose, P.violet, P.orange] },
    },
    {
      effet: "notifications",
      duree: v[1] + MARGE + 0.7,
      transition: "ciseaux",
      theme: { couleur: "#ff3b5c", couleur2: P.violet, fond: "#0d0820" },
      options: { debut: 0.05, fin: 0.5 },
    },
    {
      effet: "carnet",
      duree: v[2] + v[3] + 0.85,
      transition: "flash",
      theme: { couleur: P.orange, couleur2: P.jaune, fond: "#3a0a5c" },
      options: { tampon: "OUTILS IA\n100 % GRATUITS" },
    },
    { effet: "compteur", duree: v[4] + MARGE, transition: "flash", theme: { couleur: P.cyan, couleur2: P.jaune, fond: "#04122b" } },
    {
      effet: "prix",
      duree: v[5] + 1.0,
      theme: { couleur: P.rose, couleur2: P.jaune, fond: "#2a0838" },
      options: { image: "ebook/couverture.jpg", motCle: "CHARIOW" },
    },
  ],
};

// Débuts des morceaux de voix (en images)
const debutsVoix = () => {
  const p = planifier(PUBIA_PROPS, FPS);
  const s = (k: number) => p[k].debut;
  return [s(0) + 6, s(1) + 6, s(2) + 9, s(2) + Math.round((0.15 + v[2] + 0.1) * FPS), s(3) + 6, s(4) + 6];
};

type Son = { fichier: string; image: number; volume: number };
const bruitages = (): Son[] => {
  const p = planifier(PUBIA_PROPS, FPS);
  const sons: Son[] = [];
  const ajoute = (fichier: string, image: number, volume = 0.6) => sons.push({ fichier, image: Math.max(0, Math.round(image)), volume });
  // 0 - mots qui traversent : un whoosh par mot
  const m = p[0];
  const n = THEME_PUBIA.mots.length;
  const pas = (m.len * 0.9) / n;
  for (let i = 0; i < n; i++) ajoute("coup.wav", m.debut + m.len * 0.02 + i * pas + Math.min(FPS * 0.77, pas * 1.3) * 0.45, 0.35);
  ajoute("swoosh.wav", m.debut + m.len - 12, 0.18);
  // 1 - notifications : un « ding » par notification, puis les ciseaux
  const no = p[1];
  const nn = THEME_PUBIA.notifications.length;
  for (let i = 0; i < nn; i++) ajoute("ding.wav", no.debut + no.len * (0.05 + (i * 0.45) / nn), 0.4);
  ajoute("ciseaux.wav", no.debut + no.len - no.longueur + no.longueur * 0.15, 0.8);
  ajoute("whoosh.wav", no.debut + no.len - no.longueur * 0.6, 0.2);
  // 2 - carnet : impact, ouverture, pages, tampon
  const c = p[2];
  ajoute("impact.wav", c.debut + imageImpactCarnet(FPS) - 2, 0.8);
  ajoute("page.wav", c.debut + c.len * REPERES_CARNET.ouverture[0], 0.6);
  REPERES_CARNET.tours(3).forEach(([a]) => ajoute("page.wav", c.debut + c.len * a, 0.55));
  ajoute("tampon.wav", c.debut + c.len * REPERES_CARNET.tampon, 0.85);
  ajoute("swoosh.wav", c.debut + c.len - 12, 0.18);
  // 3 - compteur : tic-tic pendant la montée, puis « pop »
  const k = p[3];
  for (let x = 0.12; x < 0.8; x += 0.045) ajoute("tick.wav", k.debut + k.len * x, 0.35);
  ajoute("pop.wav", k.debut + k.len * 0.8, 0.7);
  ajoute("swoosh.wav", k.debut + k.len - 12, 0.18);
  // 4 - prix : arrivée, barre, prix qui tombe, badge, frappe au clavier, flèche
  const z = p[4];
  ajoute("swoosh.wav", z.debut + z.len * 0.12, 0.25);
  ajoute("impact.wav", z.debut + z.len * 0.2 + 8, 0.6);
  ajoute("pop.wav", z.debut + z.len * 0.3 + 3, 0.6);
  const appel = THEME_PUBIA.offre!.appel.length;
  for (let i = 0; i < appel; i++) if (THEME_PUBIA.offre!.appel[i] !== " ") ajoute("clic.wav", z.debut + z.len * (0.38 + (0.3 * i) / appel), 0.35);
  ajoute("ding.wav", z.debut + z.len * 0.7, 0.4);
  return sons;
};

// Moments forts (images) : l'image tremble un peu
const impacts = () => {
  const p = planifier(PUBIA_PROPS, FPS);
  return [
    p[1].debut + p[1].len - p[1].longueur + Math.round(p[1].longueur * 0.15),
    p[2].debut + imageImpactCarnet(FPS),
    p[2].debut + Math.round(p[2].len * REPERES_CARNET.tampon) + 4,
    p[3].debut + Math.round(p[3].len * 0.8),
    p[4].debut + Math.round(p[4].len * 0.2) + 8,
  ];
};

// Repères des scènes en secondes (pour caler la musique : montées et drops)
export const reperesMusique = () => planifier(PUBIA_PROPS, FPS).map((p) => +(p.debut / FPS).toFixed(3));

export const calculerPubIA: CalculateMetadataFunction<Record<string, unknown>> = () => ({
  durationInFrames: totalImages(PUBIA_PROPS, FPS),
  fps: FPS,
  width: 1080,
  height: 1920,
});

export const PubIA: React.FC = () => {
  const total = totalImages(PUBIA_PROPS, FPS);
  const voix = debutsVoix();
  // La musique baisse quand la voix parle (« ducking »)
  const intervalles = voix.map((d, i) => [d, d + v[i] * FPS] as const);
  const volumeMusique = (f: number) => {
    const parle = intervalles.some(([a, b]) => f >= a - 8 && f <= b + 8);
    const base = VOIX.present ? (parle ? 0.26 : 0.5) : 0.5;
    const finale = interpolate(f, [total - FPS * 1.2, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const debut = interpolate(f, [0, 15], [0, 1], { extrapolateRight: "clamp" });
    return base * finale * debut;
  };
  // Énergie : un petit coup de zoom à chaque temps (128 BPM) et des secousses aux impacts
  const frame = useCurrentFrame();
  const temps = (FPS * 60) / 128;
  const pulse = Math.exp(-((frame % temps) / FPS) / 0.11);
  let sx = 0;
  let sy = 0;
  for (const e of impacts()) {
    const k = frame - e;
    if (k >= 0 && k < 18) {
      const a = 18 * (1 - k / 18);
      sx += Math.sin(k * 1.9) * a;
      sy += Math.cos(k * 2.3) * a * 0.7;
    }
  }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${1.025 + pulse * 0.018 + Math.sin(frame / 50) * 0.008})` }}>
        <Animation3D {...PUBIA_PROPS} />
      </AbsoluteFill>
      {/* Étincelles colorées qui montent : un fil visuel commun à toutes les scènes, et jamais d'image figée */}
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
        {new Array(16).fill(0).map((_, i) => {
          const sec = frame / FPS;
          const couleurs = Object.values(P);
          const x = random(`px${i}`) * 1080 + Math.sin(sec * 0.7 + i) * 30;
          const y = ((random(`py${i}`) * 1920 - sec * (60 + random(`pv${i}`) * 90)) % 1920 + 1920) % 1920;
          const sc = 0.5 + 0.5 * Math.sin(sec * (2 + random(`ps${i}`) * 3) + i);
          return <Etincelle key={i} x={x} y={y} taille={(18 + random(`pt${i}`) * 34) * (0.6 + sc * 0.4)} couleur={couleurs[i % couleurs.length]} opacite={0.25 + sc * 0.4} rotation={sec * 25 + i * 40} />;
        })}
      </AbsoluteFill>
      <Audio src={staticFile("sons/musique.wav")} volume={volumeMusique} />
      {bruitages().map((s, i) => (
        <Sequence key={i} from={s.image} durationInFrames={FPS * 2} layout="none" name={s.fichier}>
          <Audio src={staticFile(`sons/${s.fichier}`)} volume={s.volume} />
        </Sequence>
      ))}
      {VOIX.present &&
        voix.map((d, i) => (
          <Sequence key={`v${i}`} from={d} layout="none" name={`voix ${i}`}>
            <Audio src={staticFile(`pubia/voix-${i}.wav`)} volume={1} />
          </Sequence>
        ))}
    </AbsoluteFill>
  );
};
