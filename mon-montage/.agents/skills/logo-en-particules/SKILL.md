---
name: logo-en-particules
description: Des milliers de particules 3D lumineuses tournent en galaxie, sont aspirées en tourbillon pour dessiner le logo (avec ses vraies couleurs, même depuis une image PNG), le logo explose avec une onde de choc, puis les particules se reforment en tourbillon pour écrire le nom. À utiliser pour une révélation de logo spectaculaire, une intro ou une fin, ou quand un prompt cite /logo-en-particules.
---

# Logo en particules
Fait partie du style /animation-3d. Code : `src/styles/animation-3d/ParticulesLogo.tsx`, scène `effet: "particules"`.

## Ce qui se passe (repères en fraction de la scène)
- 0 → 30 % : galaxie à 3 bras ; chaque particule part avec un retard au hasard et rejoint sa place dans le logo **en tourbillon** (rotation qui diminue jusqu'à 0, courbe FLUIDE).
- 30 → 54 % : le logo est formé ; il respire (sinus) et tourne un peu en 3D.
- 54 → 64 % : **explosion** vers l'extérieur et vers la caméra (`Easing.out(cubic)`), éclair blanc + onde de choc en couleur de marque.
- 60 → 88 % : les particules se reforment en tourbillon et **écrivent le nom** (blanc, couleur de marque, accent), puis une vague de lumière traverse le texte.

## Comment ça marche
- Le logo est dessiné sur un canvas 2D (forme du thème, ou image PNG de `public/`), puis on lit ses pixels : chaque pixel coloré devient une cible avec sa couleur.
- Le nom est écrit sur un autre canvas et lu de la même façon (sur 2 lignes en vertical s'il contient un espace).
- Un seul `THREE.Points` (9 000 points) ; les positions et couleurs sont recalculées à chaque image à partir de `useCurrentFrame()` (aucune simulation qui dépend de l'image précédente : rendu stable).
- Points ronds (texture canvas dégradée) en mélange additif : effet lumineux.

## Réglages
- Thème : `logo` (forme ou image), `couleur`, `couleur2`, `marque`, `fond`.
- Options : `texte` (par défaut le nom de la marque), `nombre` (particules, 9 000 par défaut ; moins = rendu plus rapide).
- Durée conseillée : 3,5 à 5 s. Marche en horizontal, vertical et carré.
- Après le rendu : /stabilisation-mouvement (une ou deux images très proches au moment où le logo respire, c'est normal).
