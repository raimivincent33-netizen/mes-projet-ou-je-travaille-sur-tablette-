---
name: texte-clavier
description: Fin de vidéo : recul de caméra sur le logo 3D brillant, phrase tapée au clavier avec un curseur qui clignote, et mini timeline qui se remplit jusqu'au timecode final. À utiliser pour une fin de pub, ou quand un prompt cite /texte-clavier.
---

# Logo 3D + texte tapé au clavier
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composants : `FinLogoClavier` (scène `effet: "fin"`), `TexteClavier`, `MiniTimeline` (`FinLogoClavier.tsx`), `Logo3D` (`Logo3D.tsx`).

## Ce qui se passe
- 0 → 8 % : flash blanc qui se dissipe (on sort du logo).
- 2 → 33 % : la caméra recule (z 8,75 → 0, courbe FOUET), le logo tourne de 0,6 rad à presque face, puis flotte (sinus).
- 34 → 58 % : la phrase se tape lettre par lettre ; le `motCle` est en couleur de marque ; curseur rectangulaire qui clignote une fois la phrase finie.
- 51 → 61 % : la mini timeline monte ; 58 → 99 % : elle se remplit jusqu'au timecode total de la vidéo.

## Réglages
- Thème : `phrase`, `motCle`, `logo`, `couleur`.
- `Logo3D` : corps `carre-arrondi` / `rond` / `carre`, symbole `play` / `eclair` / `etoile` / `coeur` / `lettre`, ou une image PNG de `public/`.
- `TexteClavier` seul : `tape` de 0 à 1, à piloter avec `anim()`.
