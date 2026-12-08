---
name: mots-qui-traversent
description: Des mots qui foncent vers la caméra et la traversent (ils grossissent de plus en plus vite, se floutent et disparaissent). À utiliser pour une liste de mots percutants par-dessus une scène, ou quand un prompt cite /mots-qui-traversent.
---

# Mots qui traversent la caméra
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `MotsQuiTraversent` (`MotsQuiTraversent.tsx`), utilisable par-dessus n'importe quelle scène.

```tsx
<MotsQuiTraversent mots={["Cardio.", "Muscu.", "Toi."]} debut={30} fin={200} couleur={theme.couleur} police={theme.police} />
```
- Les mots sont répartis régulièrement entre `debut` et `fin`. Vie de chaque mot : 0,77 s maximum.
- Échelle 0,25 → 9 en `Easing.in(cubic)` : lent au loin, puis fonce. Opacité 0 → 1 → 1 → 0.
- Flou proportionnel à l'échelle (au-delà de 3) : sensation de vitesse.
- Le dernier mot prend la couleur de marque, avec un contour sombre pour rester lisible.
- Mettre un point à la fin de chaque mot : effet « affirmation ».
