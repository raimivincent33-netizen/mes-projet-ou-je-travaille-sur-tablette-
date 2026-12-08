---
name: vitesse-fouets
description: Transitions « coup de fouet » : un départ ou une arrivée très rapide en speed ramp, avec flou de mouvement. À utiliser pour une sortie rapide de scène, des objets qui arrivent vite, ou quand un prompt cite /vitesse-fouets.
---

# Vitesse en coup de fouet (speed ramp)

## Principe
Le mouvement accélère brutalement, puis freine fort (ou l'inverse). Le flou de mouvement suit la vitesse.

## Recette
```tsx
const whipIn = Easing.bezier(0.16, 1, 0.3, 1);   // arrive vite, freine fort
const whipOut = Easing.bezier(0.7, 0, 0.84, 0);  // démarre doucement, part très vite
// Flou proportionnel à la vitesse : on compare la position à l'image précédente.
const pos = (f: number) => interpolate(f, [a, b], [from, to], { easing: whipIn, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const speed = Math.abs(pos(frame) - pos(frame - 1));
const blur = Math.min(24, speed * 0.12);
style={{ transform: `translateX(${pos(frame)}px)`, filter: `blur(${blur}px)` }}
```
- Une sortie de scène en fouet dure 10 à 16 images à 60 i/s.
- La scène suivante commence pendant les 4 dernières images de la sortie, pour qu'il n'y ait pas de trou noir.
