# Catalogue de styles

Chaque style donne : couleurs, police, rythme, transitions, fond, et les skills qui lui vont le mieux.
Pour **Au hasard**, tirer un style avec `random()`. Pour **Mélange**, prendre les couleurs d'un style et les mouvements d'un autre.

## 1. Motion pub (style du tutoriel)
- Fond noir avec une lueur au centre, une couleur de marque vive.
- Police : Inter ExtraBold, gros titres.
- Rythme : nerveux, scènes de 2 à 3 s, sorties en coup de fouet.
- Skills : tous, surtout /vitesse-fouets, /logo-chute-rebond, /preset-mot-qui-arrive v2.

## 2. Néon nuit
- Fond bleu nuit (#05010f), néons rose (#ff2bd6), cyan (#00f0ff), violet (#7b2ff7). Halos lumineux (text-shadow, drop-shadow).
- Police : Inter Display Black, lettres espacées.
- Rythme : moyen, clignotements de néon à l'allumage, glitch léger en transition.
- Skills : /preset-lettres-vague-logo, /mouvement-fluide.

## 3. Pop coloré
- Fonds unis qui changent à chaque scène (jaune #ffd60a, rose #ff3d9a, bleu #3a86ff, vert #06d6a0), formes rondes qui rebondissent.
- Police : Inter Black, très grosse.
- Rythme : joyeux, beaucoup de rebonds et d'échelles qui dépassent (springs peu amortis).
- Skills : /logo-chute-rebond, /preset-mot-qui-arrive v1.

## 4. Minimal chic
- Fond blanc cassé (#f5f3ef) ou noir pur, une seule couleur d'accent, beaucoup d'espace vide.
- Police : Inter Light et Inter SemiBold, petits textes alignés.
- Rythme : calme, fondus et glissements lents, aucune secousse.
- Skills : /mouvement-fluide, /stabilisation-mouvement.

## 5. 3D brillant
- Objets 3D (@remotion/three) en matière brillante (meshPhysicalMaterial, clearcoat), lumières colorées, caméra qui tourne autour.
- Police : Inter ExtraBold en surimpression.
- Rythme : moyen, mouvements de caméra continus.
- Skills : /mouvement-fluide, /vitesse-fouets pour les entrées.

## 6. Glitch tech
- Fond noir, vert terminal (#00ff88) ou rouge, décalages RGB, lignes de balayage, textes qui se « décodent ».
- Police : JetBrains Mono.
- Rythme : très nerveux, coupes sèches et flashs.
- Skills : /vitesse-fouets.

## Styles inventés
(Ajouter ici chaque nouveau style créé avec l'utilisateur, avec le même format.)

## 7. Animation 3D (notre style) - skill /animation-3d
- Fond noir, **une** couleur de marque (tête de lecture, titres, mot clé, logo 3D), une couleur d'accent (ondes, images-clés).
- Police : Inter Black / ExtraBold ; timecodes en JetBrains Mono.
- Univers : un logiciel de montage vidéo qui prend vie, puis on plonge dedans en 3D.
- Scènes au choix et dans l'ordre voulu : `montage`, `tunnel` (+ téléphone + mots qui traversent), `cartes`, `compteur`, `notifications`, `fin` (logo 3D + texte tapé), `particules` (logo en particules).
- Transitions : flash blanc, coupe-ciseaux, rembobinage VHS, globe 3D, coupe franche.
- Choix libre des scènes et transitions : regarder `animation-3d/historique.md` pour ne pas refaire la même vidéo.
- Rythme : dynamique, accélérations franches, aucune image figée.
- Réglable sans toucher au code : couleurs, textes, logo (forme ou image), durée totale, format horizontal / vertical / carré.
- Code prêt : `src/styles/animation-3d/` (exemple : `src/PulseGym.tsx`).
- Skills : /animation-3d (chef d'orchestre), /table-de-montage, /plongee-dans-ecran, /tunnel-3d, /mots-qui-traversent, /telephone-3d, /texte-clavier, /compteur-qui-grimpe, /pluie-de-notifications, /cartes-qui-se-retournent, /coupe-ciseaux, /rembobinage-vhs, /curseur-qui-clique, /transition-globe, /logo-en-particules ; pour inventer un effet : /nouvel-effet.
