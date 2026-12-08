---
name: nouvel-effet
description: Inventer un nouvel effet dans le style /animation-3d et l'ajouter à la famille (code, scène, skill, catalogue). À utiliser quand l'utilisateur veut « ajouter mon propre effet », « personnaliser le style », ou cite /nouvel-effet.
---

# Ajouter son propre effet au style « Animation 3D »

## 1. Questions (AskUserQuestion, courtes)
- Que voit-on ? (une phrase) — Est-ce une **scène** (elle occupe l'écran) ou une **transition** (entre deux scènes) ?
- Ambiance du mouvement : fluide, coup de fouet, rebond ? 2D ou 3D ?
- Quels réglages du thème il doit utiliser (couleur, textes, logo, clips) ? Faut-il un nouveau champ dans `Theme` ?

## 2. Coder une scène
- Nouveau fichier `src/styles/animation-3d/<NomEffet>.tsx`, composant `React.FC<EffetProps>` (`duree`, `theme`, `totalSecondes`, `options`).
- 2D : dessiner dans `<Plan>` avec une mise en page `Record<Orientation, ...>` (horizontal 1920×1080, vertical 1080×1920, carré 1080×1080), comme `CompteurQuiGrimpe.tsx`.
- 3D : `ThreeCanvas` avec `width`/`height` de `useVideoConfig()`, textures sur canvas si besoin (comme `Tunnel3D.tsx`).
- Temps toujours en **fraction de `duree`** (`anim(f, [duree * 0.1, duree * 0.4], ...)`), oscillations en secondes (`f / fps`).
- Courbes `FLUIDE`, `FOUET`, `PLONGEE` ; texte sur la couleur de marque avec `encre()`.
- Ajouter le composant à `EFFETS` dans `Animation3D.tsx` et l'exporter dans `index.ts`.

## 2 bis. Coder une transition
- Ajouter le type dans `TypeTransition`, sa durée dans `DUREE_TRANSITION`, s'il chevauche dans `CHEVAUCHE`, et son rendu dans `Sortie` (`Transitions.tsx`).

## 3. Tester
- L'ajouter à la composition `Animation3D-Demo`, faire 3 stills (`npx remotion still Animation3D-Demo ... --frame=N --scale=0.4`) dans les 3 formats si possible, envoyer la planche.
- Rendu court, puis /stabilisation-mouvement.

## 4. Ranger
- Écrire `.agents/skills/<nom-effet>/SKILL.md` (même format que /compteur-qui-grimpe : ce qui se passe, réglages, durée conseillée).
- Ajouter une ligne au tableau de /animation-3d et à la fiche du style dans `creer-video/styles.md`.
- Commit + push.
