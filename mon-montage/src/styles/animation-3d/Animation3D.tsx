import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence } from "remotion";
import { CartesQuiSeRetournent } from "./CartesQuiSeRetournent";
import { CompteurQuiGrimpe } from "./CompteurQuiGrimpe";
import { FinLogoClavier } from "./FinLogoClavier";
import type { EffetProps, Orientation } from "./outils";
import { PLANS } from "./outils";
import { ParticulesLogo } from "./ParticulesLogo";
import { Carnet3D } from "./Carnet3D";
import { PrixPromo, SceneMots } from "./ScenesTexte";
import { PluieNotifications } from "./PluieNotifications";
import { TableDeMontage } from "./TableDeMontage";
import type { Theme } from "./theme";
import { CHEVAUCHE, DUREE_TRANSITION, EntreeFlash, Sortie, TypeTransition } from "./Transitions";
import { Tunnel3D } from "./Tunnel3D";
import { MotsQuiTraversent } from "./MotsQuiTraversent";

// Le style « Animation 3D » : on choisit les scènes, leur ordre, leur durée et la transition
// de sortie de chacune. Pour ajouter son propre effet : le coder dans ce dossier, puis
// l'ajouter à EFFETS (voir le skill /nouvel-effet).
export const EFFETS = {
  montage: TableDeMontage,
  tunnel: Tunnel3D,
  cartes: CartesQuiSeRetournent,
  compteur: CompteurQuiGrimpe,
  notifications: PluieNotifications,
  fin: FinLogoClavier,
  particules: ParticulesLogo,
  carnet: Carnet3D,
  mots: SceneMots,
  prix: PrixPromo,
} satisfies Record<string, React.FC<EffetProps>>;

export type NomEffet = keyof typeof EFFETS;

export type Scene = {
  effet: NomEffet;
  duree: number; // en secondes
  transition?: TypeTransition; // sortie de la scène ("flash" par défaut)
  options?: Record<string, unknown>;
  theme?: Partial<Theme>; // couleurs (ou textes) propres à cette scène : pour mélanger les couleurs
};

export type Animation3DProps = {
  theme: Theme;
  scenes: Scene[];
  format: Orientation; // "horizontal" (16:9), "vertical" (9:16), "carre" (1:1)
  dureeTotale?: number; // en secondes : si présent, les durées des scènes sont mises à l'échelle
  fps?: number; // 60 par défaut
};

// Calcule le début et la longueur (en images) de chaque scène.
export const planifier = (props: Animation3DProps, fps: number) => {
  const somme = props.scenes.reduce((a, s) => a + s.duree, 0);
  // Les chevauchements (ciseaux) raccourcissent la vidéo : on en tient compte pour tomber pile sur dureeTotale.
  const chevauche = props.scenes.reduce((a, s, i) => {
    const type = i === props.scenes.length - 1 ? "coupe" : (s.transition ?? "flash");
    return a + (CHEVAUCHE[type] ? DUREE_TRANSITION[type] : 0);
  }, 0);
  const echelle = props.dureeTotale ? (props.dureeTotale + chevauche) / somme : 1;
  let t = 0;
  return props.scenes.map((s, i) => {
    const derniere = i === props.scenes.length - 1;
    const type: TypeTransition = derniere ? "coupe" : (s.transition ?? "flash");
    const longueur = Math.round(DUREE_TRANSITION[type] * fps);
    const len = Math.round(s.duree * echelle * fps);
    const debut = t;
    t += len - (CHEVAUCHE[type] ? longueur : 0);
    const precedente = i > 0 ? (props.scenes[i - 1].transition ?? "flash") : "coupe";
    return { scene: s, debut, len, type, longueur, entreeFlash: precedente === "flash", fin: t };
  });
};

export const totalImages = (props: Animation3DProps, fps: number) => {
  const plan = planifier(props, fps);
  return Math.max(...plan.map((p) => p.debut + p.len));
};

export const calculerAnimation3D: CalculateMetadataFunction<Animation3DProps> = ({ props }) => {
  const fps = props.fps ?? 60;
  const plan = PLANS[props.format];
  return { durationInFrames: totalImages(props, fps), fps, width: plan.w, height: plan.h };
};

export const Animation3D: React.FC<Animation3DProps> = (props) => {
  const fps = props.fps ?? 60;
  const plan = planifier(props, fps);
  const totalSecondes = totalImages(props, fps) / fps;
  return (
    <AbsoluteFill style={{ background: props.theme.fond }}>
      {/* Ordre inverse : pendant un chevauchement, la scène qui part reste au-dessus */}
      {[...plan].reverse().map((p) => {
        const Effet = EFFETS[p.scene.effet];
        return (
          <Sequence key={p.debut} from={p.debut} durationInFrames={p.len} name={p.scene.effet}>
            <Sortie type={p.type} duree={p.len} longueur={p.longueur} secondesDebut={p.debut / fps} theme={props.theme}>
              <Effet duree={p.len} theme={{ ...props.theme, ...p.scene.theme }} totalSecondes={totalSecondes} options={p.scene.options} />
              {/* Option libre sur n'importe quelle scène : des mots qui traversent la caméra par-dessus */}
              {Array.isArray(p.scene.options?.motsParDessus) && (
                <MotsQuiTraversent mots={p.scene.options.motsParDessus as string[]} debut={p.len * 0.1} fin={p.len * 0.8} couleur={props.theme.couleur} police={props.theme.police} />
              )}
              {p.entreeFlash && <EntreeFlash longueur={Math.round(0.25 * fps)} />}
            </Sortie>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
