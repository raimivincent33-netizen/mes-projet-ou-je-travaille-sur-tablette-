---
name: coupe-ciseaux
description: Transition coupe-ciseaux : un trait blanc et des ciseaux coupent l'image en diagonale, puis les deux moitiés glissent chacune de leur côté et révèlent la scène suivante. À utiliser entre deux scènes, ou quand un prompt cite /coupe-ciseaux.
---

# Coupe-ciseaux
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Dans `Transitions.tsx` (`Sortie`, type `"ciseaux"`). Dans une liste de scènes : `transition: "ciseaux"` sur la scène qui part.

- Durée : 0,7 s, et la scène suivante **commence 0,7 s plus tôt, dessous** (chevauchement automatique dans `planifier`).
- 0 → 40 % : le trait de coupe se dessine de (0 ; 70 % H) à (W ; 30 % H), les ciseaux au bout.
- 38 → 100 % : la scène qui part est rendue deux fois avec `clipPath` (moitié haute, moitié basse) ; chaque moitié s'éloigne le long de la normale du trait (`Easing.in(cubic)`) en tournant de 4°.
- Attention : la scène est rendue deux fois pendant la coupe (plus lent si elle est en 3D).
