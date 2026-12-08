import type { Animation3DProps, Theme } from "./styles/animation-3d";

// Vidéo de test du style « Animation 3D » : salle de sport inventée « Pulse Gym », 9:16, 10 s.
// Tout le sujet tient dans ce thème : aucun code d'effet n'est recopié.

export const THEME_PULSE: Theme = {
  marque: "Pulse Gym",
  couleur: "#a3f700",
  couleur2: "#00e0ff",
  fond: "#000000",
  police: "Inter, 'Inter Display', Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Pulse Gym - pub.prproj",
  clips: [
    { t: "CARDIO", a: "#ff3d5a", b: "#ff9f1c" },
    { t: "MUSCU", a: "#3a0ca3", b: "#4cc9f0" },
    { t: "BOXE", a: "#d00000", b: "#ffba08" },
    { t: "YOGA", a: "#2a9d8f", b: "#e9c46a" },
    { t: "CROSSFIT", a: "#5f0f40", b: "#fb8b24" },
    { t: "SPINNING", a: "#7209b7", b: "#f72585" },
    { t: "ZUMBA", a: "#ff006e", b: "#ffbe0b" },
    { t: "STRETCH", a: "#0077b6", b: "#90e0ef" },
  ],
  titre: "Pulse Gym",
  mots: ["Cardio.", "Muscu.", "Boxe.", "Toi."],
  phrase: "Ton énergie commence ici.",
  motCle: "énergie",
  logo: { type: "forme", corps: "rond", symbole: "eclair" },
  compteur: { de: 0, a: 2500, suffixe: "+", label: "membres" },
  notifications: [
    { titre: "Séance réservée", texte: "Boxe - demain à 18 h" },
    { titre: "Nouveau record !", texte: "Squat : 100 kg" },
    { titre: "Objectif atteint", texte: "10 000 pas aujourd'hui" },
    { titre: "Coach Sarah", texte: "« Bravo pour ta séance ! »" },
  ],
};

export const PULSE_GYM: Animation3DProps = {
  theme: THEME_PULSE,
  format: "vertical",
  dureeTotale: 10,
  scenes: [
    { effet: "montage", duree: 2.6, transition: "flash" },
    { effet: "compteur", duree: 1.8, transition: "ciseaux" },
    { effet: "notifications", duree: 2, transition: "vhs" },
    { effet: "tunnel", duree: 2.4, transition: "coupe" },
    { effet: "fin", duree: 2.4 },
  ],
};
