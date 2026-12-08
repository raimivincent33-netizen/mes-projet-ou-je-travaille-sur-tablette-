#!/usr/bin/env bash
# Installe la bibliothèque « Animation 3D » dans un projet Remotion.
# Usage : bash installer.sh /chemin/vers/mon-projet-remotion
set -euo pipefail
PACK="$(cd "$(dirname "$0")" && pwd)"
PROJET="${1:-.}"
[ -f "$PROJET/package.json" ] || { echo "Pas de package.json dans $PROJET : créez d'abord un projet Remotion (npx create-video@latest)."; exit 1; }
mkdir -p "$PROJET/src/styles" "$PROJET/.agents/skills" "$PROJET/.claude/skills" "$PROJET/src/exemples"
cp -r "$PACK/code/animation-3d" "$PROJET/src/styles/"
cp -r "$PACK/skills/." "$PROJET/.agents/skills/"   # Gemini CLI, Muse Code, Codex...
cp -r "$PACK/skills/." "$PROJET/.claude/skills/"   # Claude Code
cp "$PACK/exemples/"*.tsx "$PROJET/src/exemples/"
cp "$PACK/AGENTS.md" "$PROJET/AGENTS.md"            # Muse Code, Codex, Cursor...
cp "$PACK/AGENTS.md" "$PROJET/GEMINI.md"            # Gemini CLI
(cd "$PROJET" && npm i @remotion/three three @react-three/fiber @react-three/drei && npm i -D @types/three)
CONF="$PROJET/remotion.config.ts"
if [ -f "$CONF" ] && ! grep -q swangle "$CONF"; then
  printf '\n// Rendu 3D sans carte graphique\nConfig.setChromiumOpenGlRenderer("swangle");\n' >> "$CONF"
fi
echo "Installé. Exemples prêts dans src/exemples/ (à brancher dans src/Root.tsx)."
