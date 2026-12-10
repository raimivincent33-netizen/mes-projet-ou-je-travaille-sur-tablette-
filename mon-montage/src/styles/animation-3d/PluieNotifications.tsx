import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame } from "remotion";
import { anim, clamp, EffetProps, encre, FOUET, Orientation, useFormat } from "./outils";
import { Plan } from "./Plan";

// Effet 8 - Pluie de notifications : des bulles de notification tombent du haut,
// rebondissent et s'empilent ; chaque nouvelle pousse les autres vers le bas.
// Fond façon écran verrouillé : grosse heure, taches de couleur floues qui bougent.

const MISES: Record<Orientation, { x: number; w: number; h: number; haut: number; max: number; heureY: number }> = {
  horizontal: { x: 510, w: 900, h: 150, haut: 330, max: 4, heureY: 60 },
  vertical: { x: 70, w: 940, h: 170, haut: 640, max: 6, heureY: 180 },
  carre: { x: 90, w: 900, h: 150, haut: 330, max: 4, heureY: 50 },
};

export const PluieNotifications: React.FC<EffetProps> = ({ duree, theme, options }) => {
  const f = useCurrentFrame();
  const { orientation, plan, fps } = useFormat();
  const M = MISES[orientation];
  const sec = f / fps;
  const notifs = theme.notifications;
  const n = notifs.length;
  // Options debut / fin (fractions) : quand tombent la première et la dernière notification.
  const d0 = (options?.debut as number | undefined) ?? 0.1;
  const d1 = (options?.fin as number | undefined) ?? 0.75;
  const arrivee = (i: number) => duree * (d0 + (i * (d1 - d0)) / Math.max(1, n));
  const ressort = (i: number) => spring({ frame: f - arrivee(i), fps, config: { damping: 13, stiffness: 140, mass: 0.8 } });
  const pas = M.h + 24;
  const zoom = interpolate(f, [0, duree], [1.04, 1], clamp);
  const entree = anim(f, [0, duree * 0.12], [0, 1], FOUET);
  const heure = `09:${String(41 + Math.floor(interpolate(f, [0, duree], [0, 1.9], clamp))).padStart(2, "0")}`;

  return (
    <Plan fond={theme.fond}>
      <AbsoluteFill style={{ fontFamily: theme.police, transform: `scale(${zoom})` }}>
        {/* Taches de couleur floues */}
        <div style={{ position: "absolute", left: plan.w * 0.15 + Math.sin(sec * 0.8) * 120, top: plan.h * 0.2 + Math.cos(sec * 0.6) * 80, width: 700, height: 700, borderRadius: 350, background: theme.couleur, filter: "blur(160px)", opacity: 0.55 }} />
        <div style={{ position: "absolute", left: plan.w * 0.55 + Math.cos(sec * 0.7) * 120, top: plan.h * 0.5 + Math.sin(sec * 0.9) * 90, width: 600, height: 600, borderRadius: 300, background: theme.couleur2, filter: "blur(160px)", opacity: 0.35 }} />
        {/* Grosse heure */}
        <div style={{ position: "absolute", top: M.heureY, width: plan.w, textAlign: "center", color: "white", opacity: entree, transform: `translateY(${(1 - entree) * -60}px)` }}>
          <div style={{ fontSize: 30, fontWeight: 600, opacity: 0.8 }}>mardi 8 décembre</div>
          <div style={{ fontSize: orientation === "vertical" ? 220 : 170, fontWeight: 300, letterSpacing: -4, lineHeight: 1 }}>{heure}</div>
        </div>
        {/* Notifications */}
        {notifs.map((nt, i) => {
          if (f < arrivee(i) - 1) return null;
          const tombe = ressort(i);
          let decal = 0;
          for (let j = i + 1; j < n; j++) decal += ressort(j);
          const y = M.haut + decal * pas - (1 - tombe) * (M.haut + M.h + 80);
          const prof = decal;
          const o = interpolate(prof, [M.max - 1, M.max], [1, 0], clamp);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: M.x,
                top: y,
                width: M.w,
                height: M.h,
                borderRadius: 34,
                background: "rgba(40,40,46,0.72)",
                border: "1px solid rgba(255,255,255,0.14)",
                boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "0 34px",
                boxSizing: "border-box",
                opacity: o,
                transform: `scale(${1 - prof * 0.02}) rotate(${(1 - tombe) * (i % 2 ? 4 : -4)}deg)`,
              }}
            >
              <div style={{ width: M.h * 0.56, height: M.h * 0.56, borderRadius: M.h * 0.15, background: theme.couleur, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", color: encre(theme.couleur), fontWeight: 900, fontSize: M.h * 0.32 }}>
                {(nt.app ?? theme.marque).slice(0, 1)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "rgba(255,255,255,0.6)", fontSize: M.h * 0.16, fontWeight: 600 }}>
                  <span>{(nt.app ?? theme.marque).toUpperCase()}</span>
                  <span>maintenant</span>
                </div>
                <div style={{ color: "white", fontSize: M.h * 0.2, fontWeight: 800, marginTop: 4 }}>{nt.titre}</div>
                <div style={{ color: "rgba(255,255,255,0.85)", fontSize: M.h * 0.18, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nt.texte}</div>
              </div>
            </div>
          );
        })}
      </AbsoluteFill>
    </Plan>
  );
};
