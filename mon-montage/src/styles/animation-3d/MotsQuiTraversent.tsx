import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp } from "./outils";

// Des mots qui foncent vers la caméra et la traversent (ils grossissent de plus en plus vite,
// se floutent, puis disparaissent). Le dernier mot prend la couleur de marque.
// Les mots sont répartis régulièrement entre « debut » et « fin » (en images).
export const MotsQuiTraversent: React.FC<{
  mots: string[];
  debut: number;
  fin: number;
  couleur: string;
  police: string;
  taille?: number; // taille de base en px (170 par défaut, pour 1080 px de petit côté)
}> = ({ mots, debut, fin, couleur, police, taille = 170 }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const u = Math.min(width, height) / 1080;
  const pas = (fin - debut) / Math.max(1, mots.length);
  const vie = Math.min(fps * 0.77, pas * 1.3);
  return (
    <>
      {mots.map((w, i) => {
        const k = f - (debut + i * pas);
        if (k < 0 || k > vie) return null;
        const sc = interpolate(k, [0, vie], [0.25, 9], { ...clamp, easing: Easing.in(Easing.cubic) });
        const o = interpolate(k, [0, vie * 0.17, vie * 0.7, vie], [0, 1, 1, 0], clamp);
        return (
          <AbsoluteFill key={i} style={{ alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                fontFamily: police,
                fontSize: taille * u,
                fontWeight: 900,
                color: i === mots.length - 1 ? couleur : "white",
                letterSpacing: -4 * u,
                whiteSpace: "nowrap",
                transform: `scale(${sc})`,
                opacity: o,
                filter: `blur(${Math.max(0, sc - 3) * 1.2 * u}px)`,
                textShadow: "0 0 40px rgba(0,0,0,0.6)",
                // Le dernier mot (en couleur de marque) a un contour sombre pour rester lisible sur l'écran du téléphone
                WebkitTextStroke: i === mots.length - 1 ? `${4 * u}px rgba(0,0,0,0.85)` : undefined,
                paintOrder: "stroke fill",
              }}
            >
              {w}
            </div>
          </AbsoluteFill>
        );
      })}
    </>
  );
};
