// See all configuration options: https://remotion.dev/docs/config
// Each option also is available as a CLI flag: https://remotion.dev/docs/cli

// Note: When using the Node.JS APIs, the config file doesn't apply. Instead, pass options directly to the APIs

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

// Dans le cloud Claude Code, le navigateur de Remotion ne peut pas être téléchargé :
// on utilise celui qui est déjà installé, s'il existe.
import fs from "node:fs";
const localBrowser =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(localBrowser)) {
  Config.setBrowserExecutable(localBrowser);
}

// Rendu 3D (WebGL) sans carte graphique : moteur logiciel « swangle ».
Config.setChromiumOpenGlRenderer("swangle");
