import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { CurseurQuiClique } from "./CurseurQuiClique";
import { anim, degrade, EffetProps, encre, FOUET, Orientation, tc, useFormat } from "./outils";
import { Plan } from "./Plan";
import { PlongeeEcran, Rect } from "./PlongeeEcran";

// Effet 1 - La table de montage : des clips volent du panneau Médias vers la timeline,
// se posent avec un écrasement et un flash de coupe, les ondes sonores réagissent à la
// tête de lecture, l'aperçu change à chaque coupe, un titre tombe sur la piste V2.
// Options : plongee (true) = la caméra plonge dans l'écran d'aperçu à la fin,
//           curseur (true) = un curseur de souris guide l'action.

type Mise = {
  k: number; // taille des textes
  barreY: number;
  bin: Rect | null;
  vignette: { w: number; h: number; pos: (i: number) => { x: number; y: number } };
  mon: Rect;
  insp: Rect | null;
  tl: Rect;
  tlX: number;
  tlW: number;
  regleY: number;
  pistes: { V2: number; V1: number; A1: number };
  pisteH: number;
  transport: number | null; // y de la barre de lecture (vertical)
};

const MISES: Record<Orientation, Mise> = {
  horizontal: {
    k: 1,
    barreY: 22,
    bin: { x: 30, y: 70, w: 420, h: 562 },
    vignette: { w: 180, h: 101, pos: (i) => ({ x: 50 + (i % 2) * 195, y: 140 + Math.floor(i / 2) * 120 }) },
    mon: { x: 470, y: 70, w: 1000, h: 562 },
    insp: { x: 1490, y: 70, w: 400, h: 562 },
    tl: { x: 30, y: 655, w: 1860, h: 395 },
    tlX: 140,
    tlW: 1730,
    regleY: 670,
    pistes: { V2: 720, V1: 808, A1: 896 },
    pisteH: 76,
    transport: null,
  },
  vertical: {
    k: 1.15,
    barreY: 44,
    bin: { x: 40, y: 700, w: 1000, h: 410 },
    vignette: { w: 225, h: 126, pos: (i) => ({ x: 60 + (i % 4) * 245, y: 775 + Math.floor(i / 4) * 150 }) },
    mon: { x: 40, y: 110, w: 1000, h: 562 },
    insp: null,
    tl: { x: 40, y: 1135, w: 1000, h: 560 },
    tlX: 150,
    tlW: 870,
    regleY: 1152,
    pistes: { V2: 1215, V1: 1365, A1: 1515 },
    pisteH: 120,
    transport: 1790,
  },
  carre: {
    k: 0.95,
    barreY: 22,
    bin: null,
    vignette: { w: 180, h: 101, pos: (i) => ({ x: 120 + i * 190, y: -160 }) },
    mon: { x: 40, y: 70, w: 1000, h: 562 },
    insp: null,
    tl: { x: 40, y: 650, w: 1000, h: 400 },
    tlX: 130,
    tlW: 890,
    regleY: 665,
    pistes: { V2: 705, V1: 790, A1: 875 },
    pisteH: 72,
    transport: null,
  },
};

const LARGEURS = [250, 190, 290, 210, 270]; // largeurs d'origine sur une timeline de 1730 px

const Panneau: React.FC<{ r: Rect; children?: React.ReactNode; fond?: string }> = ({ r, children, fond = "#18181b" }) => (
  <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, background: fond, border: "1px solid #2a2a2f", borderRadius: 14, overflow: "hidden" }}>
    {children}
  </div>
);

