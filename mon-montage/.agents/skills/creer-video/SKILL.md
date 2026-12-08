---
name: creer-video
description: Guide complet pour créer une vidéo motion design avec l'utilisateur, de A à Z - questionnaire, choix ou invention du style, storyboard, aperçus en images, validation scène par scène, puis rendu final très net. À utiliser dès que l'utilisateur veut faire une nouvelle vidéo, une pub, une intro ou une animation (« fais-moi une vidéo pour... »), même s'il ne cite aucun skill.
---

# Créer une vidéo, étape par étape

L'utilisateur ne retient pas les noms des skills : **c'est toi qui choisis et appelles** les bons skills de mouvement. L'utilisateur parle français et travaille souvent sur tablette : questions courtes, choix clairs, et des aperçus en images plutôt que de longues explications.

## Étape 1 - Questionnaire (outil AskUserQuestion, 4 questions max par écran)
Poser seulement les questions dont la réponse manque :
1. **Sujet** : la marque ou le thème, et le message principal (la phrase de fin).
2. **Format** : horizontal 16:9 (YouTube), vertical 9:16 (TikTok, Reels, Shorts), carré 1:1.
3. **Durée** : 10 s, 15 s, 20 s ou 30 s.
4. **Style** : un style du catalogue (`styles.md`) — toujours proposer en premier **Animation 3D (notre style)**, **Au hasard** (tirer 1 style), **Mélange** (combiner 2 styles), ou **Inventer** (poser 3 questions : couleurs, ambiance, type de mouvements, puis ajouter le nouveau style à `styles.md`).
Ensuite, si besoin : rythme (calme / dynamique / très nerveux), 2D ou 3D, textes imposés, logo à utiliser.

## Étape 2 - Storyboard (à valider avant de coder)
Découper la vidéo en scènes de 2 à 3 secondes. Pour chaque scène, donner en une ligne : ce qu'on voit, le mouvement et le skill utilisé.
Skills de mouvement disponibles :
- `/logo-chute-rebond` : objet qui tombe et rebondit.
- `/preset-mot-qui-arrive` : titre mot par mot (v1 par le bas, v2 gauche et droite).
- `/mouvement-fluide` : courbes douces, zooms et dézooms.
- `/vitesse-fouets` : entrées et sorties ultra rapides avec flou.
- `/icone-fils-pointilles-vers-le-logo` : éléments reliés au logo par des fils.
- `/preset-lettres-vague-logo` : phrase en vague lettre par lettre, rond qui remplit l'écran.
- `/stabilisation-mouvement` : contrôle image par image (toujours à la fin de chaque scène).
- 3D : `@remotion/three` (règles dans `remotion-markup/3d.md`).
- **Style Animation 3D** (notre style) : suivre /animation-3d. Le storyboard = la liste des scènes (`montage`, `tunnel`, `cartes`, `compteur`, `notifications`, `fin`) et leurs transitions (`flash`, `ciseaux`, `vhs`, `coupe`). On écrit seulement un thème dans `src/<Nom>.tsx`, **sans recopier le code** des effets. Pour un effet qui n'existe pas encore : /nouvel-effet.
Demander : « On valide ce storyboard ? » (Valider / Modifier).

## Étape 3 - Aperçu du style
Avant le rendu vidéo, faire 3 à 5 images fixes (`npx remotion still ... --scale=0.5`), les assembler en une planche (ffmpeg `hstack` ou `tile`) et l'envoyer à l'utilisateur. Demander si le style lui plaît.

## Étape 4 - Scène par scène
Pour chaque scène : la coder, la rendre (rendu court avec `--frames`), contrôler avec `/stabilisation-mouvement`, envoyer l'aperçu, puis demander « Scène suivante » ou « Je corrige ».

## Étape 5 - Rendu final « extra clair »
- Image : `Config.setVideoImageFormat("png")` ou `--image-format=png`, et `--crf=12` (h264).
- Résolution : 1920x1080 à 60 i/s par défaut ; en 4K, ajouter `--scale=2` (3840x2160).
- Vérifier : aucune image figée (ffmpeg `mpdecimate`), durée exacte, résolution.
- Envoyer la vidéo, puis faire un commit et un push sur la branche de travail.

## Règles
- Pas de mouvement linéaire, aucune image figée, toutes les animations pilotées par `useCurrentFrame()`.
- Les logos de marques réelles : seulement pour des essais personnels. Le préciser à l'utilisateur, et ne pas présenter la vidéo comme une pub officielle.
- Chaque vidéo a son propre fichier dans `src/` et sa propre composition dans `src/Root.tsx`.
