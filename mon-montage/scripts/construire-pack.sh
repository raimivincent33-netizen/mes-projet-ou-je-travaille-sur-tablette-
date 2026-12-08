#!/usr/bin/env bash
# Construit le pack à vendre « Bibliotheque-Animation-3D » (dossier + zip) dans out/.
# Contient SEULEMENT nos skills (pas les skills Remotion officiels ni ceux inspirés du tutoriel).
set -euo pipefail
cd "$(dirname "$0")/.."
NOM=Bibliotheque-Animation-3D
DEST=out/$NOM
rm -rf "$DEST" "out/$NOM.zip"
mkdir -p "$DEST/skills" "$DEST/code" "$DEST/exemples"
SKILLS="animation-3d nouvel-effet table-de-montage plongee-dans-ecran tunnel-3d mots-qui-traversent telephone-3d texte-clavier compteur-qui-grimpe pluie-de-notifications cartes-qui-se-retournent logo-en-particules curseur-qui-clique coupe-ciseaux rembobinage-vhs transition-globe"
for s in $SKILLS; do cp -r ".agents/skills/$s" "$DEST/skills/"; done
# L'historique est propre à chaque client : on le remet à zéro.
cat > "$DEST/skills/animation-3d/historique.md" <<'H'
# Historique des vidéos faites dans le style « Animation 3D »

À mettre à jour à chaque nouvelle vidéo (une ligne). Sert à ne pas refaire toujours les mêmes effets.

| Vidéo | Scènes | Transitions | Options |
|---|---|---|---|
H
cp -r src/styles/animation-3d "$DEST/code/"
cp src/PulseGym.tsx "$DEST/exemples/SalleDeSport.tsx"
sed -i 's#"./styles/animation-3d"#"../styles/animation-3d"#' "$DEST/exemples/SalleDeSport.tsx"
cp pack-modele/exemples/*.tsx "$DEST/exemples/"
cp pack-modele/LISEZMOI.md pack-modele/AGENTS.md pack-modele/installer.sh "$DEST/"
chmod +x "$DEST/installer.sh"
# Les skills parlent des fichiers de notre projet : on les adapte au pack.
sed -i 's#(modèle : `src/PulseGym.tsx`)#(modèles : `src/exemples/`)#' "$DEST/skills/animation-3d/SKILL.md"
sed -i '/composition `Animation3D-Demo`/d' "$DEST/skills/animation-3d/SKILL.md"
sed -i 's#L.ajouter à la composition `Animation3D-Demo`, faire 3 stills (`npx remotion still Animation3D-Demo#Créer une composition d’essai avec cet effet, faire 3 stills (`npx remotion still <Essai>#' "$DEST/skills/nouvel-effet/SKILL.md"
# Le pack est autonome : pas de renvoi vers des skills qui n'y sont pas.
CONTROLE='contrôle image par image (ffmpeg -vf mpdecimate -loglevel debug : aucune image figée hors flash blanc)'
sed -i "s#/stabilisation-mouvement (ffmpeg \`mpdecimate\`)#$CONTROLE#; s#/stabilisation-mouvement#$CONTROLE#" "$DEST"/skills/*/SKILL.md
sed -i 's# (étape 5 de /creer-video)# en PNG avec --image-format=png --crf=12 (ajouter --scale=2 pour la 4K)#' "$DEST/skills/animation-3d/SKILL.md"
sed -i 's# et à la fiche du style dans `creer-video/styles.md`##' "$DEST/skills/nouvel-effet/SKILL.md"
(cd out && zip -qr "$NOM.zip" "$NOM")
echo "Pack prêt : out/$NOM.zip"
