---
name: pluie-de-notifications
description: Des notifications qui tombent du haut, rebondissent et s'empilent sur un écran verrouillé (grosse heure, taches de couleur floues). À utiliser pour montrer des réactions, des réservations, des messages, ou quand un prompt cite /pluie-de-notifications.
---

# Pluie de notifications
Fait partie du style /animation-3d. Code dans `src/styles/animation-3d/`. Composant : `PluieNotifications` (`PluieNotifications.tsx`), scène `effet: "notifications"`.

- Chaque notification arrive à son tour (de 10 % à 75 % de la scène), avec un `spring` (amorti 13) et une petite rotation qui se redresse.
- Chaque nouvelle pousse les anciennes vers le bas (somme des ressorts des suivantes) ; trop bas, elles s'effacent.
- Fond : deux taches floues (`couleur`, `couleur2`) qui bougent en sinus, heure qui avance d'une minute, léger dézoom.
- Icône : carré arrondi couleur de marque avec la première lettre de `marque` (texte en `encre()`).
- Thème : `notifications: [{ titre, texte }]` (4 à 6 conseillées), `marque`.
- Durée conseillée : 1,8 à 3 s.
