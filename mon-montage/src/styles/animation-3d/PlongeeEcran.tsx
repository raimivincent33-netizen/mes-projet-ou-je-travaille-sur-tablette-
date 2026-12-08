import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { anim, PLONGEE } from "./outils";

export type Rect = { x: number; y: number; w: number; h: number };

// Plongée dans un écran : la caméra zoome jusqu'à ce que le rectangle « cible »
// remplisse l'image, le dépasse un peu, et on traverse dans un flash blanc.
// À mettre autour du contenu, en pixels du plan (planW x planH).
export const PlongeeEcran: React.FC<{
  cible: Rect;
  debut: number; // image où la plongée commence
  fin: number; // image où on a traversé
  planW: number;
  planH: number;
  flash?: boolean;
  children: React.ReactNode;
}> = ({ cible, debut, fin, planW, planH, flash = true, children }) => {
  const f = useCurrentFrame();
  const p = anim(f, [debut, fin], [0, 1], PLONGEE);
  const cx = cible.x + cible.w / 2;
  const cy = cible.y + cible.h / 2;
  const sMax = Math.max(planW / cible.w, planH / cible.h) + 0.25;
  const s = 1 + p * (sMax - 1);
  const flashDebut = debut + (fin - debut) * 0.63;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          transform: `translate(${(planW / 2 - cx) * p}px, ${(planH / 2 - cy) * p}px) scale(${s})`,
          transformOrigin: `${cx}px ${cy}px`,
        }}
      >
        {children}
      </AbsoluteFill>
      {flash && <AbsoluteFill style={{ background: "white", opacity: anim(f, [flashDebut, fin], [0, 1]) }} />}
    </AbsoluteFill>
  );
};
