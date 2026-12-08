---
name: preset-mot-qui-arrive
description: Faire arriver un titre mot par mot. Variante 1 : tous les mots montent du bas. Variante 2 : le premier mot arrive par la gauche et le suivant par la droite, ils se rejoignent. À utiliser pour un titre qui « vient s'afficher », ou quand un prompt cite /preset-mot-qui-arrive.
---

# Mots qui arrivent

## Variante 1 (par le bas)
Chaque mot monte de 60 à 80 px avec un fondu, décalé de 4 à 6 images par rapport au mot précédent.

## Variante 2 (par la gauche et par la droite)
- Les mots de la première moitié partent de la gauche, hors du cadre. Ceux de la seconde moitié partent de la droite.
- Ils se rejoignent à leur place finale avec une courbe « speed ramp » : très rapide au départ, très lent à l'arrivée (`Easing.bezier(0.16, 1, 0.3, 1)`), sur 18 à 26 images à 60 i/s.
- Flou de mouvement horizontal proportionnel à la vitesse (voir /vitesse-fouets), qui revient à 0 à l'arrivée.
- La ponctuation (le point final) peut prendre la couleur de la marque.

## Règles
- Jamais de mouvement linéaire.
- Les mots ne se chevauchent jamais à l'arrivée : leur place finale est calculée avant d'animer.
