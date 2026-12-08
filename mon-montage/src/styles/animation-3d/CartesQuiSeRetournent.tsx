import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { anim, clamp, degrade, EffetProps, encre, FLUIDE, Orientation, useFormat } from "./outils";
import { Plan } from "./Plan";

// Effet 9 - Cartes 3D qui se retournent : un mur de miniatures penché en perspective ;
// les cartes se retournent en vague, en se soulevant, et leur dos forme ensemble une
// grande image de la marque. Les espaces se referment : la mosaïque devient une affiche.

const MISES: Record<Orientation, { cols: number; rows: number; w: number; h: number }> = {
  horizontal: { cols: 6, rows: 4, w: 280, h: 158 },
  vertical: { cols: 3, rows: 7, w: 320, h: 180 },
  carre: { cols: 4, rows: 4, w: 230, h: 130 },
};

export const CartesQuiSeRetournent: React.FC<EffetProps> = ({ duree, theme }) => {
  const f = useCurrentFrame();
  const { orientation } = useFormat();
  const M = MISES[orientation];
  const ecart = anim(f, [duree * 0.68, duree * 0.86], [24, 0]);
  const W = M.cols * M.w + (M.cols - 1) * ecart;
  const H = M.rows * M.h + (M.rows - 1) * ecart;
  const gW = M.cols * M.w; // taille de l'affiche au dos
  const gH = M.rows * M.h;
  const penche = anim(f, [0, duree * 0.8], [1, 0]);
  const pousse = interpolate(f, [duree * 0.8, duree], [1, 1.08], clamp);
  const taille = Math.min(gW / Math.max(4, theme.marque.length) * 1.5, gH * 0.42);

  const affiche = (
    <div style={{ width: gW, height: gH, background: `radial-gradient(circle at 50% 40%, ${theme.couleur2}66, ${theme.couleur} 60%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: theme.police, color: encre(theme.couleur) }}>
      <div style={{ fontSize: taille, fontWeight: 900, letterSpacing: -taille * 0.04, lineHeight: 1, textAlign: "center" }}>{theme.marque}</div>
      <div style={{ fontSize: taille * 0.3, fontWeight: 700, marginTop: taille * 0.15, opacity: 0.9 }}>{theme.titre}</div>
    </div>
  );

  return (
    <Plan fond={theme.fond}>
      <AbsoluteFill style={{ perspective: 2200, alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            position: "relative",
            width: W,
            height: H,
            transformStyle: "preserve-3d",
            transform: `scale(${(0.88 + (1 - penche) * 0.12) * pousse}) rotateX(${penche * 24}deg) rotateZ(${penche * -8}deg)`,
          }}
        >
          {new Array(M.rows).fill(0).map((_, r) =>
            new Array(M.cols).fill(0).map((__, c) => {
              const i = r * M.cols + c;
              const d = (c + r) / (M.cols + M.rows - 2);
              const t0 = duree * (0.12 + d * 0.38);
              const p = anim(f, [t0, t0 + duree * 0.2], [0, 1], FLUIDE);
              const leve = Math.sin(p * Math.PI) * 90;
              const face: React.CSSProperties = { position: "absolute", inset: 0, backfaceVisibility: "hidden", borderRadius: 12 * (ecart / 24), overflow: "hidden" };
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: c * (M.w + ecart),
                    top: r * (M.h + ecart),
                    width: M.w,
                    height: M.h,
                    transformStyle: "preserve-3d",
                    transform: `translateZ(${leve}px) rotateY(${p * 180}deg)`,
                  }}
                >
                  <div style={{ ...face, background: degrade(theme, i), boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.2)" }}>
                    <div style={{ color: "white", fontFamily: theme.police, fontWeight: 900, fontSize: M.h * 0.17, margin: 12 }}>{theme.clips[i % theme.clips.length].t}</div>
                    <div style={{ position: "absolute", left: 0, bottom: 0, height: 6, width: `${30 + ((i * 37) % 60)}%`, background: theme.couleur }} />
                  </div>
                  <div style={{ ...face, transform: "rotateY(180deg)" }}>
                    <div style={{ position: "absolute", left: -c * M.w, top: -r * M.h }}>{affiche}</div>
                  </div>
                </div>
              );
            }),
          )}
        </div>
      </AbsoluteFill>
    </Plan>
  );
};
