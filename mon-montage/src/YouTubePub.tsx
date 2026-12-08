import React, { useMemo } from "react";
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
import { ThreeCanvas } from "@remotion/three";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

// Pub YouTube de 15 s (essai personnel), thème « Créateurs ».
// Style : mélange « Motion pub » (fond noir, coups de fouet) + « 3D brillant » (logo en 3D).
// 1920x1080 à 60 i/s (rendu final possible en 4K avec --scale=2).
// Skills : /logo-chute-rebond /preset-mot-qui-arrive /mouvement-fluide /vitesse-fouets
// /icone-fils-pointilles-vers-le-logo /preset-lettres-vague-logo /stabilisation-mouvement

const RED = "#FF0000";
const FONT = "Inter, 'Inter Display', Arial, sans-serif";

const FLUID = Easing.bezier(0.65, 0, 0.35, 1);
const WHIP_IN = Easing.bezier(0.16, 1, 0.3, 1);
const WHIP_OUT = Easing.bezier(0.7, 0, 0.84, 0);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const anim = (f: number, r: [number, number], o: [number, number], easing = FLUID) =>
  interpolate(f, r, o, { ...clamp, easing });
const blurOf = (fn: (f: number) => number, f: number, k = 0.1, max = 26) =>
  Math.min(max, Math.abs(fn(f) - fn(f - 1)) * k);
const fmt = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");

// Repères (images à 60 i/s)
const S1 = 0; // logo 3D + « Lance ta chaîne. »
const S2 = 150; // miniatures
const S3 = 300; // fils + panneau « Ta chaîne »
const S4 = 480; // bouton S'abonner
const S5 = 630; // « Publie ta première vidéo »
const S6 = 750; // éclatement + fin
const TOTAL = 900;
const OVERLAP = 6;

// ---------------------------------------------------------------------------
// Logo YouTube en 2D (rectangle arrondi rouge + triangle blanc)
// ---------------------------------------------------------------------------
const YTLogo: React.FC<{
  width: number;
  body?: string;
  play?: string;
  playOpacity?: number;
}> = ({ width, body = RED, play = "#fff", playOpacity = 1 }) => (
  <svg width={width} height={width * 0.7} viewBox="0 0 100 70">
    <rect x="0" y="0" width="100" height="70" rx="20" fill={body} />
    <path d="M40 20 L40 50 L66 35 Z" fill={play} opacity={playOpacity} />
  </svg>
);

// ---------------------------------------------------------------------------
// Logo YouTube en 3D
// ---------------------------------------------------------------------------
const YTLogo3D: React.FC = () => {
  const tri = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0.52);
    s.lineTo(-0.42, -0.52);
    s.lineTo(0.62, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
  }, []);
  return (
    <group>
      <RoundedBox args={[3.2, 2.24, 0.7]} radius={0.5} smoothness={10}>
        <meshPhysicalMaterial color={RED} roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} />
      </RoundedBox>
      <mesh geometry={tri} position={[0.02, 0, 0.32]}>
        <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} />
      </mesh>
    </group>
  );
};

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.8} />
    <directionalLight position={[3, 5, 8]} intensity={2.4} />
    <pointLight position={[-6, 2, 5]} intensity={60} color="#ff7a7a" />
    <pointLight position={[6, -3, 6]} intensity={45} color="#ffffff" />
  </>
);

const Glow: React.FC<{ opacity?: number }> = ({ opacity = 1 }) => (
  <AbsoluteFill
    style={{
      background: "radial-gradient(circle at 50% 50%, rgba(255,0,0,0.16), rgba(0,0,0,0) 55%)",
      opacity,
    }}
  />
);

// Unités 3D -> pixels (caméra z = 10, fov 40, hauteur 1080 px)
const PX = 1080 / (2 * 10 * Math.tan((20 * Math.PI) / 180));

