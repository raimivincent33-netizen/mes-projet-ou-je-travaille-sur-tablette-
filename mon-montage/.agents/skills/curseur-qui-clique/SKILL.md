---
name: curseur-qui-clique
description: Un curseur de souris qui glisse d'un point à l'autre en petit arc et clique (il s'enfonce, une onde part). À utiliser pour guider l'œil dans une interface animée, ou quand un prompt cite /curseur-qui-clique.
---

# Curseur qui clique
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `CurseurQuiClique` (`CurseurQuiClique.tsx`). Activé par défaut dans `montage` (option `curseur`).

```tsx
<CurseurQuiClique points={[
  { x: 900, y: 600, t: 0, clic: false },
  { x: 140, y: 190, t: 12 },   // clique sur le premier clip
  { x: 260, y: 840, t: 30 },   // le dépose
]} />
```
- Points en pixels du plan, `t` en images, dans l'ordre du temps.
- Déplacement : courbe FLUIDE + arc (15 % de la distance, 120 px max) ; léger flottement permanent.
- Clic : la flèche s'enfonce (−15 % pendant 10 images) et une onde (anneau) grandit et s'efface en 24 images.
- Dans le montage : prend le premier clip, le dépose, touche le titre sur V2, puis clique sur l'aperçu juste avant la plongée.
