import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";

// Couche « film » posée par-dessus l'image 3D :
// grain animé (bruit SVG qui change à chaque image), vignettage, voile coloré (étalonnage),
// et fuites de lumière (taches de lumière colorée qui traversent l'image) aux changements de scène.

export const Grain: React.FC<{ opacite?: number }> = ({ opacite = 0.09 }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ opacity: opacite, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width={width} height={height}>
        <filter id={`grain-${f}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 997} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${f})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const Vignettage: React.FC<{ force?: number }> = ({ force = 0.7 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${force}) 100%)`, pointerEvents: "none" }} />
);

// Fuite de lumière : à placer dans une <Sequence> qui couvre la coupe. Elle monte, éclaire, puis repart.
export const FuiteLumiere: React.FC<{ duree: number; seed?: number; couleurs?: string[]; force?: number }> = ({
  duree,
  seed = 0,
  couleurs = ["#ff8a3d", "#ff2e88", "#ffd23f"],
  force = 0.85,
}) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = interpolate(f, [0, duree], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const enveloppe = Math.sin(p * Math.PI);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none", overflow: "hidden" }}>
      {couleurs.map((c, i) => {
        const a = random(`fl${seed}-${i}`) * Math.PI * 2;
        const r = Math.max(width, height) * (0.55 + random(`fr${seed}-${i}`) * 0.4);
        const x = width * (0.5 + Math.cos(a) * 0.6) + (p - 0.5) * width * 0.9 * (i % 2 ? 1 : -1);
        const y = height * (0.5 + Math.sin(a) * 0.45) + (p - 0.5) * height * 0.5;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - r,
              top: y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${c} 0%, ${c}99 25%, transparent 65%)`,
              opacity: enveloppe * force * (0.7 + 0.3 * Math.sin(f / 7 + i)),
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: "white", opacity: Math.max(0, enveloppe - 0.75) * 1.6 }} />
    </AbsoluteFill>
  );
};

// Halo coloré (faux « bloom ») : une lueur douce en mode écran, à placer sur un objet brillant.
export const Halo: React.FC<{ x: number; y: number; rayon: number; couleur: string; force?: number }> = ({ x, y, rayon, couleur, force = 0.5 }) => (
  <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: x - rayon, top: y - rayon, width: rayon * 2, height: rayon * 2, borderRadius: "50%", background: `radial-gradient(circle, ${couleur} 0%, transparent 70%)`, opacity: force }} />
  </AbsoluteFill>
);
