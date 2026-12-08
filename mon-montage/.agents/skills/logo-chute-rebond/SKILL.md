---
name: logo-chute-rebond
description: Faire tomber un logo (ou un objet) du haut de l'écran pour qu'il se pose avec un petit rebond. À utiliser quand un prompt dit « le logo tombe », « se pose avec un rebond », ou cite /logo-chute-rebond.
---

# Logo qui tombe et rebondit

Le logo part au-dessus du cadre, tombe vite (accélération), touche sa position finale, rebondit une fois légèrement puis se stabilise.

## Règles
- Utiliser `spring()` de Remotion, jamais une interpolation linéaire.
- Réglage de base : `config: { damping: 11, stiffness: 140, mass: 0.9 }`. Le rebond doit dépasser de 3 à 6 % au maximum : c'est un *petit* rebond.
- Départ : au moins une hauteur d'écran au-dessus (`y = -height * 0.7` ou plus), pour que le logo n'apparaisse jamais déjà dans le cadre.
- Écrasement au contact : pendant les 4 à 6 images qui suivent l'impact, `scaleY` descend vers 0,92 et `scaleX` monte vers 1,06, puis tout revient à 1. Ça donne du poids.
- Ajouter un léger flou de mouvement vertical pendant la chute (voir /vitesse-fouets).

## Code de référence
```tsx
const s = spring({ frame, fps, config: { damping: 11, stiffness: 140, mass: 0.9 } });
const y = interpolate(s, [0, 1], [-height * 0.8, 0]);
const impact = frame - IMPACT_FRAME; // image où s passe 1 la première fois
const squash = impact >= 0 && impact < 8 ? Math.sin((impact / 8) * Math.PI) : 0;
const scaleX = 1 + squash * 0.06, scaleY = 1 - squash * 0.08;
```
