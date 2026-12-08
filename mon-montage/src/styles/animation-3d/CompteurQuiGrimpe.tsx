import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { anim, clamp, EffetProps, FLUIDE, FOUET, Orientation, useFormat } from "./outils";
import { Plan } from "./Plan";
import type { Rect } from "./PlongeeEcran";

// Effet 7 - Compteur qui grimpe : un gros chiffre monte (abonnés, ventes, membres...)
// pendant qu'une courbe d'animation se dessine dans un éditeur de courbes, avec ses
// images-clés (losanges) et une tête de lecture. À la fin, le chiffre « claque ».

const MISES: Record<Orientation, { graphe: Rect; chiffreY: number; taille: number }> = {
  horizontal: { graphe: { x: 160, y: 560, w: 1600, h: 400 }, chiffreY: 120, taille: 250 },
  vertical: { graphe: { x: 60, y: 1080, w: 960, h: 620 }, chiffreY: 380, taille: 220 },
  carre: { graphe: { x: 60, y: 610, w: 960, h: 400 }, chiffreY: 110, taille: 200 },
};

export const formatNombre = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export const CompteurQuiGrimpe: React.FC<EffetProps> = ({ duree, theme }) => {
  const f = useCurrentFrame();
  const { orientation, plan, fps } = useFormat();
  const M = MISES[orientation];
  const G = M.graphe;
  const C = theme.couleur;
  const { de, a, suffixe = "", label } = theme.compteur;
  const sec = f / fps;

  const entree = anim(f, [0, duree * 0.14], [0, 1], FOUET);
  const t = interpolate(f, [duree * 0.12, duree * 0.8], [0, 1], clamp); // temps linéaire (tête de lecture)
  const courbe = FLUIDE(t);
  const valeur = de + (a - de) * courbe;
  const k = (f - duree * 0.8) / (duree * 0.12);
  const claque = k >= 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
  const zoom = interpolate(f, [0, duree], [1, 1.06]);

  const px = (x: number) => G.x + 40 + x * (G.w - 80);
  const py = (y: number) => G.y + G.h - 50 - y * (G.h - 110);
  const N = 80;
  const pts = new Array(N + 1).fill(0).map((_, i) => {
    const x = (i / N) * t;
    return `${px(x).toFixed(1)},${py(FLUIDE(x)).toFixed(1)}`;
  });
  const chemin = `M ${pts.join(" L ")}`;
  const remplissage = `${chemin} L ${px(t)},${py(0)} L ${px(0)},${py(0)} Z`;
  const cles = [0, 0.5, 1];

  return (
    <Plan fond={theme.fond}>
      <AbsoluteFill style={{ fontFamily: theme.police, transform: `scale(${zoom})` }}>
        <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${((M.chiffreY + M.taille * 0.6) / plan.h) * 100}%, ${C}55, rgba(0,0,0,0) 45%)`, opacity: 0.6 + claque * 0.4 }} />
        {/* Le chiffre */}
        <div style={{ position: "absolute", top: M.chiffreY, width: plan.w, textAlign: "center", opacity: entree, transform: `translateY(${(1 - entree) * 80}px) scale(${1 + claque * 0.12})` }}>
          <div style={{ color: "white", fontSize: M.taille, fontWeight: 900, letterSpacing: -6, fontVariantNumeric: "tabular-nums", lineHeight: 1, textShadow: `0 0 ${40 + claque * 60}px ${C}` }}>
            {formatNombre(valeur)}
            {suffixe}
          </div>
          <div style={{ color: C, fontSize: M.taille * 0.28, fontWeight: 800, marginTop: 16, textTransform: "uppercase", letterSpacing: 6 }}>{label}</div>
        </div>
        {/* Éditeur de courbes */}
        <div style={{ position: "absolute", left: G.x, top: G.y, width: G.w, height: G.h, background: "#141417", border: "1px solid #2a2a2f", borderRadius: 18, opacity: entree, transform: `translateY(${(1 - entree) * 120}px)` }} />
        <svg width={plan.w} height={plan.h} style={{ position: "absolute", left: 0, top: 0, opacity: entree, transform: `translateY(${(1 - entree) * 120}px)` }}>
          {new Array(9).fill(0).map((_, i) => (
            <line key={i} x1={px(i / 8)} x2={px(i / 8)} y1={G.y + 20} y2={G.y + G.h - 20} stroke="#24242a" strokeWidth={2} />
          ))}
          <path d={remplissage} fill={C} opacity={0.18} />
          <path d={chemin} fill="none" stroke={C} strokeWidth={6} strokeLinecap="round" />
          <line x1={px(t)} x2={px(t)} y1={G.y + 14} y2={G.y + G.h - 14} stroke="white" strokeWidth={3} />
          <circle cx={px(t)} cy={py(courbe)} r={14} fill="white" stroke={C} strokeWidth={5} />
          {cles.map((c) => {
            const passe = anim(t, [c - 0.001, c + 0.06], [0, 1], FOUET);
            const s = (0.6 + passe * 0.6) * 16;
            return (
              <rect
                key={c}
                x={px(c) - s}
                y={py(FLUIDE(c)) - s}
                width={s * 2}
                height={s * 2}
                fill={passe > 0.5 ? theme.couleur2 : "#55555c"}
                transform={`rotate(45 ${px(c)} ${py(FLUIDE(c))})`}
              />
            );
          })}
          <text x={G.x + 30} y={G.y + 44} fill="#9a9aa3" fontSize={26} fontFamily={theme.police} fontWeight={700}>
            Courbe : {label}
          </text>
          <text x={G.x + G.w - 30} y={G.y + 44} fill="#77777f" fontSize={24} fontFamily={theme.mono} textAnchor="end">
            {Math.round(t * 100)} %
          </text>
        </svg>
        {/* Petites étincelles autour du chiffre quand il claque */}
        {new Array(10).fill(0).map((_, i) => {
          const ang = (i / 10) * Math.PI * 2 + sec;
          const d = 200 + k * 260;
          return k >= 0 && k < 1 ? (
            <div key={i} style={{ position: "absolute", left: plan.w / 2 + Math.cos(ang) * d * 1.6, top: M.chiffreY + M.taille / 2 + Math.sin(ang) * d * 0.6, width: 14, height: 14, borderRadius: 7, background: i % 2 ? C : theme.couleur2, opacity: 1 - k }} />
          ) : null;
        })}
      </AbsoluteFill>
    </Plan>
  );
};
