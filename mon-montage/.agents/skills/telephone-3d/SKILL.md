---
name: telephone-3d
description: Un téléphone 3D au bout d'un tunnel : la caméra freine devant, puis plonge dans l'écran jusque dans le symbole blanc du logo. À utiliser quand un prompt cite /telephone-3d ou veut « entrer dans le téléphone ».
---

# Passage dans le téléphone 3D
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composants : `Telephone3D` et `textureEcranTelephone` (`Tunnel3D.tsx`). Utilisé par la scène `tunnel` (option `telephone`, activée par défaut).

- Corps : `RoundedBox` 3,4 × 7 × 0,34, matière sombre métallisée avec clearcoat.
- Écran : plan 3,1 × 6,7 avec une texture canvas : fond couleur de marque + symbole du logo en blanc au centre (`dessinerLogo2D`).
- Trajet de la caméra : arrive à 9 unités du téléphone à (durée − 70/415), puis plonge jusqu'à 0,38 unité devant l'écran : le symbole blanc remplit l'image.
- Enchaîner avec `transition: "coupe"` vers la scène `fin`, qui commence par un flash blanc qui se dissipe : on « sort » du symbole du logo.
- Ailleurs : poser `<Telephone3D ecran={texture} />` dans n'importe quelle scène `ThreeCanvas`.
