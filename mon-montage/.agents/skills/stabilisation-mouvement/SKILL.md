---
name: stabilisation-mouvement
description: Vérifier et corriger un rendu image par image : aucune image figée, aucun tremblement, aucun saut. À utiliser après chaque rendu de scène, ou quand un prompt cite /stabilisation-mouvement.
---

# Stabilisation du mouvement

À faire **après chaque scène rendue**, avant de passer à la suivante.

## Contrôles
1. **Aucune image figée** : mesurer la différence entre chaque image et la suivante (par exemple avec ffmpeg et `mpdecimate`, ou en comparant les images exportées). Sauf pause voulue, chaque image doit bouger un peu. Ajouter au besoin une légère dérive de caméra (scale +0,5 % par seconde).
2. **Aucun tremblement** : pas de valeurs arrondies qui sautent d'un pixel à l'autre sur un mouvement lent. Ne pas arrondir les positions et utiliser `transform` (pas `left`/`top`).
3. **Aucun saut entre les scènes** : la dernière image d'une scène et la première de la suivante doivent se raccorder (même position, ou une transition rapide avec flou).
4. Vérifier visuellement 4 à 6 images clés de la scène avec `npx remotion still`.

## Rapport
Indiquer pour chaque scène : durée, nombre d'images, résultat des contrôles (« 0 image figée, 0 tremblement »), et ce qui a été corrigé.
