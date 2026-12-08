---
name: plongee-dans-ecran
description: La caméra plonge dans un écran (aperçu, téléphone, carte) jusqu'à le traverser dans un flash blanc. À utiliser pour passer d'une scène à la suivante « à travers » un écran, ou quand un prompt cite /plongee-dans-ecran.
---

# Plongée dans l'écran
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `PlongeeEcran` (`PlongeeEcran.tsx`).

```tsx
<PlongeeEcran cible={{ x, y, w, h }} debut={d} fin={d + 38} planW={plan.w} planH={plan.h}>
  {contenu}
</PlongeeEcran>
```
- `cible` : le rectangle de l'écran, en pixels du plan (voir `Plan.tsx`).
- Le contenu se recentre sur la cible et grossit jusqu'à la dépasser de 25 % (courbe PLONGEE : départ lent, milieu très rapide).
- Flash blanc sur les 37 % de fin. La scène suivante doit commencer en sortant du blanc (`EntreeFlash`, automatique après une transition `"flash"`).
- Durée : environ 0,6 s (38 images à 60 i/s).
- En 3D (téléphone) : même idée, la caméra s'arrête à ~0,4 unité de l'écran sur un symbole blanc (voir /telephone-3d).
