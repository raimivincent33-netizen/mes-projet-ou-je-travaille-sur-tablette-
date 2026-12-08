---
name: rembobinage-vhs
description: Transition rembobinage VHS : la scène repart très vite en arrière, avec lignes de balayage, bande de bruit, décalage de couleurs, « ◀◀ REMBOBINE » et un timecode qui défile à l'envers. À utiliser pour un effet rétro, un « retour en arrière », ou quand un prompt cite /rembobinage-vhs.
---

# Rembobinage VHS
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Dans `Transitions.tsx` (`Sortie`, type `"vhs"`). Dans une liste de scènes : `transition: "vhs"`.

- Durée : 0,8 s, à la fin de la scène qui part (pas de chevauchement).
- La scène est rejouée à l'envers avec `<Freeze frame={image}>` : l'image recule de plus en plus vite (`Easing.in(quad)`), jusqu'à 6 fois la durée de la transition. Ce n'est jamais une image figée : elle change à chaque image.
- Habillage : contraste et saturation forcés, tremblement horizontal + `skewX`, deux voiles rose et cyan décalés (`mixBlendMode: screen`), lignes de balayage (`repeating-linear-gradient`), bande de bruit qui défile, traits blancs aléatoires (`random()` avec l'image en graine).
- Textes : « ◀◀ REMBOBINE » en haut à gauche, timecode qui recule en bas à droite (contour rose/cyan).