export const TableDeMontage: React.FC<EffetProps> = ({ duree, theme, totalSecondes, options }) => {
  const f = useCurrentFrame();
  const { orientation, plan, fps } = useFormat();
  const M = MISES[orientation];
  const T = (n: number) => (n * duree) / 215; // les repères d'origine sont écrits pour 215 images
  const sec = f / fps;
  const plongee = options?.plongee !== false;
  const curseur = options?.curseur !== false;
  const C = theme.couleur;
  const K = M.k;

  const largeurs = LARGEURS.map((w) => (w / 1730) * M.tlW);
  const clipX = largeurs.map((_, i) => M.tlX + largeurs.slice(0, i).reduce((a, b) => a + b, 0));
  const tlFin = clipX[4] + largeurs[4];
  const depart = (i: number) => T(12 + i * 17);
  const VOL = T(18);
  const pose = (i: number) => f >= depart(i) + VOL;

  const tete = M.tlX + anim(f, [T(24), T(188)], [0, tlFin - M.tlX], (t) => t * t * (3 - 2 * t));
  const sous = clipX.findIndex((x, i) => pose(i) && tete >= x && tete < x + largeurs[i]);
  const titreSous = f >= T(120) && tete >= clipX[2] && tete < tlFin;
  const flashCoupe = clipX.reduce((acc, x) => {
    const d = Math.abs(tete - x);
    return acc + (d < 14 && f > T(24) ? (1 - d / 14) * 0.5 : 0);
  }, 0);
  const secondesTete = ((tete - M.tlX) / (tlFin - M.tlX)) * totalSecondes;

  const mon = M.mon;
  const vig = M.vignette;
  const centre = (i: number) => ({ x: vig.pos(i).x + vig.w / 2, y: vig.pos(i).y + vig.h / 2 });

  const contenu = (
    <AbsoluteFill style={{ fontFamily: theme.police }}>
      {/* Barre du haut */}
      <div style={{ position: "absolute", left: 30, top: M.barreY, display: "flex", gap: 10, alignItems: "center" }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <div key={c} style={{ width: 16 * K, height: 16 * K, borderRadius: 8 * K, background: c }} />
        ))}
        <div style={{ color: "#9a9aa3", fontSize: 22 * K, marginLeft: 16 }}>Projet : {theme.projet}</div>
      </div>

      {/* Médias */}
      {M.bin && (
        <Panneau r={M.bin}>
          <div style={{ color: "#d4d4d8", fontSize: 24 * K, fontWeight: 700, margin: "18px 20px" }}>Médias</div>
        </Panneau>
      )}
      {M.bin &&
        new Array(8).fill(0).map((_, i) => {
          const p = vig.pos(i);
          const parti = i < 5 && f >= depart(i);
          return (
            <div key={i} style={{ position: "absolute", left: p.x, top: p.y, width: vig.w, height: vig.h, borderRadius: 10, background: degrade(theme, i), opacity: parti ? 0.25 : 1, overflow: "hidden" }}>
              <div style={{ color: "white", fontWeight: 900, fontSize: 20 * K, margin: 10 }}>{theme.clips[i % theme.clips.length].t}</div>
            </div>
          );
        })}

      {/* Écran d'aperçu */}
      <Panneau r={mon} fond="#000">
        {sous >= 0 ? (
          <AbsoluteFill style={{ background: degrade(theme, sous), alignItems: "center", justifyContent: "center", transform: `scale(${1.05 + ((tete - clipX[sous]) / largeurs[sous]) * 0.08})` }}>
            <div style={{ position: "absolute", left: -80, top: mon.h * 0.46, width: 420, height: 420, borderRadius: 210, background: "rgba(255,255,255,0.16)" }} />
            <div style={{ position: "absolute", right: -60, top: -90, width: 320, height: 320, borderRadius: 160, background: "rgba(0,0,0,0.14)" }} />
            <div style={{ color: "white", fontSize: 130 * (mon.w / 1000), fontWeight: 900, letterSpacing: -2, textShadow: "0 8px 30px rgba(0,0,0,0.3)" }}>
              {theme.clips[sous % theme.clips.length].t}
            </div>
          </AbsoluteFill>
        ) : (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: "#55555c", fontSize: 30 }}>Glisse tes clips ici</AbsoluteFill>
        )}
        {titreSous && (
          <div style={{ position: "absolute", left: 50, bottom: 50, background: C, color: encre(C), fontSize: 44, fontWeight: 800, padding: "12px 26px", borderRadius: 10, transform: `translateX(${anim(f, [T(118), T(132)], [-600, 0], FOUET)}px)` }}>
            {theme.titre}
          </div>
        )}
        <AbsoluteFill style={{ background: "white", opacity: flashCoupe }} />
        <div style={{ position: "absolute", right: 18, top: 14, fontFamily: theme.mono, color: "white", fontSize: 22, background: "rgba(0,0,0,0.5)", padding: "4px 10px", borderRadius: 6 }}>
          {tc(secondesTete)}
        </div>
      </Panneau>

      {/* Inspecteur : curseurs d'effets qui bougent */}
      {M.insp && (
        <Panneau r={M.insp}>
          <div style={{ color: "#d4d4d8", fontSize: 24, fontWeight: 700, margin: "18px 22px" }}>Effets</div>
          {["Zoom", "Vitesse", "Couleur", "Flou", "Volume"].map((l, i) => {
            const v = 0.5 + 0.35 * Math.sin(sec * 3.33 + i * 1.3);
            return (
              <div key={l} style={{ margin: "26px 22px 0" }}>
                <div style={{ color: "#9a9aa3", fontSize: 20, marginBottom: 10 }}>{l}</div>
                <div style={{ height: 8, borderRadius: 4, background: "#2a2a2f", position: "relative" }}>
                  <div style={{ width: `${v * 100}%`, height: 8, borderRadius: 4, background: i === 1 ? C : "#5b5b66" }} />
                  <div style={{ position: "absolute", left: `calc(${v * 100}% - 10px)`, top: -6, width: 20, height: 20, borderRadius: 10, background: "white" }} />
                </div>
              </div>
            );
          })}
        </Panneau>
      )}

      {/* Timeline */}
      <Panneau r={M.tl} />
      {new Array(31).fill(0).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: M.tlX + (i * M.tlW) / 30, top: M.regleY, width: 1, height: i % 5 === 0 ? 22 : 10, background: "#55555c" }}>
          {i % (M.tlW < 1200 ? 10 : 5) === 0 && (
            <div style={{ position: "absolute", left: 6, top: -2, color: "#77777f", fontSize: 15 * K, fontFamily: theme.mono, whiteSpace: "nowrap" }}>
              {tc((i / 30) * totalSecondes)}
            </div>
          )}
        </div>
      ))}
      {(["V2", "V1", "A1"] as const).map((l) => (
        <React.Fragment key={l}>
          <div style={{ position: "absolute", left: M.tl.x + 18, top: M.pistes[l], height: M.pisteH, color: "#9a9aa3", fontSize: 24 * K, fontWeight: 700, display: "flex", alignItems: "center" }}>{l}</div>
          <div style={{ position: "absolute", left: M.tlX, top: M.pistes[l], width: M.tlW, height: M.pisteH, background: "#141417", borderRadius: 8 }} />
        </React.Fragment>
      ))}

      {/* Clips qui volent vers la timeline, puis « clac » : écrasement + trait de coupe */}
      {largeurs.map((w, i) => {
        const t0 = depart(i);
        if (f < t0) return null;
        const p = anim(f, [t0, t0 + VOL], [0, 1], FOUET);
        const b = vig.pos(i);
        const x = interpolate(p, [0, 1], [b.x, clipX[i]]);
        const y = interpolate(p, [0, 1], [b.y, M.pistes.V1]) - Math.sin(p * Math.PI) * 160;
        const ww = interpolate(p, [0, 1], [vig.w, w]);
        const hh = interpolate(p, [0, 1], [vig.h, M.pisteH]);
        const k = (f - (t0 + VOL - T(2))) / T(8);
        const ecrase = k >= 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
        const kc = (f - (t0 + VOL)) / T(10);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: ww,
                height: hh,
                borderRadius: 8,
                background: degrade(theme, i),
                border: "2px solid rgba(255,255,255,0.25)",
                transform: `scaleY(${1 - ecrase * 0.18}) scaleX(${1 + ecrase * 0.03})`,
                transformOrigin: "50% 100%",
                boxShadow: p < 1 ? "0 30px 40px rgba(0,0,0,0.6)" : "none",
                overflow: "hidden",
              }}
            >
              <div style={{ color: "white", fontWeight: 800, fontSize: 18 * K, margin: "8px 10px" }}>{theme.clips[i % theme.clips.length].t}</div>
            </div>
            {kc >= 0 && kc < 1 && (
              <div style={{ position: "absolute", left: clipX[i] - 3, top: M.pistes.V2 - 10, width: 6, height: M.pistes.A1 + M.pisteH - M.pistes.V2 + 20, background: "white", opacity: 1 - kc, boxShadow: "0 0 20px white" }} />
            )}
            {pose(i) && (
              <div style={{ position: "absolute", left: clipX[i] + 4, top: M.pistes.A1 + 6, width: w - 8, height: M.pisteH - 12, borderRadius: 6, background: "rgba(255,255,255,0.06)", display: "flex", alignItems: "center", gap: 3, overflow: "hidden", padding: "0 4px", boxSizing: "border-box" }}>
                {new Array(Math.max(1, Math.floor((w - 12) / 7))).fill(0).map((_, j) => {
                  const pres = Math.max(0, 1 - Math.abs(tete - (clipX[i] + j * 7)) / 160);
                  const h = 6 + random(`w${i}-${j}`) * (M.pisteH * 0.4) * (0.5 + 0.5 * Math.sin(sec * 15 + j)) * (0.4 + pres * 1.2);
                  return <div key={j} style={{ width: 4, height: Math.min(M.pisteH - 18, h), borderRadius: 2, background: theme.couleur2, flexShrink: 0 }} />;
                })}
              </div>
            )}
          </React.Fragment>
        );
      })}

      {/* Clip titre qui tombe sur V2 */}
      {f >= T(104) && (
        <div
          style={{
            position: "absolute",
            left: clipX[2],
            top: M.pistes.V2 + anim(f, [T(104), T(120)], [-260, 0], FOUET),
            width: tlFin - clipX[2],
            height: M.pisteH,
            borderRadius: 8,
            background: C,
            color: encre(C),
            fontWeight: 800,
            fontSize: 20 * K,
            display: "flex",
            alignItems: "center",
            paddingLeft: 12,
            boxSizing: "border-box",
            whiteSpace: "nowrap",
            overflow: "hidden",
          }}
        >
          T  Titre : « {theme.titre} »
        </div>
      )}

      {/* Tête de lecture */}
      <div style={{ position: "absolute", left: tete - 2, top: M.regleY - 2, width: 4, height: M.tl.y + M.tl.h - M.regleY - 8, background: C, boxShadow: `0 0 14px ${C}` }} />
      <div style={{ position: "absolute", left: tete - 14, top: M.regleY - 10, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: `20px solid ${C}` }} />

      {/* Barre de lecture (format vertical) */}
      {M.transport !== null && (
        <div style={{ position: "absolute", left: 0, width: plan.w, top: M.transport - 40, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}>
          <div style={{ width: 0, height: 0, borderTop: "26px solid transparent", borderBottom: "26px solid transparent", borderLeft: `44px solid ${C}` }} />
          <div style={{ fontFamily: theme.mono, color: "white", fontSize: 54 }}>{tc(secondesTete)}</div>
        </div>
      )}

      {curseur && (
        <CurseurQuiClique
          taille={K}
          points={[
            { x: mon.x + mon.w * 0.85, y: mon.y + mon.h * 0.95, t: 0, clic: false },
            { ...centre(0), t: depart(0) },
            { x: clipX[0] + largeurs[0] / 2, y: M.pistes.V1 + M.pisteH / 2, t: depart(0) + VOL },
            { x: clipX[2] + 60, y: M.pistes.V2 + M.pisteH / 2, t: T(120) },
            { x: mon.x + mon.w / 2, y: mon.y + mon.h / 2, t: T(168) },
          ]}
        />
      )}
    </AbsoluteFill>
  );

  return (
    <Plan fond="#0d0d0f">
      {plongee ? (
        <PlongeeEcran cible={mon} debut={T(176)} fin={T(214)} planW={plan.w} planH={plan.h}>
          {contenu}
        </PlongeeEcran>
      ) : (
        contenu
      )}
    </Plan>
  );
};
