# Bibliothèque « Animation 3D » — skills Claude pour vidéos motion design 3D

Un pack de skills pour Claude (Claude Code) + le code prêt à l'emploi pour fabriquer des vidéos
motion design 3D avec Remotion, adaptées à **n'importe quelle entreprise** : on change seulement un « thème »
(couleurs, textes, logo, durée, format), jamais le code.

## Ce que contient le pack
- `skills/` : les skills à donner à Claude.
  - `/animation-3d` : le chef d'orchestre (choix libre des scènes, historique pour ne jamais refaire la même vidéo).
  - Un skill par effet : table de montage, plongée dans l'écran, tunnel 3D, mots qui traversent, téléphone 3D,
    texte au clavier, compteur, pluie de notifications, cartes 3D, logo en particules, curseur de souris,
    transitions coupe-ciseaux, rembobinage VHS, globe 3D.
  - `/nouvel-effet` : pour inventer ses propres effets dans le même style.
- `code/animation-3d/` : le code des effets (React + Remotion + Three.js).
- `exemples/` : des thèmes prêts pour plusieurs métiers (à copier et modifier).

## Installation (5 minutes)
1. Créer un projet Remotion : `npx create-video@latest` (modèle vide, TypeScript).
2. Installer la 3D : `npm i @remotion/three three @react-three/fiber @react-three/drei` et `npm i -D @types/three`.
3. Copier `code/animation-3d/` dans `src/styles/animation-3d/`.
4. Copier le contenu de `skills/` dans `.claude/skills/` du projet.
5. Dans `remotion.config.ts`, pour la 3D sans carte graphique : `Config.setChromiumOpenGlRenderer("swangle");`
6. Demander à Claude : « Fais-moi une vidéo avec /animation-3d pour mon entreprise ».

Exemple de composition (dans `src/Root.tsx`) :
```tsx
import { Animation3D, calculerAnimation3D } from "./styles/animation-3d";
import { MA_VIDEO } from "./MaVideo"; // un fichier comme exemples/SalleDeSport.tsx

<Composition id="MaVideo" component={Animation3D} calculateMetadata={calculerAnimation3D}
  durationInFrames={60} fps={60} width={1080} height={1920} defaultProps={MA_VIDEO} />
```

## Licence Remotion — à lire
Remotion est gratuit pour les particuliers, les associations et les entreprises de 3 personnes maximum.
Au-delà, l'entreprise doit acheter une licence Remotion (remotion.dev/license). Ce pack ne remplace pas cette licence.

## Bon à savoir
- Formats : horizontal 16:9, vertical 9:16, carré 1:1. 60 images/s par défaut.
- N'utilisez des logos de marques que si vous en avez le droit.
