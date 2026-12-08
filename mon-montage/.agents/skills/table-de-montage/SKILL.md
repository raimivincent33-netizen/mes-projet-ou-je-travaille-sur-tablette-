---
name: table-de-montage
description: Un logiciel de montage animé : clips qui volent du panneau Médias vers la timeline, se posent avec écrasement et flash de coupe, ondes sonores qui réagissent à la tête de lecture, aperçu qui change à chaque coupe, titre posé sur la piste V2. À utiliser quand un prompt cite /table-de-montage ou veut montrer « un montage qui se fait ».
---

# Table de montage
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `TableDeMontage` (`TableDeMontage.tsx`), scène `effet: "montage"`.

## Ce qui se passe (repères en fraction de la scène)
- 6 %→48 % : 5 clips partent des Médias l'un après l'autre (arc vers le haut, courbe FOUET), se posent sur V1 : écrasement vertical (scaleY 0,82) + trait blanc de coupe qui disparaît.
- Sous chaque clip posé : une onde sonore (barres `random()`) qui grandit près de la tête de lecture.
- 11 %→87 % : la tête de lecture avance ; l'aperçu affiche le clip sous la tête (léger zoom) et flashe en blanc à chaque coupe.
- 48 %→56 % : le clip titre tombe sur V2 ; le titre glisse dans l'aperçu.
- 82 %→100 % : plongée dans l'écran d'aperçu (/plongee-dans-ecran).
- Inspecteur « Effets » (format horizontal) : curseurs qui bougent en sinus.

## Réglages
- Thème : `projet`, `clips` (les 5 premiers vont sur la timeline, 8 dans les Médias), `titre`, `couleur` (tête de lecture, titre), `couleur2` (ondes).
- Options : `plongee: false` (pas de plongée), `curseur: false` (pas de souris).
- Mises en page : horizontal (Médias | Aperçu | Effets + timeline), vertical (Aperçu, Médias, timeline, grosse barre de lecture), carré (Aperçu + timeline, clips qui tombent du haut).
- Durée conseillée : 2,5 à 3,5 s.
