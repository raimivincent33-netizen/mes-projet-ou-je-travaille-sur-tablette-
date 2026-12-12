# Voix africaines (français): échantillons

Générées avec VoxCPM2 (openbmb, Apache-2.0) en *voice design*: la voix est créée à partir d'une description, sans cloner personne.
Deux prises (a, b) par voix. Textes vérifiés mot à mot avec Whisper. Volume normalisé à -16 LUFS.

| # | Voix | Usage conseillé |
|---|------|-----------------|
| 1 | Présentatrice TV d'Afrique de l'Ouest, posée, autoritaire | JT, reportage, pub sérieuse |
| 2 | Femme malienne chaleureuse, conteuse | Storytelling, pub proche des gens |
| 3 | Homme malien, voix grave et calme | Narration, documentaire, conte |
| 4 | Animateur radio/TV, énergique | Pub dynamique, réseaux sociaux |

Régénérer: `python generer-voix.py <dossier_sortie> [nom_voix ...]` (descriptions et textes dans le script).
L'accent est approché par la description: pour un accent malien authentique, cloner un court enregistrement d'une personne malienne **qui a donné son accord**.
