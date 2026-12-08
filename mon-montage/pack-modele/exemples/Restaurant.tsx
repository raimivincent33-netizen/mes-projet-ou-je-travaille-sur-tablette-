import type { Animation3DProps, Theme } from "../styles/animation-3d";

// Exemple : restaurant (marque inventée), format carré pour Instagram.
export const THEME_RESTAURANT: Theme = {
  marque: "Saveurs",
  couleur: "#ff6b2c",
  couleur2: "#ffd166",
  fond: "#0b0605",
  police: "Inter, Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Saveurs - menu.prproj",
  clips: [
    { t: "ENTRÉES", a: "#2a9d8f", b: "#e9c46a" },
    { t: "GRILLADES", a: "#9d0208", b: "#f48c06" },
    { t: "PÂTES", a: "#e76f51", b: "#f4a261" },
    { t: "DESSERTS", a: "#ff006e", b: "#ffbe0b" },
    { t: "VINS", a: "#5f0f40", b: "#9a031e" },
    { t: "BRUNCH", a: "#ffb703", b: "#fb8500" },
  ],
  titre: "Saveurs",
  mots: ["Frais.", "Maison.", "Généreux.", "Chez nous."],
  phrase: "Votre table vous attend.",
  motCle: "table",
  logo: { type: "forme", corps: "rond", symbole: "coeur" },
  compteur: { de: 0, a: 12000, suffixe: "+", label: "repas servis" },
  notifications: [
    { titre: "Réservation confirmée", texte: "Samedi 20 h - 4 personnes" },
    { titre: "Avis 5 étoiles", texte: "« Le meilleur risotto du quartier »" },
    { titre: "Plat du jour", texte: "Risotto aux champignons" },
  ],
  villes: [
    { nom: "Lyon", lat: 45.76, lon: 4.84 },
    { nom: "Paris", lat: 48.85, lon: 2.35 },
    { nom: "Marseille", lat: 43.3, lon: 5.37 },
  ],
};

export const RESTAURANT: Animation3DProps = {
  theme: THEME_RESTAURANT,
  format: "carre",
  dureeTotale: 12,
  scenes: [
    { effet: "particules", duree: 4, transition: "globe" },
    { effet: "notifications", duree: 3, transition: "ciseaux" },
    { effet: "cartes", duree: 3.5 },
  ],
};
