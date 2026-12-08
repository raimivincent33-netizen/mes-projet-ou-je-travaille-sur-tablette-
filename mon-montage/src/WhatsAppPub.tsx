import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  random,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Pub WhatsApp d'environ 15 s en motion design, fond noir et vert, 1920x1080 à 60 i/s.
// Refaite d'après les 5 prompts du tutoriel, scène par scène, avec les skills :
// /logo-chute-rebond /preset-mot-qui-arrive /mouvement-fluide
// /stabilisation-mouvement /vitesse-fouets /icone-fils-pointilles-vers-le-logo
// /preset-lettres-vague-logo
// L'icône (bulle verte + trois points) est dessinée ici : ce n'est pas le logo officiel.

const GREEN = "#25D366";
const FONT = "Inter, 'Inter Display', Arial, sans-serif";

// Courbes (skills /mouvement-fluide et /vitesse-fouets)
const FLUID = Easing.bezier(0.65, 0, 0.35, 1);
const WHIP_IN = Easing.bezier(0.16, 1, 0.3, 1);
const WHIP_OUT = Easing.bezier(0.7, 0, 0.84, 0);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const anim = (
  f: number,
  range: [number, number],
  out: [number, number],
  easing = FLUID,
) => interpolate(f, range, out, { ...clamp, easing });

// Flou de mouvement proportionnel à la vitesse (/vitesse-fouets)
const blurOf = (fn: (f: number) => number, f: number, k = 0.1, max = 26) =>
  Math.min(max, Math.abs(fn(f) - fn(f - 1)) * k);

// Repères des scènes (en images, 60 i/s)
const S1 = 0; // logo + « Ta musique. » (0 à 2,5 s)
const S2 = 150; // pochettes (2,5 à 4,55 s)
const S3 = 273; // fils + playlist (4,55 à 8,1 s)
const S4 = 486; // « Appuie sur play » (8,1 à 10,8 s)
const S5 = 648; // éclatement + fin (10,8 à 15 s)
const TOTAL = 900;
const OVERLAP = 6; // la scène suivante démarre avant la fin de la précédente

// ---------------------------------------------------------------------------
// Icône : rond vert + barres d'égaliseur
// ---------------------------------------------------------------------------
const Logo: React.FC<{
  size: number;
  frame: number;
  circle?: string;
  bars?: string;
  barsOpacity?: number;
}> = ({ size, frame, circle = GREEN, bars = "#fff", barsOpacity = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
    <path d="M18 74 L8 96 L34 86 Z" fill={circle} />
    <circle cx="50" cy="50" r="50" fill={circle} />
    {[0, 1, 2].map((i) => (
      <circle
        key={i}
        cx={30 + i * 20}
        cy={50 + Math.sin(frame / 5 - i * 1.1) * 4}
        r={7.5}
        fill={bars}
        opacity={barsOpacity}
      />
    ))}
  </svg>
);

const Glow: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(circle at 50% 50%, rgba(37,211,102,0.16), rgba(0,0,0,0) 55%)",
      opacity,
    }}
  />
);

