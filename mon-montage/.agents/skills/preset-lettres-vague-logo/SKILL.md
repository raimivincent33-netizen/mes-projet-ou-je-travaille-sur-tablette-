---
name: preset-lettres-vague-logo
description: Écrire une phrase lettre par lettre en vague, puis poser des mots autour du logo. À utiliser pour un slogan animé lettre à lettre, ou quand un prompt cite /preset-lettres-vague-logo.
---

# Lettres en vague autour du logo

## Recette
- Découper la phrase en lettres (garder les espaces en largeur fixe).
- Chaque lettre arrive avec un `spring` (damping 12) décalé de 2 à 3 images par rapport à la précédente : elle monte de 50 px, passe d'une échelle de 0,6 à 1 et d'une opacité de 0 à 1.
- Une fois posées, les lettres gardent une petite ondulation : `y += Math.sin(frame / 8 - i * 0.5) * 6` qui s'amortit en 1 s, pour que rien ne reste figé.
- Les mots secondaires (« et », « c'est parti ») se posent ensuite autour du logo, chacun avec un spring venant d'une direction différente.
- Fin de séquence possible : le cercle du logo grandit (`scale` jusqu'à remplir l'écran, en `Easing.bezier(0.7, 0, 0.2, 1)`) pour faire la transition vers la scène suivante.
