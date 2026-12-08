---
name: transition-globe
description: Transition globe 3D avec rebond - un globe à points tombe au centre et rebondit, des villes s'allument et se relient par des arcs, puis il grossit et un trou rond s'ouvre sur la scène suivante. À utiliser pour parler de clients, magasins ou présence dans plusieurs pays, ou quand un prompt cite /transition-globe.
---

# Transition « Globe 3D »
Fait partie du style /animation-3d. Code : `src/styles/animation-3d/TransitionGlobe.tsx` (`SortieGlobe`), branché dans `Transitions.tsx`.
Dans une liste de scènes : `transition: "globe"` sur la scène qui part. Premier effet inventé avec /nouvel-effet.

## Ce qui se passe (durée 1,3 s, la scène suivante joue déjà dessous)
- 0 → 30 % : le globe tombe du haut et **rebondit** (`spring`, amorti 9), avec un petit écrasement ; la scène derrière s'assombrit.
- 28 → 60 % : il tourne ; la 1re ville arrive face caméra ; chaque ville **pop** (spring peu amorti) avec une onde ; des arcs partent de la 1re ville vers les autres.
- 62 → 100 % : il grossit (×4,5) et s'efface, pendant qu'un **trou rond** s'ouvre au centre de la scène qui part (`maskImage` radial, spring) : on voit la scène suivante.

## Réglages
- Thème : `couleur` (points des continents, halo), `couleur2` (villes, arcs), `villes: [{ nom, lat, lon }]` (la 1re est le centre ; par défaut Paris, New York, Dakar, Tokyo, São Paulo).
- Taille du globe : 55 % du petit côté de l'image, dans les 3 formats.
- Planète dessinée sur canvas (points + grille), aucune image externe.
- Attention : le trou s'ouvre toujours au centre de l'écran.