// ---------------------------------------------------------------------------
// Scène 1 : le logo tombe et rebondit, glisse à gauche, « Tes messages. » arrive
// ---------------------------------------------------------------------------
const FALL = { damping: 11, stiffness: 140, mass: 0.9 };
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  // /logo-chute-rebond
  const fallY = (fr: number) =>
    interpolate(spring({ frame: fr, fps, config: FALL }), [0, 1], [-640, 0]);
  let impact = 0;
  for (let i = 0; i < 90; i++) {
    if (spring({ frame: i, fps, config: FALL }) >= 1) {
      impact = i;
      break;
    }
  }
  const k = f - impact;
  const squash = k >= 0 && k < 10 ? Math.sin((k / 10) * Math.PI) : 0;

  // Glisse vers la gauche en rétrécissant (/mouvement-fluide)
  const p = anim(f, [52, 92], [0, 1]);
  const logoX = -360 * p;
  const logoScale = 1 - 0.45 * p;

  // /preset-mot-qui-arrive variante 2 : « Ta » par la gauche, « musique. » par la droite
  const taX = (fr: number) => anim(fr, [68, 94], [-1500, 0], WHIP_IN);
  const muX = (fr: number) => anim(fr, [72, 98], [1500, 0], WHIP_IN);

  // Sortie : part vers le haut, vite, avec un zoom (/vitesse-fouets)
  const exitY = (fr: number) => anim(fr, [148, 162], [0, -1300], WHIP_OUT);
  const exitScale = anim(f, [148, 162], [1, 1.6], WHIP_OUT);
  const drift = 1 + f * 0.0004; // la caméra ne reste jamais figée

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Glow />
      <AbsoluteFill
        style={{
          transform: `translateY(${exitY(f)}px) scale(${exitScale * drift})`,
          filter: `blur(${blurOf(exitY, f, 0.05)}px)`,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 960 - 150,
            top: 540 - 150,
            transform: `translate(${logoX}px, ${fallY(f)}px) scale(${logoScale}) scaleX(${1 + squash * 0.06}) scaleY(${1 - squash * 0.08})`,
            transformOrigin: "50% 100%",
            filter: `blur(${blurOf(fallY, f, 0.06, 12)}px)`,
          }}
        >
          <Logo size={300} frame={f} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 960 - 360 + 82 + 46,
            top: 540 - 90,
            display: "flex",
            gap: 34,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 150,
            color: "white",
            letterSpacing: -3,
            lineHeight: "180px",
          }}
        >
          <span
            style={{
              transform: `translateX(${taX(f)}px)`,
              filter: `blur(${blurOf(taX, f)}px)`,
              opacity: f < 68 ? 0 : 1,
            }}
          >
            Tes
          </span>
          <span
            style={{
              transform: `translateX(${muX(f)}px)`,
              filter: `blur(${blurOf(muX, f)}px)`,
              opacity: f < 72 ? 0 : 1,
            }}
          >
            messages<span style={{ color: GREEN }}>.</span>
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 2 : cartes de messages (texte, photo, vocal...) qui arrivent par la droite et se cognent
// ---------------------------------------------------------------------------
const COVER = 250;
const GAP = 28;
const RECOIL = 22;

const CoverArt: React.FC<{ i: number }> = ({ i }) => {
  const label = ["Message", "Photo", "Vocal", "Appel vidéo", "Position", "Lu"][i];
  const card: React.CSSProperties = {
    width: COVER,
    height: COVER,
    borderRadius: 22,
    overflow: "hidden",
    position: "relative",
    boxShadow: "0 30px 60px rgba(0,0,0,0.6)",
    fontFamily: FONT,
  };
  const arts = [
    // Message texte
    <div key="0" style={{ ...card, background: "#075E54" }}>
      <div style={{ position: "absolute", left: 22, top: 70, background: "white", borderRadius: "18px 18px 18px 4px", padding: "14px 20px", fontSize: 30, fontWeight: 700, color: "#111" }}>Coucou !</div>
      <div style={{ position: "absolute", right: 22, top: 150, background: "#DCF8C6", borderRadius: "18px 18px 4px 18px", padding: "14px 20px", fontSize: 30, fontWeight: 700, color: "#111" }}>Salut !</div>
    </div>,
    // Photo
    <div key="1" style={{ ...card, background: "linear-gradient(180deg,#ff9e5e,#ffd166)" }}>
      <div style={{ position: "absolute", left: 150, top: 60, width: 60, height: 60, borderRadius: 30, background: "#fff3c4" }} />
      <div style={{ position: "absolute", left: -40, top: 140, width: 200, height: 200, background: "#2a9d8f", transform: "rotate(45deg)" }} />
      <div style={{ position: "absolute", left: 110, top: 160, width: 200, height: 200, background: "#21867a", transform: "rotate(45deg)" }} />
    </div>,
    // Note vocale
    <div key="2" style={{ ...card, background: "#DCF8C6" }}>
      <div style={{ position: "absolute", left: 24, top: 100, width: 50, height: 50, borderRadius: 25, background: GREEN }} />
      {new Array(12).fill(0).map((_, k) => (
        <div key={k} style={{ position: "absolute", left: 90 + k * 12, top: 125 - (8 + ((k * 37) % 30)) / 2, width: 6, height: 8 + ((k * 37) % 30), borderRadius: 3, background: "#128C7E" }} />
      ))}
      <div style={{ position: "absolute", left: 90, top: 160, fontSize: 24, color: "#555" }}>0:12</div>
    </div>,
    // Appel vidéo
    <div key="3" style={{ ...card, background: "linear-gradient(160deg,#5b2bd6,#2d136b)" }}>
      <div style={{ position: "absolute", left: 60, top: 95, width: 90, height: 64, borderRadius: 14, background: "white" }} />
      <div style={{ position: "absolute", left: 150, top: 104, width: 0, height: 0, borderRight: "40px solid white", borderTop: "23px solid transparent", borderBottom: "23px solid transparent" }} />
    </div>,
    // Position
    <div key="4" style={{ ...card, background: "repeating-linear-gradient(0deg,#e9f1e4 0 40px,#d5e3cc 40px 44px), #e9f1e4" }}>
      <div style={{ position: "absolute", left: 0, top: 150, width: COVER, height: 22, background: "#ffd166", transform: "rotate(-18deg)" }} />
      <div style={{ position: "absolute", left: 98, top: 70, width: 54, height: 54, borderRadius: "50% 50% 50% 0", background: "#e63946", transform: "rotate(-45deg)" }} />
      <div style={{ position: "absolute", left: 116, top: 88, width: 18, height: 18, borderRadius: 9, background: "white" }} />
    </div>,
    // Lu (double coche bleue)
    <div key="5" style={{ ...card, background: "#0b2e2a" }}>
      <svg width={250} height={250} viewBox="0 0 250 250" style={{ position: "absolute" }}>
        <path d="M50 130 L85 165 L150 90 M110 150 L125 165 L190 90" stroke="#34B7F1" strokeWidth={16} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>,
  ];
  const dark = i === 2 || i === 4;
  return (
    <div style={{ position: "relative" }}>
      {arts[i]}
      <div style={{ position: "absolute", left: 18, top: 14, fontFamily: FONT, fontWeight: 800, fontSize: 28, color: dark ? "#111" : "white" }}>
        {label}
      </div>
    </div>
  );
};

