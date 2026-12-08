import React from "react";
import { AbsoluteFill, Easing, Freeze, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { anim, clamp, tc } from "./outils";
import type { Theme } from "./theme";
import { SortieGlobe } from "./TransitionGlobe";

// Transitions entre deux scènes (elles habillent la FIN de la scène qui part).
// - "flash"   : la scène part dans un flash blanc (la suivante sort du blanc).
// - "ciseaux" : Effet 10 - un coup de ciseaux coupe l'image en diagonale, les deux moitiés
//               glissent chacune de son côté et révèlent la scène suivante (qui joue déjà dessous).
// - "vhs"     : Effet 11 - rembobinage VHS : l'image repart très vite en arrière, avec des
//               lignes, un décalage de couleurs, « ◀◀ » et un timecode qui défile à l'envers.
// - "globe"   : Effet 12 - un globe 3D tombe et rebondit, des villes s'allument et se relient,
//               puis il grossit et un trou rond s'ouvre sur la scène suivante (qui joue déjà dessous).
// - "coupe"   : coupe franche.
export type TypeTransition = "flash" | "ciseaux" | "vhs" | "globe" | "coupe";

export const DUREE_TRANSITION: Record<TypeTransition, number> = { flash: 0.25, ciseaux: 0.7, vhs: 0.8, globe: 1.3, coupe: 0 }; // secondes
export const CHEVAUCHE: Record<TypeTransition, boolean> = { flash: false, ciseaux: true, vhs: false, globe: true, coupe: false };

const Ciseaux: React.FC<{ taille: number }> = ({ taille }) => (
  <svg width={taille} height={taille} viewBox="0 0 64 64">
    <circle cx={14} cy={18} r={9} fill="none" stroke="white" strokeWidth={5} />
    <circle cx={14} cy={46} r={9} fill="none" stroke="white" strokeWidth={5} />
    <path d="M21 23 L60 44 M21 41 L60 20" stroke="white" strokeWidth={5} strokeLinecap="round" />
  </svg>
);

export const Sortie: React.FC<{ type: TypeTransition; duree: number; longueur: number; secondesDebut: number; theme: Theme; children: React.ReactNode }> = ({
  type,
  theme,
  duree,
  longueur,
  secondesDebut,
  children,
}) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const debut = duree - longueur;
  const k = f - debut;
  if (type === "coupe" || longueur <= 0 || k < 0) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }
  if (type === "flash") {
    return (
      <AbsoluteFill>
        {children}
        <AbsoluteFill style={{ background: "white", opacity: anim(f, [debut, duree], [0, 1]) }} />
      </AbsoluteFill>
    );
  }
  if (type === "globe") {
    return (
      <SortieGlobe theme={theme} k={k} L={longueur}>
        {children}
      </SortieGlobe>
    );
  }
  if (type === "ciseaux") {
    const q = k / longueur;
    const trait = anim(q, [0, 0.4], [0, 1], Easing.out(Easing.cubic));
    const ouvre = interpolate(q, [0.38, 1], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
    // Ligne de coupe : de (0, 0.7H) à (W, 0.3H)
    const ax = 0, ay = H * 0.7, bx = W, by = H * 0.3;
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len, ny = (bx - ax) / len; // normale (vers le bas-droite)
    const off = ouvre * Math.max(W, H) * 0.9;
    const moitie = (signe: number, poly: string) => (
      <AbsoluteFill style={{ clipPath: `polygon(${poly})`, transform: `translate(${nx * off * signe}px, ${ny * off * signe}px) rotate(${signe * ouvre * 4}deg)` }}>
        {children}
      </AbsoluteFill>
    );
    const tx = ax + (bx - ax) * trait, ty = ay + (by - ay) * trait;
    const sz = Math.min(W, H) * 0.09;
    const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
    return (
      <AbsoluteFill>
        {moitie(-1, `0 0, ${W}px 0, ${bx}px ${by}px, ${ax}px ${ay}px`)}
        {moitie(1, `${ax}px ${ay}px, ${bx}px ${by}px, ${W}px ${H}px, 0 ${H}px`)}
        {ouvre < 0.2 && (
          <>
            <div style={{ position: "absolute", left: ax, top: ay - 3, width: len * trait, height: 6, background: "white", boxShadow: "0 0 18px white", transform: `rotate(${angle}deg)`, transformOrigin: "0 50%", borderRadius: 3, opacity: 1 - ouvre * 5 }} />
            <div style={{ position: "absolute", left: tx - sz / 2, top: ty - sz / 2, transform: `rotate(${angle}deg)`, opacity: 1 - ouvre * 5 }}>
              <Ciseaux taille={sz} />
            </div>
          </>
        )}
      </AbsoluteFill>
    );
  }
  // VHS : on rejoue la scène à l'envers, de plus en plus vite
  const q = k / longueur;
  const recul = interpolate(q, [0, 1], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }) * Math.min(debut, longueur * 6);
  const image = Math.max(0, Math.round(debut - recul));
  const u = Math.min(W, H) / 1080;
  const tremble = Math.sin(k * 2.1) * 10 * u;
  const bandeY = ((k * 37) % 100) / 100;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "black" }}>
      <AbsoluteFill style={{ transform: `translateX(${tremble}px) skewX(${Math.sin(k) * 1.5}deg)`, filter: "contrast(1.25) saturate(1.5) brightness(1.05)" }}>
        <Freeze frame={image}>{children}</Freeze>
      </AbsoluteFill>
      {/* Décalage de couleurs */}
      <AbsoluteFill style={{ background: "rgba(255,0,80,0.12)", mixBlendMode: "screen", transform: `translateX(${8 * u}px)` }} />
      <AbsoluteFill style={{ background: "rgba(0,200,255,0.10)", mixBlendMode: "screen", transform: `translateX(${-8 * u}px)` }} />
      {/* Lignes de balayage */}
      <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) ${2 * u}px, transparent ${2 * u}px, transparent ${5 * u}px)` }} />
      {/* Bande de bruit qui défile */}
      <div style={{ position: "absolute", left: 0, width: W, top: bandeY * H, height: 60 * u, background: "rgba(255,255,255,0.22)", filter: `blur(${6 * u}px)` }} />
      {new Array(14).fill(0).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: random(`x${i}-${k}`) * W, top: random(`y${i}-${k}`) * H, width: (40 + random(`w${i}-${k}`) * 200) * u, height: 2 * u, background: "rgba(255,255,255,0.7)" }} />
      ))}
      <div style={{ position: "absolute", left: 60 * u, top: 50 * u, fontFamily: "'JetBrains Mono', monospace", color: "white", fontSize: 54 * u, fontWeight: 700, textShadow: `${3 * u}px 0 rgba(255,0,80,0.8), ${-3 * u}px 0 rgba(0,200,255,0.8)` }}>
        ◀◀ REMBOBINE
      </div>
      <div style={{ position: "absolute", right: 60 * u, bottom: 50 * u, fontFamily: "'JetBrains Mono', monospace", color: "white", fontSize: 44 * u, textShadow: `${3 * u}px 0 rgba(255,0,80,0.8), ${-3 * u}px 0 rgba(0,200,255,0.8)` }}>
        {tc(secondesDebut + image / fps)}
      </div>
    </AbsoluteFill>
  );
};

// Entrée d'une scène : on sort du blanc (après une transition "flash").
export const EntreeFlash: React.FC<{ longueur: number }> = ({ longueur }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: "white", opacity: anim(f, [0, longueur], [1, 0]), pointerEvents: "none" }} />;
};
