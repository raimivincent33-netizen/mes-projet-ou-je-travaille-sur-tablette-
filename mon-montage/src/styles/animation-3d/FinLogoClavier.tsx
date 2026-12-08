import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Logo3D } from "./Logo3D";
import { anim, EffetProps, FOUET, tc, useFormat, zoneMotCle } from "./outils";

// Effet 6 - Fin : on ressort collé au logo 3D (flash blanc), la caméra recule,
// une phrase est tapée au clavier avec un curseur, et une mini timeline se remplit
// jusqu'au timecode final.

// Texte tapé au clavier (réutilisable seul). « tape » = progression 0..1.
export const TexteClavier: React.FC<{
  texte: string;
  tape: number;
  couleur: string;
  motCle?: string;
  curseurVisible: boolean;
  taille: number;
}> = ({ texte, tape, couleur, motCle, curseurVisible, taille }) => {
  const n = Math.floor(tape * texte.length);
  const [a, b] = zoneMotCle(texte, motCle);
  return (
    <span>
      {texte
        .slice(0, n)
        .split("")
        .map((ch, i) => (
          <span key={i} style={{ color: i >= a && i < b ? couleur : "white" }}>
            {ch}
          </span>
        ))}
      <span style={{ display: "inline-block", width: taille * 0.08, height: taille * 0.96, marginLeft: taille * 0.06, background: couleur, verticalAlign: -taille * 0.12, opacity: curseurVisible ? 1 : 0 }} />
    </span>
  );
};

// Mini timeline qui se remplit (réutilisable seule). « tete » = progression 0..1.
export const MiniTimeline: React.FC<{ tete: number; totalSecondes: number; couleur: string; mono: string; largeur: number; u: number }> = ({
  tete,
  totalSecondes,
  couleur,
  mono,
  largeur,
  u,
}) => (
  <div style={{ width: largeur, position: "relative" }}>
    <div style={{ height: 10 * u, borderRadius: 5 * u, background: "#2a2a2f" }}>
      <div style={{ width: `${tete * 100}%`, height: 10 * u, borderRadius: 5 * u, background: couleur }} />
    </div>
    <div style={{ position: "absolute", left: `calc(${tete * 100}% - ${12 * u}px)`, top: -7 * u, width: 24 * u, height: 24 * u, borderRadius: 12 * u, background: "white", boxShadow: `0 0 ${18 * u}px ${couleur}` }} />
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 * u, fontFamily: mono, fontSize: 24 * u, color: "#9a9aa3" }}>
      <span>{tc(tete * totalSecondes)}</span>
      <span>{tc(totalSecondes)}</span>
    </div>
  </div>
);

export const FinLogoClavier: React.FC<EffetProps> = ({ duree, theme, totalSecondes }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { orientation } = useFormat();
  const u = Math.min(width, height) / 1080;
  const r = (n: number) => (n * duree) / 294; // repères d'origine écrits pour 294 images
  const sec = f / fps;
  const vertical = orientation === "vertical";

  const recul = anim(f, [r(6), r(96)], [0, 1], FOUET);
  // + une lente avancée continue pour qu'aucune image ne soit figée après le recul
  const z = interpolate(recul, [0, 1], [8.75, 0]) + (f / duree) * 0.9;
  const y = interpolate(recul, [0, 1], [0, vertical ? 1.1 : 0.85]);
  const rotY = (1 - recul) * 0.6 + Math.sin(sec * 2.3) * 0.18 + sec * 0.12;
  const tape = anim(f, [r(100), r(170)], [0, 1], (t) => t);
  const curseur = Math.floor(sec * 3.33) % 2 === 0 || tape < 1;
  const barre = anim(f, [r(150), r(180)], [0, 1], FOUET);
  const tete = anim(f, [r(170), r(290)], [0, 1], Easing.bezier(0.3, 0, 0.2, 1));
  const taille = (vertical ? 92 : 100) * u;

  return (
    <AbsoluteFill style={{ background: theme.fond, fontFamily: theme.police }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${theme.couleur}38, rgba(0,0,0,0) 55%)`, opacity: recul }} />
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 10], fov: vertical ? 52 : 40 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 5, 8]} intensity={2.4} />
        <pointLight position={[-6, 2, 5]} intensity={60} color={theme.couleur} />
        <pointLight position={[6, -3, 6]} intensity={45} color="#ffffff" />
        <group position={[0, y + Math.sin(sec * 3) * 0.08, z]} rotation={[Math.sin(sec * 2) * 0.08, rotY, 0]}>
          <Logo3D logo={theme.logo} couleur={theme.couleur} police={theme.police} />
        </group>
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          top: height * (vertical ? 0.6 : 0.65),
          left: width * 0.05,
          width: width * 0.9,
          textAlign: "center",
          fontSize: taille,
          fontWeight: 800,
          color: "white",
          letterSpacing: -2 * u,
          lineHeight: 1.1,
        }}
      >
        <TexteClavier texte={theme.phrase} tape={tape} couleur={theme.couleur} motCle={theme.motCle} curseurVisible={curseur && f >= r(96)} taille={taille} />
      </div>
      {/* Flash blanc : on sort du symbole du logo */}
      <AbsoluteFill style={{ background: "white", opacity: anim(f, [0, r(22)], [1, 0], Easing.out(Easing.cubic)) }} />
      <div style={{ position: "absolute", left: (width - width * (vertical ? 0.8 : 0.52)) / 2, bottom: height * (vertical ? 0.08 : 0.065), opacity: barre, transform: `translateY(${(1 - barre) * 40 * u}px)` }}>
        <MiniTimeline tete={tete} totalSecondes={totalSecondes} couleur={theme.couleur} mono={theme.mono} largeur={width * (vertical ? 0.8 : 0.52)} u={u} />
      </div>
    </AbsoluteFill>
  );
};
