import { Easing, interpolate, useVideoConfig } from "remotion";
import type { Theme } from "./theme";

// Courbes du style : FLUIDE pour la caméra, FOUET pour les arrivées, PLONGEE pour les traversées.
export const FLUIDE = Easing.bezier(0.65, 0, 0.35, 1);
export const FOUET = Easing.bezier(0.16, 1, 0.3, 1);
export const PLONGEE = Easing.bezier(0.7, 0, 0.3, 1);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const anim = (
  f: number,
  r: [number, number],
  o: [number, number],
  easing: (t: number) => number = FLUIDE,
) => interpolate(f, r, o, { ...clamp, easing });

// Timecode façon logiciel de montage (hh:mm:ss:ii, base 30 images).
export const tc = (secondes: number) => {
  const s = Math.floor(secondes);
  const ii = Math.floor((secondes - s) * 30);
  const m = Math.floor(s / 60);
  return `00:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:${String(ii).padStart(2, "0")}`;
};

// Format de la vidéo : chaque effet a une mise en page horizontale, verticale et carrée.
// On dessine dans un « plan » fixe (1920x1080, 1080x1920 ou 1080x1080), puis on l'agrandit.
export type Orientation = "horizontal" | "vertical" | "carre";
export const PLANS: Record<Orientation, { w: number; h: number }> = {
  horizontal: { w: 1920, h: 1080 },
  vertical: { w: 1080, h: 1920 },
  carre: { w: 1080, h: 1080 },
};

export const useFormat = () => {
  const { width, height, fps } = useVideoConfig();
  const r = width / height;
  const orientation: Orientation = r > 1.2 ? "horizontal" : r < 0.83 ? "vertical" : "carre";
  const plan = PLANS[orientation];
  return { width, height, fps, orientation, plan, zoom: width / plan.w };
};

// Props communes à tous les effets-scènes.
export type EffetProps = {
  duree: number; // durée de la scène en images
  theme: Theme;
  totalSecondes: number; // durée totale de la vidéo (pour les timecodes)
  options?: Record<string, unknown>;
};

export const degrade = (theme: Theme, i: number) => {
  const c = theme.clips[i % theme.clips.length];
  return `linear-gradient(135deg, ${c.a}, ${c.b})`;
};

// Index de la partie « mot clé » dans la phrase.
export const zoneMotCle = (phrase: string, motCle?: string) => {
  if (!motCle) return [-1, -1];
  const i = phrase.indexOf(motCle);
  return i < 0 ? [-1, -1] : [i, i + motCle.length];
};

// Couleur du texte posé SUR la couleur de marque : noir si la couleur est très claire (ex. vert fluo), sinon blanc.
export const encre = (hex: string) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6 ? "#0b0b0d" : "#ffffff";
};
