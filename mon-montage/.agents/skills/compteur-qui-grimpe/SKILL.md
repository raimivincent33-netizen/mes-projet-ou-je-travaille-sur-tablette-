---
name: compteur-qui-grimpe
description: Un gros chiffre qui grimpe (abonnés, membres, ventes, vues) pendant qu'une courbe d'animation se dessine avec ses images-clés, puis claque avec des étincelles. À utiliser pour montrer un résultat chiffré, ou quand un prompt cite /compteur-qui-grimpe.
---

# Compteur qui grimpe
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `CompteurQuiGrimpe` (`CompteurQuiGrimpe.tsx`), scène `effet: "compteur"`.

- Le chiffre suit la même courbe que celle dessinée dans l'éditeur (FLUIDE) : ce qu'on voit sur le graphe = ce que fait le chiffre.
- 12 → 80 % : la tête de lecture traverse le graphe ; la courbe se dessine avec un remplissage ; les images-clés (losanges) s'allument en `couleur2` quand on les passe.
- 80 → 92 % : le chiffre « claque » (grossit de 12 %, lueur plus forte) et 10 étincelles partent.
- Toute la scène pousse doucement (zoom 1 → 1,06) : jamais d'image figée.
- Thème : `compteur: { de, a, suffixe, label }` ; les nombres sont écrits avec des espaces (`formatNombre`).
- Durée conseillée : 1,8 à 3 s.