// ---------------------------------------------------------------------------
// Scène 1 : le logo 3D tombe, rebondit, glisse à gauche ; « Lance ta chaîne. »
// ---------------------------------------------------------------------------
const FALL = { damping: 11, stiffness: 140, mass: 0.9 };
const Scene1: React.FC = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const s = spring({ frame: f, fps, config: FALL });
  let impact = 0;
  for (let i = 0; i < 90; i++) {
    if (spring({ frame: i, fps, config: FALL }) >= 1) {
      impact = i;
      break;
    }
  }
  const k = f - impact;
  const squash = k >= 0 && k < 10 ? Math.sin((k / 10) * Math.PI) : 0;
  const y = interpolate(s, [0, 1], [5.5, 0]);
  const p = anim(f, [54, 94], [0, 1]);
  const x = -3.35 * p;
  const sc = 1 - 0.4 * p;
  const rotY = (1 - s) * Math.PI * 2 + Math.sin(f / 22) * 0.22;
  const rotX = Math.sin(f / 30) * 0.08;

  const w1 = (fr: number) => anim(fr, [68, 94], [-1600, 0], WHIP_IN);
  const w2 = (fr: number) => anim(fr, [71, 97], [-1600, 0], WHIP_IN);
  const w3 = (fr: number) => anim(fr, [74, 100], [1600, 0], WHIP_IN);
  const exitY = (fr: number) => anim(fr, [146, 160], [0, -1300], WHIP_OUT);
  const exitScale = anim(f, [146, 160], [1, 1.6], WHIP_OUT);
  const drift = 1 + f * 0.0004;
  const textLeft = 960 + x * PX + 1.6 * sc * PX + 50;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Glow />
      <AbsoluteFill
        style={{
          transform: `translateY(${exitY(f)}px) scale(${exitScale * drift})`,
          filter: `blur(${blurOf(exitY, f, 0.05)}px)`,
        }}
      >
        <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 10], fov: 40 }}>
          <Lights />
          <group
            position={[x, y, 0]}
            rotation={[rotX, rotY, 0]}
            scale={[sc * (1 + squash * 0.06), sc * (1 - squash * 0.08), sc]}
          >
            <YTLogo3D />
          </group>
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            left: textLeft,
            top: 540 - 85,
            display: "flex",
            gap: 30,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 130,
            color: "white",
            letterSpacing: -3,
            lineHeight: "170px",
          }}
        >
          {[
            { w: "Lance", fn: w1, t: 68 },
            { w: "ta", fn: w2, t: 71 },
            { w: "chaîne", fn: w3, t: 74 },
          ].map(({ w, fn, t }) => (
            <span
              key={w}
              style={{
                transform: `translateX(${fn(f)}px)`,
                filter: `blur(${blurOf(fn, f)}px)`,
                opacity: f < t ? 0 : 1,
              }}
            >
              {w}
              {w === "chaîne" && <span style={{ color: RED }}>.</span>}
            </span>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 2 : miniatures de vidéos qui arrivent par la droite et se cognent
// ---------------------------------------------------------------------------
const TW = 270;
const TH = 152;
const GAP = 24;
const RECOIL = 20;
const THUMBS = [
  { t: "Gaming", v: "84 k vues", d: "12:04", a: "#7b2ff7", b: "#00d4ff" },
  { t: "Cuisine", v: "21 k vues", d: "8:30", a: "#ff7a1a", b: "#ffd166" },
  { t: "Vlog", v: "9,4 k vues", d: "14:12", a: "#06d6a0", b: "#118ab2" },
  { t: "Musique", v: "310 k vues", d: "3:45", a: "#ff3d9a", b: "#7b2ff7" },
  { t: "Tuto", v: "56 k vues", d: "10:58", a: "#3a86ff", b: "#8ecae6" },
  { t: "Sport", v: "17 k vues", d: "6:21", a: "#e63946", b: "#ffb703" },
];

const Thumb: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  const t = THUMBS[i];
  return (
    <div style={{ width: TW, fontFamily: FONT }}>
      <div
        style={{
          width: TW,
          height: TH,
          borderRadius: 16,
          overflow: "hidden",
          position: "relative",
          background: `linear-gradient(135deg, ${t.a}, ${t.b})`,
          boxShadow: "0 24px 50px rgba(0,0,0,0.6)",
        }}
      >
        <div style={{ position: "absolute", left: -30, top: 70, width: 140, height: 140, borderRadius: 70, background: "rgba(255,255,255,0.18)" }} />
        <div style={{ position: "absolute", right: -20, top: -40, width: 120, height: 120, borderRadius: 60, background: "rgba(0,0,0,0.15)" }} />
        <div style={{ position: "absolute", left: 18, top: 14, color: "white", fontSize: 34, fontWeight: 900, textShadow: "0 3px 10px rgba(0,0,0,0.35)" }}>
          {t.t.toUpperCase()}
        </div>
        <div style={{ position: "absolute", right: 10, bottom: 14, background: "rgba(0,0,0,0.8)", color: "white", fontSize: 18, fontWeight: 700, padding: "2px 8px", borderRadius: 6 }}>
          {t.d}
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, height: 6, width: TW * (0.25 + 0.6 * ((Math.sin(f / 30 + i) + 1) / 2)), background: RED }} />
      </div>
      <div style={{ color: "white", fontSize: 24, fontWeight: 700, marginTop: 14 }}>Ma vidéo {t.t.toLowerCase()}</div>
      <div style={{ color: "#aaa", fontSize: 20, marginTop: 4 }}>{t.v}</div>
    </div>
  );
};

