import React from "react";
import { AbsoluteFill, Img, interpolate, random, spring, staticFile, useCurrentFrame } from "remotion";
import { TexteClavier } from "./FinLogoClavier";
import { MotsQuiTraversent } from "./MotsQuiTraversent";
import { anim, EffetProps, encre, FOUET, Orientation, useFormat } from "./outils";
import { Plan } from "./Plan";

// Étoile à 4 branches (motif « étincelle »).
export const Etincelle: React.FC<{ x: number; y: number; taille: number; couleur: string; opacite: number; rotation?: number }> = ({ x, y, taille, couleur, opacite, rotation = 0 }) => (
  <svg width={taille} height={taille} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - taille / 2, top: y - taille / 2, opacity: opacite, transform: `rotate(${rotation}deg)` }}>
    <path d="M0 -10 C1 -2 2 -1 10 0 C2 1 1 2 0 10 C-1 2 -2 1 -10 0 C-2 -1 -1 -2 0 -10 Z" fill={couleur} />
  </svg>
);

// Effet 15 - Scène « mots » : une accroche. Des mots foncent vers la caméra sur un fond chaud,
// avec des étincelles qui scintillent. Options : mots (sinon theme.mots).
export const SceneMots: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { plan, fps } = useFormat();
  const sec = f / fps;
  const mots = (options?.mots as string[] | undefined) ?? theme.mots;
  // Option couleurs : le fond change de couleur à chaque mot (fondu rapide)
  const couleurs = (options?.couleurs as string[] | undefined) ?? [theme.couleur];
  const pas = (duree * 0.9) / Math.max(1, mots.length);
  const k = (f - duree * 0.02) / pas;
  const i0 = Math.max(0, Math.min(couleurs.length - 1, Math.floor(k) % couleurs.length));
  const i1 = Math.min(couleurs.length - 1, (i0 + 1) % couleurs.length);
  const melange = Math.max(0, Math.min(1, (k - Math.floor(k) - 0.8) / 0.2));
  return (
    <AbsoluteFill style={{ background: theme.fond }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${couleurs[i0]}cc, ${theme.fond} 75%)`, opacity: 1 - melange }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${couleurs[i1]}cc, ${theme.fond} 75%)`, opacity: melange }} />
      <Plan>
        {new Array(18).fill(0).map((_, i) => {
          const x = random(`ex${i}`) * plan.w;
          const y = ((random(`ey${i}`) * plan.h - sec * (30 + random(`ev${i}`) * 60)) % plan.h + plan.h) % plan.h;
          const sc = 0.5 + 0.5 * Math.sin(sec * (2 + random(`es${i}`) * 3) + i);
          return <Etincelle key={i} x={x} y={y} taille={(20 + random(`et${i}`) * 50) * (0.6 + sc * 0.4)} couleur={i % 2 ? theme.couleur2 : couleurs[i % couleurs.length]} opacite={0.25 + sc * 0.5} rotation={sec * 20 + i * 30} />;
        })}
      </Plan>
      <MotsQuiTraversent mots={mots} debut={duree * 0.02} fin={duree * 0.92} couleur={theme.couleur2} police={theme.police} taille={150} />
    </AbsoluteFill>
  );
};

// Effet 16 - Scène « prix promo » : la couverture arrive avec un rebond, l'ancien prix est barré,
// le nouveau prix tombe et rebondit, un badge se colle, puis l'appel à l'action se tape au clavier
// et une flèche montre le lien. Thème : offre { avant, apres, badge, appel, sousAppel }, livre.couverture.
// Options : image (image de la couverture, sinon theme.livre.couverture), motCle (mot de l'appel en couleur).
const MISES: Record<Orientation, { img: { x: number; y: number; s: number }; prixY: number; appelY: number; col: { x: number; w: number } }> = {
  vertical: { img: { x: 230, y: 150, s: 620 }, prixY: 880, appelY: 1300, col: { x: 60, w: 960 } },
  carre: { img: { x: 330, y: 50, s: 420 }, prixY: 500, appelY: 790, col: { x: 60, w: 960 } },
  horizontal: { img: { x: 140, y: 200, s: 680 }, prixY: 230, appelY: 640, col: { x: 900, w: 940 } },
};

