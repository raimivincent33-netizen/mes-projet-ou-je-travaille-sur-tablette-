// Style « Animation 3D » - le thème : tout ce qui change d'une marque à l'autre.
// On ne touche jamais au code des effets pour changer de sujet : on change seulement le thème.

export type Clip = { t: string; a: string; b: string }; // un « clip » = une catégorie (nom + dégradé)

export type Ville = { nom: string; lat: number; lon: number }; // pour la transition globe

export type Logo =
  | {
      type: "forme";
      corps: "carre-arrondi" | "rond" | "carre"; // la forme 3D brillante
      symbole: "play" | "eclair" | "etoile" | "coeur" | "lettre"; // le symbole blanc devant
      lettre?: string; // si symbole = "lettre"
    }
  | { type: "image"; src: string }; // une image dans public/ (PNG transparent conseillé)

export type Theme = {
  marque: string; // nom de la marque
  couleur: string; // couleur principale de la marque
  couleur2: string; // couleur d'accent (lueurs, ondes sonores)
  fond: string; // couleur du fond (noir conseillé)
  police: string;
  mono: string;
  projet: string; // nom du fichier de projet affiché en haut du logiciel de montage
  clips: Clip[]; // au moins 5 catégories (miniatures, clips de la timeline, tunnel)
  titre: string; // titre posé sur la piste V2
  mots: string[]; // mots qui foncent vers la caméra (le dernier prend la couleur de marque)
  phrase: string; // phrase de fin tapée au clavier
  motCle?: string; // partie de la phrase écrite en couleur de marque
  logo: Logo;
  compteur: { de: number; a: number; suffixe?: string; label: string };
  notifications: { titre: string; texte: string; app?: string }[]; // app : nom affiché (sinon la marque)
  livre?: { couverture: string; pages: string[] }; // carnet 3D : images dans public/, pages dans l'ordre (gauche, droite, gauche, droite...)
  offre?: { avant: string; apres: string; badge?: string; appel: string; sousAppel?: string }; // scène prix promo
  villes?: Ville[]; // transition globe : la 1re ville est le centre, les autres y sont reliées par des arcs
};

export const THEME_YOUTUBE: Theme = {
  marque: "YouTube",
  couleur: "#FF0000",
  couleur2: "#2ee59d",
  fond: "#000000",
  police: "Inter, 'Inter Display', Arial, sans-serif",
  mono: "'JetBrains Mono', monospace",
  projet: "Ma chaîne.prproj",
  clips: [
    { t: "GAMING", a: "#7b2ff7", b: "#00d4ff" },
    { t: "CUISINE", a: "#ff7a1a", b: "#ffd166" },
    { t: "VLOG", a: "#06d6a0", b: "#118ab2" },
    { t: "MUSIQUE", a: "#ff3d9a", b: "#7b2ff7" },
    { t: "TUTO", a: "#3a86ff", b: "#8ecae6" },
    { t: "SPORT", a: "#e63946", b: "#ffb703" },
    { t: "VOYAGE", a: "#00b4d8", b: "#90e0ef" },
    { t: "DANSE", a: "#f72585", b: "#ffb3c6" },
  ],
  titre: "Ta chaîne",
  mots: ["Gaming.", "Musique.", "Cuisine.", "Toi."],
  phrase: "Ta chaîne commence ici.",
  motCle: "commence",
  logo: { type: "forme", corps: "carre-arrondi", symbole: "play" },
  compteur: { de: 0, a: 100000, label: "abonnés" },
  notifications: [
    { titre: "Nouvel abonné", texte: "Léa s'est abonnée à ta chaîne" },
    { titre: "Commentaire", texte: "« Trop bien cette vidéo ! »" },
    { titre: "Bravo !", texte: "1 000 vues en une heure" },
    { titre: "Nouvel abonné", texte: "Hugo s'est abonné à ta chaîne" },
  ],
};
