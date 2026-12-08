# Mes projets sur tablette

## mon-montage : montage vidéo avec Claude Code + Remotion

Projet Remotion (vidéos créées avec du code React) avec les skills Remotion pour Claude Code.

- Mets tes fichiers (clips, images, musique) dans `mon-montage/public/`.
- Demande à Claude, en français, la vidéo que tu veux : « fais une vidéo verticale de 30 s avec mon clip, des sous-titres et une musique ».
- Aperçu : `cd mon-montage && npm run dev`
- Export MP4 : `cd mon-montage && npx remotion render <NomDeLaComposition>` (le fichier arrive dans `mon-montage/out/`).

Les skills sont dans `mon-montage/.agents/skills` (liés à `.claude/skills`).
