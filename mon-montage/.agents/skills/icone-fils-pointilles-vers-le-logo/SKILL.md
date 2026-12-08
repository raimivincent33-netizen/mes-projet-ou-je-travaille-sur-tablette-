---
name: icone-fils-pointilles-vers-le-logo
description: Relier des icônes à un logo par des fils en pointillés qui se dessinent un par un jusqu'à toucher le logo. À utiliser pour montrer des éléments qui convergent vers une marque, ou quand un prompt cite /icone-fils-pointilles-vers-le-logo.
---

# Fils en pointillés vers le logo

## Recette
- Chaque fil est une courbe de Bézier SVG (`C`) qui part de l'icône et arrive au bord du logo.
- Le fil est en pointillés (`strokeDasharray="2 10"`, `strokeLinecap="round"`) et il se **dessine progressivement** grâce à un masque :
```tsx
<mask id={`m${i}`}><path d={d} stroke="white" strokeWidth={10} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} /></mask>
<path d={d} mask={`url(#m${i})`} stroke={color} strokeWidth={4} strokeDasharray="2 12" strokeLinecap="round" fill="none" />
```
- Les fils partent **un par un**, décalés de 6 à 10 images, avec une courbe fluide (/mouvement-fluide).
- Quand un fil touche le logo : petite pulsation du logo (scale 1 → 1,06 → 1) et un point lumineux au point de contact.
- Option : un petit point brillant parcourt chaque fil une fois qu'il est dessiné.
