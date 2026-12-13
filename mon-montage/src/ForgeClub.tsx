import type { Animation3DProps, Theme } from "./styles/animation-3d";

// FORGE CLUB (salle de sport inventée) : les deux plans 3D de la vidéo « Forge Club Combo ».
// Ils sont montés avec les parties HTML (High Energy + Product Launch Motion + Launch Video).
// Choix guidé par historique.md : cartes et particules n'avaient jamais servi dans une vraie vidéo.

export const THEME_FORGE: Theme = {
  marque: "FORGE CLUB",
  couleur: "#C8FF2E",
  couleur2: "#2E7D1A",
  fond: "#0B0B10",
  police: "Inter, 'Inter Display', Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Forge Club - pub.prproj",
  clips: [
    { t: "HIIT", a: "#1F3D0C", b: "#C8FF2E" },
    { t: "FORCE", a: "#0B0B10", b: "#3D7A10" },
    { t: "CARDIO", a: "#2E7D1A", b: "#EDEBE4" },
    { t: "MOBILITÉ", a: "#1A1A22", b: "#8FD11F" },
    { t: "BOXE", a: "#3D7A10", b: "#0B0B10" },
    { t: "CORE", a: "#C8FF2E", b: "#1F3D0C" },
    { t: "YOGA", a: "#EDEBE4", b: "#2E7D1A" },
  ],
  titre: "le club qui te pousse",
  mots: ["Lève.", "Sue.", "Recommence."],
  phrase: "Ta salle t'attend.",
  motCle: "salle",
  logo: { type: "forme", corps: "carre", symbole: "lettre", lettre: "F" },
  compteur: { de: 6, a: 23, suffixe: "h", label: "ouvert" },
  notifications: [{ titre: "Séance réservée", texte: "HIIT - demain 07:00" }],
};

// Plan 1 : mur de cartes des cours qui se retournent en vague et forment l'affiche FORGE CLUB.
export const FORGE_CARTES: Animation3DProps = {
  theme: THEME_FORGE,
  format: "vertical",
  fps: 30,
  scenes: [{ effet: "cartes", duree: 3.75, transition: "coupe", options: { motsParDessus: ["ta salle."] } }],
};

// Plan 2 : galaxie de particules -> logo F -> explosion -> le nom se reforme.
export const FORGE_PARTICULES: Animation3DProps = {
  theme: THEME_FORGE,
  format: "vertical",
  fps: 30,
  scenes: [{ effet: "particules", duree: 6.5625, transition: "coupe", options: { texte: "FORGE CLUB" } }],
};

// Salle 3D (gym-salle3d) : ouverture en tunnel SANS téléphone, puis la fin au clavier.
// Le milieu (la salle modélisée en 3D) est rendu à part puis monté entre les deux.
export const FORGE_SALLE3D: Animation3DProps = {
  theme: THEME_FORGE,
  format: "vertical",
  dureeTotale: 7.5,
  scenes: [
    { effet: "tunnel", duree: 3.5, transition: "coupe", options: { telephone: false, mots: ["Lève.", "Sue.", "Recommence."] } },
    { effet: "fin", duree: 4 },
  ],
};
