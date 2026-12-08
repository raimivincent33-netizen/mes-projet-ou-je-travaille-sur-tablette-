---
name: cartes-qui-se-retournent
description: Un mur de cartes-miniatures penché en 3D qui se retournent en vague ; leurs dos forment ensemble une grande affiche de la marque, puis les espaces se referment. À utiliser pour une révélation de marque ou de titre, ou quand un prompt cite /cartes-qui-se-retournent.
---

# Cartes 3D qui se retournent
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `CartesQuiSeRetournent` (`CartesQuiSeRetournent.tsx`), scène `effet: "cartes"`.

- Grille : 6 × 4 (horizontal), 3 × 7 (vertical), 4 × 4 (carré). CSS 3D : `perspective`, `preserve-3d`, `backfaceVisibility: hidden`.
- Recto : dégradé du clip + nom. Verso : un morceau de l'affiche (même grande image décalée de `-colonne × largeur`, `-ligne × hauteur`).
- Vague en diagonale : retard = (colonne + ligne), chaque carte se soulève (translateZ) pendant qu'elle tourne de 180°.
- Le mur se redresse pendant toute la scène (rotateX 24° → 0, rotateZ −8° → 0), puis les espaces 24 px → 0 : l'affiche est entière ; petite poussée finale.
- Thème : `marque` + `titre` sur l'affiche, `couleur` / `couleur2` pour son fond, `clips` pour les rectos.
- Durée conseillée : 2,5 à 3,5 s.