const Scene2: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = (1920 - (6 * TW + 5 * GAP)) / 2;
  const arrive = (i: number) => 8 + i * 13;
  const LAND = 16;
  const cam = anim(f, [0, 150], [1, 1.08]);
  const exitX = (fr: number) => anim(fr, [144, 158], [0, -2600], WHIP_OUT);

  return (
    <AbsoluteFill>
      <Glow />
      <AbsoluteFill
        style={{
          transform: `translateX(${exitX(f)}px) scale(${cam})`,
          filter: `blur(${blurOf(exitX, f, 0.05)}px)`,
        }}
      >
        <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: FONT, fontSize: 64, fontWeight: 800, color: "white", opacity: anim(f, [70, 95], [0, 1]) }}>
          Filme ce que tu aimes<span style={{ color: RED }}>.</span>
        </div>
        {THUMBS.map((_, i) => {
          const base = start + i * (TW + GAP) + RECOIL * (5 - i);
          const x = (fr: number) => anim(fr, [arrive(i), arrive(i) + LAND], [2100, base], WHIP_IN);
          let recoil = 0;
          for (let j = i + 1; j < 6; j++) {
            recoil += spring({ frame: f - (arrive(j) + LAND - 4), fps, config: { damping: 13, stiffness: 180 } });
          }
          const hit = f - (arrive(i) + LAND - 4);
          const tilt = hit >= 0 && hit < 14 ? Math.sin((hit / 14) * Math.PI) * -3 : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top: 430,
                transform: `translateX(${x(f) - RECOIL * recoil}px) rotate(${tilt}deg)`,
                filter: `blur(${blurOf(x, f, 0.08)}px)`,
                opacity: f < arrive(i) ? 0 : 1,
              }}
            >
              <Thumb i={i} f={f} />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 3 : thèmes reliés au logo par des fils + panneau « Ta chaîne »
// ---------------------------------------------------------------------------
const THEMES = [
  { n: "Gaming", c: "#7b2ff7" },
  { n: "Musique", c: "#ff3d9a" },
  { n: "Cuisine", c: "#ff7a1a" },
  { n: "Vlog", c: "#06d6a0" },
  { n: "Tuto", c: "#3a86ff" },
  { n: "Sport", c: "#ffb703" },
  { n: "Humour", c: "#f1faee" },
];
const LOGO3 = { x: 900, y: 540, w: 240 };
const ICON_X = 400;

const Scene3: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wireStart = (i: number) => 28 + i * 8;
  const WIRE = 30;
  let pulse = 0;
  THEMES.forEach((_, i) => {
    const t = f - (wireStart(i) + WIRE);
    if (t >= 0 && t < 12) pulse += Math.sin((t / 12) * Math.PI) * 0.05;
  });
  const logoIn = spring({ frame: f - 4, fps, config: { damping: 14 } });
  const keys = [24, 85, 150, 172];
  const camScale = interpolate(f, keys, [1, 1.16, 1.14, 1.04], { ...clamp, easing: FLUID });
  const camX = interpolate(f, keys, [0, 170, -240, -60], { ...clamp, easing: FLUID });
  const exitY = (fr: number) => anim(fr, [172, 186], [0, -1300], WHIP_OUT);
  const count = (to: number) => anim(f, [100, 170], [0, to], Easing.out(Easing.cubic));
  const stats = [
    { l: "Abonnés", v: fmt(count(12480)) },
    { l: "Vues", v: `${(count(1.2)).toFixed(1).replace(".", ",")} M` },
    { l: "J'aime", v: `${Math.round(count(86))} k` },
  ];

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Glow opacity={0.8} />
      <AbsoluteFill
        style={{
          transform: `translateY(${exitY(f)}px) translateX(${camX}px) scale(${camScale})`,
          filter: `blur(${blurOf(exitY, f, 0.05)}px)`,
        }}
      >
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          {THEMES.map((s, i) => {
            const y1 = 540 + (i - 3) * 118;
            const x1 = ICON_X + 44;
            const x2 = LOGO3.x - LOGO3.w / 2 + 6;
            const d = `M ${x1} ${y1} C ${x1 + 260} ${y1}, ${x2 - 260} ${LOGO3.y}, ${x2} ${LOGO3.y}`;
            const p = anim(f, [wireStart(i), wireStart(i) + WIRE], [0, 1]);
            return (
              <g key={s.n}>
                <mask id={`ytwire${i}`}>
                  <path d={d} stroke="white" strokeWidth={12} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />
                </mask>
                <path d={d} mask={`url(#ytwire${i})`} stroke={s.c} strokeWidth={5} strokeDasharray="2 13" strokeLinecap="round" fill="none" opacity={0.9} />
              </g>
            );
          })}
        </svg>
        {THEMES.map((s, i) => {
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
              <div style={{ width: 88, height: 88, borderRadius: 44, border: `5px solid ${s.c}`, background: "#111", color: s.c, fontSize: 40, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {s.n[0]}
              </div>
              <div style={{ color: "white", fontSize: 34, fontWeight: 600, width: 190, textAlign: "right" }}>{s.n}</div>
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: LOGO3.x - LOGO3.w / 2,
            top: LOGO3.y - LOGO3.w * 0.35,
            transform: `scale(${logoIn * (1 + pulse)})`,
            filter: `drop-shadow(0 0 ${30 + pulse * 600}px rgba(255,0,0,0.6))`,
          }}
        >
          <YTLogo width={LOGO3.w} />
        </div>
        {/* Panneau « Ta chaîne » */}
        <div
          style={{
            position: "absolute",
            left: 1180,
            top: 250,
            width: 600,
            height: 580,
            borderRadius: 28,
            background: "#181818",
            border: "1px solid #2c2c2c",
            padding: 36,
            boxSizing: "border-box",
            transform: `translateX(${anim(f, [70, 100], [900, 0], WHIP_IN)}px)`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <div style={{ width: 90, height: 90, borderRadius: 45, background: "linear-gradient(135deg,#ff0000,#ff7a1a)", color: "white", fontSize: 44, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center" }}>T</div>
            <div>
              <div style={{ color: "white", fontSize: 42, fontWeight: 800 }}>Ta chaîne</div>
              <div style={{ color: "#aaa", fontSize: 26 }}>@ta.chaine</div>
            </div>
          </div>
          {stats.map((st, i) => {
            const o = anim(f, [96 + i * 10, 110 + i * 10], [0, 1]);
            return (
              <div key={st.l} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: i === 0 ? 40 : 22, opacity: o, transform: `translateX(${(1 - o) * 80}px)` }}>
                <div style={{ color: "#aaa", fontSize: 30 }}>{st.l}</div>
                <div style={{ color: "white", fontSize: 46, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{st.v}</div>
              </div>
            );
          })}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: 120, marginTop: 30 }}>
            {[0.3, 0.45, 0.4, 0.6, 0.55, 0.8, 1].map((h, i) => (
              <div key={i} style={{ flex: 1, height: 120 * h * anim(f, [110 + i * 5, 140 + i * 5], [0, 1], WHIP_IN), borderRadius: 6, background: i === 6 ? RED : "#3a3a3a" }} />
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 4 : clic sur S'abonner, cloche, pouces, compteur qui s'emballe
// ---------------------------------------------------------------------------
const Thumbs: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path fill={color} d="M2 21h4V9H2v12zm20-11c0-1.1-.9-2-2-2h-6.3l1-4.6.02-.3c0-.4-.17-.8-.44-1.06L13.2 1 6.6 7.6C6.2 7.95 6 8.45 6 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
  </svg>
);
const Bell: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path fill="#fff" d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
  </svg>
);

const Scene4: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const CLICK = 52;
  const btnIn = spring({ frame: f - 2, fps, config: { damping: 12 } });
  const press = f >= CLICK && f < CLICK + 10 ? Math.sin(((f - CLICK) / 10) * Math.PI) * 0.08 : 0;
  const subscribed = f >= CLICK + 4;
  // Curseur qui arrive en courbe fluide jusqu'au bouton
  const cx = anim(f, [8, CLICK], [1500, 1000], FLUID);
  const cy = anim(f, [8, CLICK], [950, 640], FLUID);
  const ring = f > CLICK + 6 ? Math.sin((f - CLICK) / 2.2) * 22 * Math.exp(-(f - CLICK - 6) / 22) : 0;
  const counter = (fr: number) => anim(fr, [CLICK + 4, CLICK + 70], [12480, 100000], Easing.bezier(0.5, 0, 0.1, 1));
  const counterIn = spring({ frame: f - 14, fps, config: { damping: 200 } });
  const exitX = (fr: number) => anim(fr, [142, 156], [0, -2600], WHIP_OUT);
  const cam = 1 + f * 0.0005;

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <Glow />
      <AbsoluteFill style={{ transform: `translateX(${exitX(f)}px) scale(${cam})`, filter: `blur(${blurOf(exitX, f, 0.05)}px)` }}>
        {/* Compteur d'abonnés */}
        <div style={{ position: "absolute", top: 170, width: "100%", textAlign: "center", opacity: counterIn, transform: `translateY(${(1 - counterIn) * 60}px)` }}>
          <div style={{ color: "white", fontSize: 170, fontWeight: 900, fontVariantNumeric: "tabular-nums", letterSpacing: -4, filter: `blur(${blurOf(counter, f, 0.002, 4)}px)` }}>
            {fmt(counter(f))}
          </div>
          <div style={{ color: "#aaa", fontSize: 44, fontWeight: 600, marginTop: -10 }}>abonnés</div>
        </div>

        {/* Pouces qui jaillissent */}
        {subscribed &&
          new Array(16).fill(0).map((_, i) => {
            const t = f - (CLICK + 4 + i * 2);
            if (t < 0) return null;
            const s = spring({ frame: t, fps, config: { damping: 15 } });
            const ang = -Math.PI / 2 + (random(`th${i}`) - 0.5) * 2.6;
            const dist = 220 + random(`td${i}`) * 300;
            const o = anim(t, [30, 60], [1, 0]);
            return (
              <div key={i} style={{ position: "absolute", left: 960 - 30 + Math.cos(ang) * dist * s, top: 700 - 30 + Math.sin(ang) * dist * s, opacity: o, transform: `scale(${0.6 + random(`ts${i}`) * 0.9}) rotate(${(random(`tr${i}`) - 0.5) * 60}deg)` }}>
                <Thumbs size={60} color={i % 3 === 0 ? RED : "#fff"} />
              </div>
            );
          })}

        {/* Bouton */}
        <div style={{ position: "absolute", left: 960 - 330, top: 700 - 70, width: 660, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, transform: `scale(${btnIn * (1 - press)})` }}>
          <div
            style={{
              height: 140,
              padding: "0 60px",
              borderRadius: 70,
              background: subscribed ? "#272727" : RED,
              color: "white",
              fontSize: 62,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              boxShadow: subscribed ? "none" : "0 20px 60px rgba(255,0,0,0.45)",
            }}
          >
            {subscribed ? "Abonné" : "S'abonner"}
          </div>
          {subscribed && (
            <div style={{ width: 140, height: 140, borderRadius: 70, background: "#272727", display: "flex", alignItems: "center", justifyContent: "center", transform: `rotate(${ring}deg) scale(${spring({ frame: f - CLICK - 4, fps, config: { damping: 10 } })})`, transformOrigin: "50% 20%" }}>
              <Bell size={76} />
            </div>
          )}
        </div>

        {/* Curseur */}
        <svg width={60} height={60} viewBox="0 0 24 24" style={{ position: "absolute", left: cx, top: cy, transform: `scale(${1 - press * 2})`, opacity: anim(f, [CLICK + 20, CLICK + 34], [1, 0]) }}>
          <path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.5 L12 14 L19 14 Z" fill="white" stroke="black" strokeWidth={1.2} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 5 : « Publie ta première vidéo » en vague, le bouton rouge remplit l'écran
// ---------------------------------------------------------------------------
const PHRASE = "Publie ta première vidéo";
const Scene5: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoIn = spring({ frame: f - 26, fps, config: { damping: 12 } });
  const grow = anim(f, [70, 124], [1, 13], Easing.bezier(0.7, 0, 0.2, 1));
  const textOut = anim(f, [62, 78], [1, 0]);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <Glow />
      <AbsoluteFill style={{ transform: `scale(${1 + f * 0.0006})` }}>
        <div style={{ position: "absolute", top: 260, width: "100%", display: "flex", justifyContent: "center", fontSize: 112, fontWeight: 800, color: "white", opacity: textOut }}>
          {PHRASE.split("").map((ch, i) => {
            const s = spring({ frame: f - (2 + i * 1.6), fps, config: { damping: 12 } });
            const settle = Math.max(0, 1 - Math.max(0, f - (2 + i * 1.6)) / 60);
            const wave = Math.sin(f / 7 - i * 0.5) * 9 * settle;
            return (
              <span key={i} style={{ display: "inline-block", width: ch === " " ? 32 : undefined, transform: `translateY(${(1 - s) * 60 + wave}px) scale(${0.6 + 0.4 * s})`, opacity: s, color: i >= 18 ? RED : "white" }}>
                {ch}
              </span>
            );
          })}
        </div>
        <div style={{ position: "absolute", left: 960 - 120, top: 640 - 84, transform: `scale(${logoIn * grow})` }}>
          <YTLogo width={240} playOpacity={anim(f, [70, 86], [1, 0])} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Scène 6 : sur le rouge, logo + texte éclatent ; le logo 3D revient avec la phrase finale
// ---------------------------------------------------------------------------
const SHARDS = new Array(520).fill(0).map((_, i) => {
  const ox = 960 + (random(`yox${i}`) - 0.5) * 820;
  const oy = 520 + (random(`yoy${i}`) - 0.5) * 380;
  return {
    ox,
    oy,
    ang: Math.atan2(oy - 540, ox - 960) + (random(`ya${i}`) - 0.5) * 1.2,
    dist: 500 + random(`yd${i}`) * 1300,
    zoom: 1 + random(`yz${i}`) * 7,
    size: 4 + random(`ys${i}`) * 11,
    rot: (random(`yr${i}`) - 0.5) * 1440,
    delay: random(`yt${i}`) * 14,
    tri: random(`yk${i}`) > 0.5,
  };
});

const Scene6: React.FC = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const BURST = 26;
  const appear = spring({ frame: f - 2, fps, config: { damping: 14 } });
  const bg = f < 14 ? "transparent" : interpolateColors(f, [40, 90], [RED, "#000000"]);
  const shardColor = interpolateColors(f, [40, 90], ["#ffffff", RED]);
  const BACK = 100;
  const back = spring({ frame: f - BACK, fps, config: { damping: 12 } });
  const words = ["Ta", "chaîne,", "ton", "histoire."];

  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT, overflow: "hidden" }}>
      {f < BURST && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${appear * (1 + f * 0.002)})` }}>
          <YTLogo width={220} body="#fff" play={RED} />
          <div style={{ fontSize: 110, fontWeight: 800, color: "#fff", marginTop: 24 }}>Lance ta chaîne.</div>
        </AbsoluteFill>
      )}
      {f >= BURST &&
        f < BACK + 20 &&
        SHARDS.map((s, i) => {
          const t = anim(f, [BURST + s.delay, BURST + s.delay + 100], [0, 1], Easing.out(Easing.cubic));
          const o = anim(f, [BURST + 60, BACK + 14], [1, 0]);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: s.ox + Math.cos(s.ang) * s.dist * t,
                top: s.oy + Math.sin(s.ang) * s.dist * t,
                width: s.size,
                height: s.size,
                background: shardColor,
                clipPath: s.tri ? "polygon(50% 0,100% 100%,0 100%)" : undefined,
                transform: `scale(${1 + (s.zoom - 1) * t}) rotate(${s.rot * t}deg)`,
                opacity: o,
              }}
            />
          );
        })}
      {f >= BACK && (
        <AbsoluteFill>
          <Glow />
          <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 10], fov: 40 }}>
            <Lights />
            <group
              position={[0, 0.9 + (1 - back) * 5 + Math.sin(f / 18) * 0.05, 0]}
              rotation={[Math.sin(f / 26) * 0.1, (1 - back) * Math.PI * 2 + Math.sin(f / 20) * 0.3, 0]}
              scale={0.85 * back}
            >
              <YTLogo3D />
            </group>
          </ThreeCanvas>
          <div style={{ position: "absolute", top: 700, width: "100%", display: "flex", justifyContent: "center", gap: 26 }}>
            {words.map((w, i) => {
              const s = spring({ frame: f - BACK - 16 - i * 6, fps, config: { damping: 200 } });
              return (
                <div key={w} style={{ fontSize: 96, fontWeight: 800, color: i >= 2 ? RED : "white", opacity: s, transform: `translateY(${(1 - s) * 70 + Math.sin(f / 18 + 1 + i * 0.6) * 6}px)` }}>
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
export const YouTubePub: React.FC = () => (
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
    <Sequence from={S4 - OVERLAP} durationInFrames={S5 - S4 + 14}>
      <Scene4 />
    </Sequence>
    <Sequence from={S5 - OVERLAP} durationInFrames={S6 - S5 + OVERLAP}>
      <Scene5 />
    </Sequence>
    <Sequence from={S6 - 14} durationInFrames={TOTAL - S6 + 14}>
      <Scene6 />
    </Sequence>
  </AbsoluteFill>
);
