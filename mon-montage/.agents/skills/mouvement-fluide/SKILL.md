---
name: mouvement-fluide
description: Rendre tous les mouvements fluides : courbes d'accélération, zooms et dézooms doux, aucun départ ni arrêt sec. À utiliser pour tout mouvement de caméra, zoom ou déplacement, ou quand un prompt cite /mouvement-fluide.
---

# Mouvement fluide

## Règles
- Aucun `interpolate` linéaire pour un déplacement : toujours un `easing`.
  - Déplacement normal : `Easing.bezier(0.65, 0, 0.35, 1)` (entrée et sortie douces).
  - Arrivée : `Easing.bezier(0.16, 1, 0.3, 1)`.
  - Départ : `Easing.bezier(0.7, 0, 0.84, 0)`.
- Zoom ou dézoom de caméra : animer `scale` **et** le point visé (`translateX/Y`) ensemble, avec la même courbe, pour que le cadre glisse sans à-coup.
- Enchaîner les mouvements sans pause figée : un mouvement commence avant que le précédent soit tout à fait fini (chevauchement de 3 à 6 images).
- Une caméra qui « avance doucement » : `scale` passe de 1 à 1,05–1,10 sur toute la scène.
- Rendre à 60 images par seconde dès qu'il y a beaucoup de mouvement.
