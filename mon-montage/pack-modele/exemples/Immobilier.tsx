import type { Animation3DProps, Theme } from "../styles/animation-3d";

// Exemple : agence immobilière (marque inventée), format horizontal pour YouTube ou un site.
export const THEME_IMMOBILIER: Theme = {
  marque: "Clé d'Or",
  couleur: "#c9a227",
  couleur2: "#4cc9f0",
  fond: "#05070c",
  police: "Inter, Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Clé d'Or - visites.prproj",
  clips: [
    { t: "STUDIO", a: "#264653", b: "#2a9d8f" },
    { t: "T3", a: "#3a0ca3", b: "#4cc9f0" },
    { t: "MAISON", a: "#6a4c93", b: "#c9a227" },
    { t: "LOFT", a: "#1d3557", b: "#457b9d" },
    { t: "VILLA", a: "#9c6644", b: "#e6ccb2" },
    { t: "BUREAUX", a: "#343a40", b: "#adb5bd" },
  ],
  titre: "Clé d'Or",
  mots: ["Visitez.", "Choisissez.", "Emménagez."],
  phrase: "Votre nouvelle adresse commence ici.",
  motCle: "nouvelle adresse",
  logo: { type: "forme", corps: "carre", symbole: "etoile" },
  compteur: { de: 0, a: 850, label: "familles relogées" },
  notifications: [
    { titre: "Nouvelle annonce", texte: "T3 lumineux - centre-ville" },
    { titre: "Visite confirmée", texte: "Mardi 18 h 30" },
    { titre: "Offre acceptée !", texte: "Félicitations pour votre maison" },
  ],
};

export const IMMOBILIER: Animation3DProps = {
  theme: THEME_IMMOBILIER,
  format: "horizontal",
  dureeTotale: 15,
  scenes: [
    { effet: "montage", duree: 3.5, options: { curseur: false } },
    { effet: "compteur", duree: 2.5, transition: "vhs" },
    { effet: "tunnel", duree: 3.5, transition: "coupe", options: { telephone: true } },
    { effet: "fin", duree: 3.5 },
  ],
};
