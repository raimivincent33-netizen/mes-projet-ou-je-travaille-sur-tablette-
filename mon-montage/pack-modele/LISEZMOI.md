# Bibliothèque « Animation 3D » — skills pour vidéos motion design 3D

Un pack de skills (format ouvert Agent Skills : Claude Code, Gemini CLI, Muse Code...) + le code prêt à l'emploi pour fabriquer des vidéos
motion design 3D avec Remotion, adaptées à **n'importe quelle entreprise** : on change seulement un « thème »
(couleurs, textes, logo, durée, format), jamais le code.

## Ce que contient le pack
- `skills/` : les skills à donner à votre assistant.
  - `/animation-3d` : le chef d'orchestre (choix libre des scènes, historique pour ne jamais refaire la même vidéo).
  - Un skill par effet : table de montage, plongée dans l'écran, tunnel 3D, mots qui traversent, téléphone 3D,
    texte au clavier, compteur, pluie de notifications, cartes 3D, logo en particules, curseur de souris,
    transitions coupe-ciseaux, rembobinage VHS, globe 3D.
  - `/nouvel-effet` : pour inventer ses propres effets dans le même style.
- `code/animation-3d/` : le code des effets (React + Remotion + Three.js).
- `exemples/` : des thèmes prêts pour plusieurs métiers (à copier et modifier).

## Avec quel assistant ?
Le pack marche avec les assistants **qui travaillent sur des fichiers et lancent des commandes** (la vidéo est
fabriquée sur votre ordinateur). Les simples applications de discussion ne suffisent pas.

| Assistant | Les skills sont lus ? | Comment |
|---|---|---|
| **Claude Code** | Oui, automatiquement | dossier `.claude/skills/` |
| **Gemini CLI** | Oui (fonction « Agent Skills » encore expérimentale : l'activer dans les réglages) | dossier `.agents/skills/` + fichier `GEMINI.md` |
| **Muse Code** (Meta) | Oui | dossier `.agents/skills/` (lit aussi `.claude/skills/`) + fichier `AGENTS.md` |
| Codex, Cursor et autres | Selon l'outil ; sinon le fichier `AGENTS.md` leur dit quoi lire | `AGENTS.md` |
| Application Muse, Gemini sur le web, ChatGPT... | Non (pas de fichiers ni de commandes) | - |

Si un assistant ne trouve pas les skills tout seul, dites-lui : « lis `.agents/skills/animation-3d/SKILL.md` et suis-le ».

## Installation rapide
1. Créer un projet Remotion : `npx create-video@latest` (modèle vide, TypeScript).
2. Lancer : `bash installer.sh /chemin/vers/le-projet` (copie le code, les skills pour tous les assistants,
   `AGENTS.md`, `GEMINI.md`, les exemples dans `src/exemples/`, et installe la 3D).
3. Ouvrir le projet avec votre assistant et demander : « Fais-moi une vidéo avec /animation-3d pour mon entreprise ».

## Installation à la main
1. Créer un projet Remotion : `npx create-video@latest` (modèle vide, TypeScript).
2. Installer la 3D : `npm i @remotion/three three @react-three/fiber @react-three/drei` et `npm i -D @types/three`.
3. Copier `code/animation-3d/` dans `src/styles/animation-3d/` et `exemples/` dans `src/exemples/`.
4. Copier le contenu de `skills/` dans `.agents/skills/` **et** dans `.claude/skills/` du projet,
   et copier `AGENTS.md` à la racine du projet (et une copie nommée `GEMINI.md`).
5. Dans `remotion.config.ts`, pour la 3D sans carte graphique : `Config.setChromiumOpenGlRenderer("swangle");`
6. Demander à votre assistant : « Fais-moi une vidéo avec /animation-3d pour mon entreprise ».

Exemple de composition (dans `src/Root.tsx`) :
```tsx
import { Animation3D, calculerAnimation3D } from "./styles/animation-3d";
import { RESTAURANT } from "./exemples/Restaurant"; // ou votre propre fichier

<Composition id="MaVideo" component={Animation3D} calculateMetadata={calculerAnimation3D}
  durationInFrames={60} fps={60} width={1080} height={1920} defaultProps={RESTAURANT} />
```

## Licence Remotion — à lire
Remotion est gratuit pour les particuliers, les associations et les entreprises de 3 personnes maximum.
Au-delà, l'entreprise doit acheter une licence Remotion (remotion.dev/license). Ce pack ne remplace pas cette licence.

## Bon à savoir
- Formats : horizontal 16:9, vertical 9:16, carré 1:1. 60 images/s par défaut.
- N'utilisez des logos de marques que si vous en avez le droit.
