---
name: tunnel-3d
description: Vol dans un tunnel 3D en spirale de miniatures (textures dessinées sur canvas), avec brouillard de profondeur et accélération. À utiliser quand un prompt cite /tunnel-3d, parle de « tunnel », de « vol à travers des vidéos » ou d'un mur de contenus en 3D.
---

# Tunnel 3D de miniatures
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `Tunnel3D` (`Tunnel3D.tsx`), scène `effet: "tunnel"`.

## Recette
- 30 anneaux × 9 miniatures (plans 1,9 × 1,07), rayon 3,4 à 4, écart 2,6 ; chaque anneau tourne de 0,33 rad de plus (spirale) et tout le tunnel tourne doucement.
- Miniatures : `textureMiniature(theme, i)` dessine sur un canvas le dégradé du clip, deux ronds, le nom, une durée et une barre de progression en couleur de marque.
- `fog` couleur du fond (6 → 34) + vignette radiale : profondeur.
- Le groupe avance vers la caméra (courbe en S) : ça accélère, puis freine devant le téléphone, puis plonge dedans.
- `meshBasicMaterial` + `toneMapped={false}` : couleurs franches sans dépendre des lumières.
- La scène commence en sortant d'un flash blanc.

## Réglages
- Thème : `clips`, `couleur` (lumière, barres), `fond`.
- Options : `telephone: false` (le tunnel finit dans un flash blanc), `mots: [...]` ou `[]`.
- Durée conseillée : 2,4 à 4 s. Marche en horizontal, vertical et carré (la caméra 3D s'adapte).
