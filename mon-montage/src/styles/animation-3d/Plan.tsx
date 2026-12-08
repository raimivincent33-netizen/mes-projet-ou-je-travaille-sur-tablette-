import React from "react";
import { AbsoluteFill } from "remotion";
import { useFormat } from "./outils";

// Dessine les enfants dans le plan fixe (1920x1080, 1080x1920 ou 1080x1080),
// puis l'agrandit à la taille réelle de la vidéo. Toutes les positions des effets 2D
// sont donc écrites en pixels du plan.
export const Plan: React.FC<{ children: React.ReactNode; fond?: string }> = ({ children, fond }) => {
  const { plan, zoom } = useFormat();
  return (
    <AbsoluteFill style={{ background: fond, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: plan.w,
          height: plan.h,
          transform: `scale(${zoom})`,
          transformOrigin: "0 0",
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