export const PrixPromo: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { orientation, fps } = useFormat();
  const M = MISES[orientation];
  const sec = f / fps;
  const offre = theme.offre ?? { avant: "", apres: "", appel: "" };
  const image = (options?.image as string | undefined) ?? theme.livre?.couverture;
  const motCle = options?.motCle as string | undefined;
  const C = theme.couleur;
  const C2 = theme.couleur2;

  const arrive = spring({ frame: f, fps, config: { damping: 11, stiffness: 120 } });
  const barre = anim(f, [duree * 0.12, duree * 0.22], [0, 1], FOUET);
  const prix = spring({ frame: f - duree * 0.2, fps, config: { damping: 8, stiffness: 150 } });
  const badge = spring({ frame: f - duree * 0.3, fps, config: { damping: 7, stiffness: 200 } });
  const tape = anim(f, [duree * 0.38, duree * 0.68], [0, 1], (t) => t);
  const sous = anim(f, [duree * 0.7, duree * 0.8], [0, 1], FOUET);
  const fleche = Math.sin(sec * 7) * 14;
  const taille = 92;

  return (
    <Plan fond={`radial-gradient(circle at 50% 35%, ${C}, ${theme.fond} 80%)`}>
      <AbsoluteFill style={{ fontFamily: theme.police, color: "white" }}>
        {/* Couverture qui arrive avec un rebond et flotte */}
        {image && (
          <div style={{ position: "absolute", left: M.img.x, top: M.img.y, width: M.img.s, height: M.img.s, perspective: 1600 }}>
            <Img
              src={image.startsWith("http") ? image : staticFile(image)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                borderRadius: 26,
                boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
                transform: `translateY(${(1 - arrive) * -900}px) rotateY(${Math.sin(sec * 1.4) * 10}deg) rotateX(${Math.cos(sec * 1.1) * 5}deg) scale(${1 + Math.sin(sec * 2) * 0.012})`,
              }}
            />
          </div>
        )}
        {/* Prix */}
        <div style={{ position: "absolute", left: M.col.x, width: M.col.w, top: M.prixY, display: "flex", alignItems: "center", justifyContent: "center", gap: 40 }}>
          <div style={{ position: "relative", fontSize: 120, fontWeight: 800, color: "rgba(255,255,255,0.55)", opacity: anim(f, [0, duree * 0.08], [0, 1]) }}>
            {offre.avant}
            <div style={{ position: "absolute", left: -10, top: "52%", height: 12, width: `calc(${barre * 100}% + 20px)`, background: C2, borderRadius: 6, transform: "rotate(-8deg)", transformOrigin: "0 50%" }} />
          </div>
          <div
            style={{
              fontSize: 250,
              fontWeight: 900,
              color: C2,
              lineHeight: 1,
              textShadow: `0 0 60px ${C}`,
              transform: `translateY(${(1 - prix) * -400}px) scale(${interpolate(prix, [0, 1], [0.6, 1])})`,
              opacity: f >= duree * 0.2 ? 1 : 0,
            }}
          >
            {offre.apres}
          </div>
        </div>
        {offre.badge && f >= duree * 0.3 && (
          <div style={{ position: "absolute", left: M.col.x + M.col.w * 0.68, top: M.prixY - 70, background: C2, color: encre(C2), fontWeight: 900, fontSize: 48, padding: "10px 24px", borderRadius: 40, transform: `scale(${badge}) rotate(12deg)` }}>
            {offre.badge}
          </div>
        )}
        {/* Appel à l'action tapé au clavier */}
        <div style={{ position: "absolute", left: M.col.x, width: M.col.w, top: M.appelY, textAlign: "center", fontSize: taille, fontWeight: 900, lineHeight: 1.1, letterSpacing: -1 }}>
          <TexteClavier texte={offre.appel} tape={tape} couleur={C2} motCle={motCle} curseurVisible={f >= duree * 0.36 && (Math.floor(sec * 3.3) % 2 === 0 || tape < 1)} taille={taille} />
        </div>
        {offre.sousAppel && (
          <div style={{ position: "absolute", left: M.col.x, width: M.col.w, top: M.appelY + 260, textAlign: "center", opacity: sous, transform: `translateY(${(1 - sous) * 60}px)` }}>
            <div style={{ fontSize: 64, fontWeight: 700, color: "rgba(255,255,255,0.92)" }}>{offre.sousAppel}</div>
            <svg width={90} height={110} viewBox="0 0 90 110" style={{ marginTop: 20, transform: `translateY(${fleche}px)` }}>
              <path d="M45 105 L45 15 M12 45 L45 10 L78 45" stroke={C2} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </div>
        )}
      </AbsoluteFill>
    </Plan>
  );
};
