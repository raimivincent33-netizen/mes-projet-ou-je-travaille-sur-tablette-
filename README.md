# Mes projets sur tablette

## mon-montage : montage vidéo avec Claude Code + Remotion

Projet Remotion (vidéos créées avec du code React) avec les skills Remotion pour Claude Code.

- Mets tes fichiers (clips, images, musique) dans `mon-montage/public/`.
- Demande à Claude, en français, la vidéo que tu veux : « fais une vidéo verticale de 30 s avec mon clip, des sous-titres et une musique ».
- Aperçu : `cd mon-montage && npm run dev`
- Export MP4 : `cd mon-montage && npx remotion render <NomDeLaComposition>` (le fichier arrive dans `mon-montage/out/`).

Les skills sont dans `mon-montage/.agents/skills` (liés à `.claude/skills`).

## Pub motion design de 15 s (méthode du tutoriel)

- Composition `SpotifyPub` dans `mon-montage/src/SpotifyPub.tsx` (1920x1080, 60 images/s), faite scène par scène.
- Skills de mouvement (écrits pour ce projet, dans `mon-montage/.agents/skills/`) :
  `/logo-chute-rebond`, `/preset-mot-qui-arrive`, `/mouvement-fluide`, `/stabilisation-mouvement`,
  `/vitesse-fouets`, `/icone-fils-pointilles-vers-le-logo`, `/preset-lettres-vague-logo`.
- Rendu : `cd mon-montage && npx remotion render SpotifyPub out/pub.mp4`
- Même style pour WhatsApp : composition `WhatsAppPub` (`mon-montage/src/WhatsAppPub.tsx`).

## Skills ajoutés depuis 4 vidéos TikTok (décembre 2026)

Tous dans `mon-montage/.agents/skills/`, chacun copié depuis son dépôt GitHub d'origine.

- **Code / Claude** : `ponytail` (+ ponytail-review, -audit, -debt, -gain, -help, -task-to-pr), `napkin`, `grill-me`, `caveman`, `find-skills`, `agent-browser`. Le plugin `claude-mem` est activé dans `.claude/settings.json`.
- **Design web** : `hallmark`, `web-design-guidelines`, `awesome-design-md`, `canvas-design`, `motion-dev-animations`.
- **Marketing** : `ai-seo`, `content-strategy`, `pricing` (seo-audit était déjà là via le plugin marketing).
- **Vidéo** : `video-lens`, `video-use`, HyperFrames (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `figma`, `slideshow`, `style-sampling`, `reverse-any-video`, `remotion-to-hyperframes`), `product-launch-motion`.
- **Motion graphics** (charlie947) : `brand-intake`, `launch-video`, `motion-effects`, `animated-chart`, `apple-launch-film`, `vox-explainer`, `title-sequence-3d`, `milestone-reveal`, `loop-cover`, `newsletter-promo`, `reel-export`, `reference-to-motion`, `motion-brief-writer`, `motion-prompt-writer`, `model-showdown`.
- **Motion graphics** (Barty-Bart) : `motion-broll`, `object-separation`, `sound-effects`, `explainer-default`, `explainer-engaging`, `explainer-high-energy`.
- **Claude Motion** : `motion-design`, `sound-design`, `review-loop`, `web-sims`.
- **Fondations motion design** : `animation-principles`, `motion-art-direction`, `shot-composition`, `color-motion`, `logo-animation`, `motion-background`, `beat-sync-editing`, `remotion-video`, `after-effects`.
- **Son** : `earshot`, `real-sound`.