const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = (1920 - (6 * COVER + 5 * GAP)) / 2;
  const arrive = (i: number) => 8 + i * 13;
  const LAND = 16;

  // Caméra qui avance doucement + sortie en fouet vers la gauche
  const cam = anim(f, [0, 123], [1, 1.08]);
  const exitX = (fr: number) => anim(fr, [117, 131], [0, -2600], WHIP_OUT);

  return (
    <AbsoluteFill>
      <Glow />
      <AbsoluteFill
        style={{
          transform: `translateX(${exitX(f)}px) scale(${cam})`,
          filter: `blur(${blurOf(exitX, f, 0.05)}px)`,
        }}
      >
        {new Array(6).fill(0).map((_, i) => {
          // Place finale de la pochette (avant les reculs)
          const base = start + i * (COVER + GAP) + RECOIL * (5 - i);
          const x = (fr: number) =>
            anim(fr, [arrive(i), arrive(i) + LAND], [2100, base], WHIP_IN);
          // À chaque nouveau choc, les pochettes déjà posées reculent un peu
          let recoil = 0;
          for (let j = i + 1; j < 6; j++) {
            recoil += spring({
              frame: f - (arrive(j) + LAND - 4),
              fps,
              config: { damping: 13, stiffness: 180 },
            });
          }
          const hit = f - (arrive(i) + LAND - 4);
          const tilt = hit >= 0 && hit < 14 ? Math.sin((hit / 14) * Math.PI) * -3 : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top: 540 - COVER / 2,
                transform: `translateX(${x(f) - RECOIL * recoil}px) rotate(${tilt}deg)`,
                filter: `blur(${blurOf(x, f, 0.08)}px)`,
                opacity: f < arrive(i) ? 0 : 1,
              }}
            >
              <CoverArt i={i} />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 3 : contacts reliés au logo par des fils + panneau « Tes discussions »
// ---------------------------------------------------------------------------
const STYLES = [
  { n: "Maman", c: "#ff3d9a" },
  { n: "Papa", c: "#3a86ff" },
  { n: "Sarah", c: "#ffb703" },
  { n: "Léo", c: "#8338ec" },
  { n: "Bureau", c: "#f1faee" },
  { n: "Famille", c: "#25D366" },
  { n: "Foot", c: "#e63946" },
];
const TRACKS = [
  { t: "Famille", m: "Maman : On mange à 20h", c: "#25D366", d: "18:02", u: 3 },
  { t: "Sarah", m: "Tu viens ce soir ?", c: "#ffb703", d: "17:48", u: 1 },
  { t: "Foot", m: "Match demain 10h !", c: "#e63946", d: "17:30", u: 5 },
  { t: "Léo", m: "Note vocale (0:12)", c: "#8338ec", d: "16:55", u: 0 },
  { t: "Bureau", m: "Réunion décalée à 15h", c: "#9aa5a0", d: "15:20", u: 2 },
];
const LOGO3 = { x: 900, y: 540, r: 105 };
const ICON_X = 400;

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const wireStart = (i: number) => 28 + i * 8;
  const WIRE = 30;
  let pulse = 0;
  STYLES.forEach((_, i) => {
    const t = f - (wireStart(i) + WIRE);
    if (t >= 0 && t < 12) pulse += Math.sin((t / 12) * Math.PI) * 0.05;
  });
  const logoIn = spring({ frame: f - 4, fps, config: { damping: 14 } });

  // Zoom / dézoom fluide : vers la gauche, puis vers la droite, puis retour
  const keys = [24, 80, 150, 205];
  const camScale = interpolate(f, keys, [1, 1.16, 1.14, 1.02], { ...clamp, easing: FLUID });
  const camX = interpolate(f, keys, [0, 170, -240, 0], { ...clamp, easing: FLUID });

  // Sortie en fouet vers le haut
  const exitY = (fr: number) => anim(fr, [207, 220], [0, -1300], WHIP_OUT);

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Glow opacity={0.8} />
      <AbsoluteFill
        style={{
          transform: `translateY(${exitY(f)}px) translateX(${camX}px) scale(${camScale})`,
          filter: `blur(${blurOf(exitY, f, 0.05)}px)`,
        }}
      >
        {/* Fils en pointillés (/icone-fils-pointilles-vers-le-logo) */}
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          {STYLES.map((s, i) => {
            const y1 = 540 + (i - 3) * 118;
            const x1 = ICON_X + 44;
            const x2 = LOGO3.x - LOGO3.r + 4;
            const d = `M ${x1} ${y1} C ${x1 + 260} ${y1}, ${x2 - 260} ${LOGO3.y}, ${x2} ${LOGO3.y}`;
            const p = anim(f, [wireStart(i), wireStart(i) + WIRE], [0, 1]);
            return (
              <g key={s.n}>
                <mask id={`wire${i}`}>
                  <path d={d} stroke="white" strokeWidth={12} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
                </mask>
                <path d={d} mask={`url(#wire${i})`} stroke={s.c} strokeWidth={5} strokeDasharray="2 13" strokeLinecap="round" fill="none" opacity={0.9} />
              </g>
            );
          })}
        </svg>

        {/* Colonne d'icônes de styles */}
        {STYLES.map((s, i) => {
          const y = 540 + (i - 3) * 118;
          const inX = anim(f, [i * 3, i * 3 + 24], [-500, 0], WHIP_IN);
          return (
            <div
              key={s.n}
              style={{
                position: "absolute",
                left: ICON_X + 44 - 300,
                top: y - 44,
                transform: `translateX(${inX}px)`,
                display: "flex",
                alignItems: "center",
                flexDirection: "row-reverse",
                gap: 22,
              }}
            >
              <div
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  border: `5px solid ${s.c}`,
                  background: "#111",
                  color: s.c,
                  fontSize: 40,
                  fontWeight: 800,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {s.n[0]}
              </div>
              <div style={{ color: "white", fontSize: 34, fontWeight: 600, width: 190, textAlign: "right" }}>
                {s.n}
              </div>
            </div>
          );
        })}

        {/* Logo au centre */}
        <div
          style={{
            position: "absolute",
            left: LOGO3.x - LOGO3.r,
            top: LOGO3.y - LOGO3.r,
            transform: `scale(${logoIn * (1 + pulse)})`,
            filter: `drop-shadow(0 0 ${30 + pulse * 600}px rgba(37,211,102,0.6))`,
          }}
        >
          <Logo size={LOGO3.r * 2} frame={f} />
        </div>

        {/* Panneau « Tes discussions » */}
        <div
          style={{
            position: "absolute",
            left: 1180,
            top: 230,
            width: 620,
            height: 620,
            borderRadius: 28,
            background: "#111b21",
            border: "1px solid #233138",
            padding: 34,
            boxSizing: "border-box",
            transform: `translateX(${anim(f, [70, 100], [900, 0], WHIP_IN)}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ color: "white", fontSize: 44, fontWeight: 800 }}>Tes discussions</div>
              <div style={{ color: "#8696a0", fontSize: 26, marginTop: 4 }}>11 messages non lus</div>
            </div>
            <div style={{ width: 76, height: 76, borderRadius: 22, background: GREEN, color: "#111", fontSize: 54, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
              +
            </div>
          </div>
          {TRACKS.map((t, i) => {
            const a = 100 + i * 12;
            const o = anim(f, [a, a + 14], [0, 1]);
            return (
              <div
                key={t.t}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  marginTop: i === 0 ? 30 : 18,
                  opacity: o,
                  transform: `translateX(${(1 - o) * 80}px)`,
                }}
              >
                <div style={{ width: 62, height: 62, borderRadius: 31, background: t.c, color: "#111", fontSize: 30, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {t.t[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "white", fontSize: 30, fontWeight: 700 }}>{t.t}</div>
                  <div style={{ color: "#8696a0", fontSize: 22 }}>{t.m}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <div style={{ color: t.u ? GREEN : "#8696a0", fontSize: 22 }}>{t.d}</div>
                  {t.u > 0 && (
                    <div style={{ minWidth: 34, height: 34, borderRadius: 17, background: GREEN, color: "#111", fontSize: 20, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {t.u}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 4 : « Envoie un message » en vague, « et » / « c'est envoyé », le rond grandit
// ---------------------------------------------------------------------------
const PHRASE = "Envoie un message";
const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoIn = spring({ frame: f - 28, fps, config: { damping: 12 } });
  const et = spring({ frame: f - 58, fps, config: { damping: 13 } });
  const parti = spring({ frame: f - 68, fps, config: { damping: 13 } });
  // Le rond vert grandit jusqu'à remplir l'écran
  const grow = anim(f, [112, 164], [1, 10.4], Easing.bezier(0.7, 0, 0.2, 1));
  const textOut = anim(f, [104, 120], [1, 0]);
  const cam = 1 + f * 0.0005;

  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Glow />
      <AbsoluteFill style={{ transform: `scale(${cam})` }}>
        {/* /preset-lettres-vague-logo */}
        <div
          style={{
            position: "absolute",
            top: 230,
            width: "100%",
            display: "flex",
            justifyContent: "center",
            fontSize: 124,
            fontWeight: 800,
            color: "white",
            opacity: textOut,
          }}
        >
          {PHRASE.split("").map((ch, i) => {
            const s = spring({ frame: f - (4 + i * 3), fps, config: { damping: 12 } });
            const settle = Math.max(0, 1 - Math.max(0, f - (4 + i * 3)) / 70);
            const wave = Math.sin(f / 8 - i * 0.5) * 9 * settle;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  width: ch === " " ? 36 : undefined,
                  transform: `translateY(${(1 - s) * 60 + wave}px) scale(${0.6 + 0.4 * s})`,
                  opacity: s,
                  color: i >= 10 ? GREEN : "white",
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>

        {/* Logo + mots autour */}
        <div
          style={{
            position: "absolute",
            left: 960 - 110,
            top: 640 - 110,
            transform: `scale(${logoIn * grow})`,
          }}
        >
          <Logo size={220} frame={f} barsOpacity={anim(f, [112, 128], [1, 0])} />
        </div>
        <div
          style={{
            position: "absolute",
            right: 1920 - (960 - 150),
            top: 640 - 55,
            fontSize: 92,
            fontWeight: 800,
            color: "white",
            opacity: et * textOut,
            transform: `translateX(${(1 - et) * -300}px)`,
          }}
        >
          et
        </div>
        <div
          style={{
            position: "absolute",
            left: 960 + 150,
            top: 640 - 55,
            fontSize: 92,
            fontWeight: 800,
            color: "white",
            opacity: parti * textOut,
            transform: `translateX(${(1 - parti) * 300}px)`,
          }}
        >
          c'est envoyé
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 5 : sur l'écran vert, logo et texte éclatent en petits morceaux,
// puis le logo revient au centre avec « Ta musique, partout. »
// ---------------------------------------------------------------------------
const SHARDS = new Array(520).fill(0).map((_, i) => {
  const ox = 960 + (random(`ox${i}`) - 0.5) * 760;
  const oy = 520 + (random(`oy${i}`) - 0.5) * 380;
  const ang = Math.atan2(oy - 540, ox - 960) + (random(`a${i}`) - 0.5) * 1.2;
  return {
    ox,
    oy,
    ang,
    dist: 500 + random(`d${i}`) * 1300,
    zoom: 1 + random(`z${i}`) * 7, // certains morceaux viennent vers l'écran
    size: 4 + random(`s${i}`) * 11,
    rot: (random(`r${i}`) - 0.5) * 1440,
    delay: random(`t${i}`) * 14,
    tri: random(`k${i}`) > 0.5,
  };
});

const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();

  const BURST = 34;
  const showWhole = f < BURST;
  const appear = spring({ frame: f - 2, fps, config: { damping: 14 } });
  // Les 20 premières images, on laisse voir le rond vert de la scène 4 finir de remplir l'écran
  const bg = f < 20 ? "transparent" : interpolateColors(f, [50, 110], [GREEN, "#000000"]);
  const shardColor = interpolateColors(f, [50, 110], ["#000000", GREEN]);

  // Retour du logo au centre (/logo-chute-rebond en douceur) + phrase (/preset-mot-qui-arrive v1)
  const back = spring({ frame: f - 136, fps, config: { damping: 12 } });
  const words = ["Tes", "messages,", "partout."];
  const drift = 1 + Math.max(0, f - 136) * 0.0014;

  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT, overflow: "hidden" }}>
      {showWhole && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${appear * (1 + f * 0.002)})` }}>
          <Logo size={200} frame={f} circle="#000" bars={GREEN} />
          <div style={{ fontSize: 120, fontWeight: 800, color: "#000", marginTop: 24 }}>Tes messages.</div>
        </AbsoluteFill>
      )}

      {/* Éclatement lent, beaucoup d'éclats (/vitesse-fouets + /mouvement-fluide) */}
      {!showWhole &&
        f < 150 &&
        SHARDS.map((s, i) => {
          const t = anim(f, [BURST + s.delay, BURST + s.delay + 110], [0, 1], Easing.out(Easing.cubic));
          const x = s.ox + Math.cos(s.ang) * s.dist * t;
          const y = s.oy + Math.sin(s.ang) * s.dist * t;
          const sc = 1 + (s.zoom - 1) * t;
          const o = anim(f, [BURST + 70, BURST + 115], [1, 0]);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                width: s.size,
                height: s.size,
                background: shardColor,
                clipPath: s.tri ? "polygon(50% 0,100% 100%,0 100%)" : undefined,
                transform: `scale(${sc}) rotate(${s.rot * t}deg)`,
                opacity: o,
              }}
            />
          );
        })}

      {f >= 136 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${drift})` }}>
          <Glow />
          <div style={{ transform: `translateY(${(1 - back) * -500 + Math.sin(f / 18) * 8}px) scale(${back})` }}>
            <Logo size={240} frame={f} />
          </div>
          <div style={{ display: "flex", gap: 26, marginTop: 40 }}>
            {words.map((w, i) => {
              const s = spring({ frame: f - 152 - i * 6, fps, config: { damping: 200 } });
              return (
                <div
                  key={w}
                  style={{
                    fontSize: 92,
                    fontWeight: 800,
                    color: i === 2 ? GREEN : "white",
                    opacity: s,
                    transform: `translateY(${(1 - s) * 70 + Math.sin(f / 18 + 1 + i * 0.6) * 6}px)`,
                  }}
                >
                  {w}
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
export const WhatsAppPub: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence from={S1} durationInFrames={S2 - S1 + 14}>
      <Scene1 />
    </Sequence>
    <Sequence from={S2 - OVERLAP} durationInFrames={S3 - S2 + 14}>
      <Scene2 />
    </Sequence>
    <Sequence from={S3 - OVERLAP} durationInFrames={S4 - S3 + 14}>
      <Scene3 />
    </Sequence>
    <Sequence from={S4 - OVERLAP} durationInFrames={S5 - S4 + OVERLAP}>
      <Scene4 />
    </Sequence>
    <Sequence from={S5 - 24} durationInFrames={TOTAL - S5 + 24}>
      <Scene5 />
    </Sequence>
  </AbsoluteFill>
);

export const WHATSAPP_PUB_FRAMES = TOTAL;
