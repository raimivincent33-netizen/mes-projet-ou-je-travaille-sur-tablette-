# Instructions pour l'assistant (Claude Code, Gemini CLI, Muse Code, Codex, Cursor...)

Ce projet fabrique des vidéos motion design 3D avec Remotion et la bibliothèque « Animation 3D ».

- Les skills sont dans `.agents/skills/` (copie identique dans `.claude/skills/`). Chaque dossier contient un `SKILL.md`.
- Pour toute demande de vidéo, de pub, d'intro ou d'animation : **lire d'abord `.agents/skills/animation-3d/SKILL.md`** et le suivre.
  Il dit quels autres skills lire selon les effets choisis.
- Pour inventer un nouvel effet : lire `.agents/skills/nouvel-effet/SKILL.md`.
- Le code des effets est dans `src/styles/animation-3d/`. Pour un nouveau sujet, ne jamais recopier ce code :
  écrire seulement un thème et une liste de scènes dans `src/<Nom>.tsx` (modèles dans `src/exemples/`).
- Commandes utiles : aperçu `npx remotion studio` ; image fixe `npx remotion still <Id> image.png --frame=N` ;
  vidéo `npx remotion render <Id> out/<Id>.mp4 --image-format=png --crf=12`.
- Parler à l'utilisateur simplement, poser des questions courtes avec des choix.
