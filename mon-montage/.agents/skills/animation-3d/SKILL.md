---
name: animation-3d
description: Notre style à nous « Animation 3D » : logiciel de montage animé, plongée dans l'écran, tunnel 3D de miniatures, mots qui traversent la caméra, téléphone 3D, logo 3D et texte tapé au clavier, plus compteur, notifications, cartes 3D, coupe-ciseaux et rembobinage VHS. Réglable pour n'importe quelle marque (couleurs, textes, logo, durée, format vertical ou horizontal). À utiliser quand un prompt cite /animation-3d, demande « notre style », « le style table de montage » ou « tunnel 3D ».
---

# Style « Animation 3D » (notre style)

Tout le style est déjà codé dans `src/styles/animation-3d/`. **On ne recopie jamais le code d'une vidéo** : pour un nouveau sujet, on écrit seulement un **thème** et une **liste de scènes**.

## Les briques (un skill par effet)
| Scène (`effet`) | Ce qu'on voit | Skill |
|---|---|---|
| `montage` | logiciel de montage : clips qui volent vers la timeline, écrasement + flash de coupe, ondes sonores, titre sur V2 | /table-de-montage, /curseur-qui-clique, /plongee-dans-ecran |
| `tunnel` | vol dans un tunnel 3D de miniatures, mots qui traversent, téléphone au bout | /tunnel-3d, /mots-qui-traversent, /telephone-3d |
| `fin` | recul sur le logo 3D, phrase tapée au clavier, mini timeline jusqu'au timecode final | /texte-clavier |
| `compteur` | gros chiffre qui grimpe + courbe d'animation avec images-clés | /compteur-qui-grimpe |
| `notifications` | notifications qui tombent et s'empilent sur un écran verrouillé | /pluie-de-notifications |
| `cartes` | mur de cartes 3D qui se retournent en vague et forment une affiche | /cartes-qui-se-retournent |

Transitions (sortie de chaque scène, champ `transition`) : `"flash"` (défaut), `"ciseaux"` (/coupe-ciseaux), `"vhs"` (/rembobinage-vhs), `"coupe"`.
Pour inventer un effet : /nouvel-effet.

## Recette pour une nouvelle vidéo
1. Demander (AskUserQuestion) : marque, couleur, format (horizontal / vertical / carré), durée, phrase de fin, mots qui traversent, logo (forme + symbole, ou image PNG), et **les scènes dans l'ordre voulu** (proposer l'ordre conseillé ci-dessous).
2. Créer `src/<Nom>.tsx` qui exporte un `Theme` et des `Animation3DProps` (modèle : `src/PulseGym.tsx`).
3. Dans `src/Root.tsx`, dossier `Style-Animation-3D` :
```tsx
<Composition id="<Nom>" component={Animation3D} calculateMetadata={calculerAnimation3D}
  durationInFrames={60} fps={60} width={1080} height={1920} defaultProps={<NOM>} />
```
   La durée, la taille et le fps sont recalculés tout seuls à partir des props.
4. Planche d'aperçu (stills `--scale=0.4`, ffmpeg `hstack`), validation, puis rendu final (étape 5 de /creer-video).

## Le thème (`src/styles/animation-3d/theme.ts`, type `Theme`)
- `marque`, `couleur` (format `#rrggbb`), `couleur2` (accent), `fond`, `police`, `mono`.
- `clips` : au moins 5 catégories `{ t, a, b }` (nom + dégradé) : clips de la timeline, miniatures du tunnel, cartes.
- `titre` (piste V2), `mots` (le dernier prend la couleur de marque), `phrase` + `motCle` (fin), `projet` (nom du fichier).
- `logo` : `{ type: "forme", corps: "carre-arrondi" | "rond" | "carre", symbole: "play" | "eclair" | "etoile" | "coeur" | "lettre", lettre? }` ou `{ type: "image", src: "logo.png" }` (fichier dans `public/`).
- `compteur` : `{ de, a, suffixe?, label }` ; `notifications` : `[{ titre, texte }]`.
- Texte posé sur la couleur de marque : `encre()` choisit noir ou blanc tout seul (couleurs fluo).

## Les scènes (`Animation3DProps`)
```ts
{ theme, format: "vertical", dureeTotale: 10, scenes: [
  { effet: "montage", duree: 2.6 },                        // options : { plongee: false, curseur: false }
  { effet: "compteur", duree: 1.8, transition: "ciseaux" },
  { effet: "notifications", duree: 2, transition: "vhs" },
  { effet: "tunnel", duree: 2.4, transition: "coupe" },   // options : { telephone: false, mots: [...] }
  { effet: "fin", duree: 2.4 },
] }
```
- `duree` en secondes ; avec `dureeTotale`, tout est mis à l'échelle pour tomber pile (chevauchements des ciseaux compris).
- Ordre conseillé : `montage` (finit par la plongée dans l'écran) → scènes du milieu → `tunnel` avec téléphone + `transition: "coupe"` → `fin` (qui sort du blanc du logo).
- Durées mini conseillées : montage 2,5 s, tunnel 2,4 s, fin 2,4 s, les autres 1,8 s.

## Règles du style
- Fond noir, une couleur de marque, police Inter très grasse, timecodes en JetBrains Mono.
- Courbes : `FLUIDE` (caméra), `FOUET` (arrivées), `PLONGEE` (traversées) dans `outils.ts`. Jamais de mouvement linéaire visible.
- Tout est piloté par `useCurrentFrame()` et exprimé en fraction de la durée de la scène : changer une durée ne casse rien.
- 3D : rendu « swangle » déjà réglé dans `remotion.config.ts`. Après le rendu : /stabilisation-mouvement (ffmpeg `mpdecimate`).
- Marques réelles : seulement pour des essais personnels, jamais présentées comme une pub officielle.
- Démo de toutes les scènes : composition `Animation3D-Demo` ; exemple vertical : `PulseGym`.
