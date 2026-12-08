import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { clamp, FLUIDE } from "./outils";

export type PointCurseur = { x: number; y: number; t: number; clic?: boolean };

// Un curseur de souris qui glisse d'un point à l'autre (courbe fluide, petit arc)
// et clique : il s'enfonce un peu et une onde part du bout de la flèche.
// Les points sont en pixels du plan, t en images, dans l'ordre du temps.
export const CurseurQuiClique: React.FC<{ points: PointCurseur[]; couleur?: string; taille?: number }> = ({
  points,
  couleur = "#ffffff",
  taille = 1,
}) => {
  const f = useCurrentFrame();
  if (points.length === 0) return null;
  let x = points[0].x;
  let y = points[0].y;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (f >= a.t && f <= b.t) {
      const p = interpolate(f, [a.t, b.t], [0, 1], { ...clamp, easing: FLUIDE });
      x = a.x + (b.x - a.x) * p;
      y = a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * Math.min(120, Math.hypot(b.x - a.x, b.y - a.y) * 0.15);
    } else if (f > b.t) {
      x = b.x;
      y = b.y;
    }
  }
  // Petit flottement pour ne jamais être immobile
  x += Math.sin(f / 23) * 2;
  y += Math.cos(f / 29) * 2;
  const clics = points.filter((p) => p.clic !== false).map((p) => f - p.t);
  const enfonce = clics.reduce((acc, k) => (k >= 0 && k < 10 ? Math.max(acc, Math.sin((k / 10) * Math.PI)) : acc), 0);
  return (
    <>
      {clics.map((k, i) =>
        k >= 0 && k < 24 ? (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 40 * taille,
              top: y - 40 * taille,
              width: 80 * taille,
              height: 80 * taille,
              borderRadius: "50%",
              border: `${4 * taille}px solid ${couleur}`,
              transform: `scale(${0.2 + (k / 24) * 1.3})`,
              opacity: 1 - k / 24,
            }}
          />
        ) : null,
      )}
      <svg
        width={44 * taille}
        height={56 * taille}
        viewBox="0 0 22 28"
        style={{
          position: "absolute",
          left: x - 3 * taille,
          top: y - 2 * taille,
          transform: `scale(${1 - enfonce * 0.15})`,
          transformOrigin: "10% 5%",
          filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.6))",
        }}
      >
        <path d="M2 2 L2 22 L7.5 17 L11 25.5 L14.5 24 L11 15.8 L18.5 15.8 Z" fill="white" stroke="black" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </>
  );
};
