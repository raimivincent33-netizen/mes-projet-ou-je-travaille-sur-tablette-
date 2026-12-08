import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

// Pub YouTube de 15 s (essai personnel) - style inventé « Table de montage + Tunnel 3D ».
// 1) un logiciel de montage s'anime, 2) la caméra plonge dans l'aperçu,
// 3) vol dans un tunnel 3D de miniatures avec des mots qui traversent l'écran,
// 4) passage dans un téléphone, 5) recul sur le logo 3D + texte tapé au clavier.

const RED = "#FF0000";
const FONT = "Inter, 'Inter Display', Arial, sans-serif";
const MONO = "'JetBrains Mono', monospace";
const FLUID = Easing.bezier(0.65, 0, 0.35, 1);
const WHIP_IN = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const anim = (f: number, r: [number, number], o: [number, number], easing = FLUID) =>
  interpolate(f, r, o, { ...clamp, easing });
const tc = (frames: number, fps = 30) => {
  const s = Math.floor(frames / fps);
  const ff = Math.floor(frames % fps);
  return `00:00:${String(s).padStart(2, "0")}:${String(ff).padStart(2, "0")}`;
};

// Repères (60 i/s)
const M_END = 215; // fin de la table de montage
const T_START = 205; // début du tunnel
const T_END = 620; // fin du tunnel (dans le téléphone)
const F_START = 606; // scène finale
const TOTAL = 900;

const CLIPS = [
  { t: "GAMING", a: "#7b2ff7", b: "#00d4ff" },
  { t: "CUISINE", a: "#ff7a1a", b: "#ffd166" },
  { t: "VLOG", a: "#06d6a0", b: "#118ab2" },
  { t: "MUSIQUE", a: "#ff3d9a", b: "#7b2ff7" },
  { t: "TUTO", a: "#3a86ff", b: "#8ecae6" },
  { t: "SPORT", a: "#e63946", b: "#ffb703" },
  { t: "VOYAGE", a: "#00b4d8", b: "#90e0ef" },
  { t: "DANSE", a: "#f72585", b: "#ffb3c6" },
  { t: "SCIENCE", a: "#4361ee", b: "#4cc9f0" },
  { t: "MODE", a: "#9d4edd", b: "#ffafcc" },
  { t: "ANIMAUX", a: "#2a9d8f", b: "#e9c46a" },
  { t: "HUMOUR", a: "#ff9f1c", b: "#ffbf69" },
];
const grad = (i: number) => `linear-gradient(135deg, ${CLIPS[i].a}, ${CLIPS[i].b})`;

// ---------------------------------------------------------------------------
// 1) La table de montage
// ---------------------------------------------------------------------------
const TL_X = 140; // début de la timeline
const CLIP_W = [250, 190, 290, 210, 270];
const CLIP_X = CLIP_W.map((_, i) => TL_X + CLIP_W.slice(0, i).reduce((a, b) => a + b, 0));
const TL_END = CLIP_X[4] + CLIP_W[4];
const V2_Y = 720;
const V1_Y = 808;
const A1_Y = 896;
const TRACK_H = 76;
const MON = { x: 470, y: 70, w: 1000, h: 562 };
const BIN = (i: number) => ({ x: 50 + (i % 2) * 195, y: 140 + Math.floor(i / 2) * 120 });
const clipStart = (i: number) => 12 + i * 17;
const LAND = 18;

const Panel: React.FC<{ style: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{ position: "absolute", background: "#18181b", border: "1px solid #2a2a2f", borderRadius: 14, ...style }}>{children}</div>
);

const Montage: React.FC = () => {
  const f = useCurrentFrame();

  const playX = TL_X + anim(f, [24, 188], [0, TL_END - TL_X], Easing.bezier(0.3, 0, 0.7, 1));
  const landed = (i: number) => f >= clipStart(i) + LAND;
  const under = CLIP_X.findIndex((x, i) => landed(i) && playX >= x && playX < x + CLIP_W[i]);
  const titleLanded = f >= 120;
  const titleUnder = titleLanded && playX >= CLIP_X[2] && playX < TL_END;

  // Plongée dans l'écran d'aperçu
  const dive = anim(f, [176, 214], [0, 1], Easing.bezier(0.7, 0, 0.3, 1));
  const monCx = MON.x + MON.w / 2;
  const monCy = MON.y + MON.h / 2;
  const s = 1 + dive * (1920 / MON.w - 1 + 0.25);

  // Flash de coupe : quand la tête de lecture passe d'un clip à l'autre
  const cutFlash = CLIP_X.reduce((acc, x) => {
    const d = Math.abs(playX - x);
    return acc + (d < 14 && f > 24 ? (1 - d / 14) * 0.5 : 0);
  }, 0);

  return (
    <AbsoluteFill style={{ background: "#0d0d0f", fontFamily: FONT, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          transform: `translate(${(960 - monCx) * dive}px, ${(540 - monCy) * dive}px) scale(${s})`,
          transformOrigin: `${monCx}px ${monCy}px`,
        }}
      >
        {/* Barre du haut */}
        <div style={{ position: "absolute", left: 30, top: 22, display: "flex", gap: 10, alignItems: "center" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
          ))}
          <div style={{ color: "#9a9aa3", fontSize: 22, marginLeft: 16 }}>Projet : Ma chaîne.prproj</div>
        </div>

        {/* Médias */}
        <Panel style={{ left: 30, top: 70, width: 420, height: 562 }}>
          <div style={{ color: "#d4d4d8", fontSize: 24, fontWeight: 700, margin: "18px 20px" }}>Médias</div>
        </Panel>
        {CLIPS.slice(0, 8).map((c, i) => {
          const b = BIN(i);
          const gone = i < 5 && f >= clipStart(i);
          return (
            <div key={c.t} style={{ position: "absolute", left: b.x, top: b.y, width: 180, height: 101, borderRadius: 10, background: grad(i), opacity: gone ? 0.25 : 1, overflow: "hidden" }}>
              <div style={{ color: "white", fontWeight: 900, fontSize: 20, margin: 10 }}>{c.t}</div>
            </div>
          );
        })}

        {/* Écran d'aperçu */}
        <Panel style={{ left: MON.x, top: MON.y, width: MON.w, height: MON.h, overflow: "hidden", background: "#000" }}>
          {under >= 0 ? (
            <AbsoluteFill style={{ background: grad(under), alignItems: "center", justifyContent: "center", transform: `scale(${1.05 + ((playX - CLIP_X[under]) / CLIP_W[under]) * 0.08})` }}>
              <div style={{ position: "absolute", left: -80, top: 260, width: 420, height: 420, borderRadius: 210, background: "rgba(255,255,255,0.16)" }} />
              <div style={{ position: "absolute", right: -60, top: -90, width: 320, height: 320, borderRadius: 160, background: "rgba(0,0,0,0.14)" }} />
              <div style={{ color: "white", fontSize: 130, fontWeight: 900, letterSpacing: -2, textShadow: "0 8px 30px rgba(0,0,0,0.3)" }}>{CLIPS[under].t}</div>
            </AbsoluteFill>
          ) : (
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", color: "#55555c", fontSize: 30 }}>Glisse tes clips ici</AbsoluteFill>
          )}
          {titleUnder && (
            <div style={{ position: "absolute", left: 50, bottom: 50, background: RED, color: "white", fontSize: 44, fontWeight: 800, padding: "12px 26px", borderRadius: 10, transform: `translateX(${anim(f, [118, 132], [-500, 0], WHIP_IN)}px)` }}>
              Ta chaîne
            </div>
          )}
          <AbsoluteFill style={{ background: "white", opacity: cutFlash }} />
          <div style={{ position: "absolute", right: 18, top: 14, fontFamily: MONO, color: "white", fontSize: 22, background: "rgba(0,0,0,0.5)", padding: "4px 10px", borderRadius: 6 }}>
            {tc(((playX - TL_X) / (TL_END - TL_X)) * 450)}
          </div>
        </Panel>

        {/* Inspecteur avec curseurs qui bougent */}
        <Panel style={{ left: 1490, top: 70, width: 400, height: 562 }}>
          <div style={{ color: "#d4d4d8", fontSize: 24, fontWeight: 700, margin: "18px 22px" }}>Effets</div>
          {["Zoom", "Vitesse", "Couleur", "Flou", "Volume"].map((l, i) => {
            const v = 0.5 + 0.35 * Math.sin(f / 18 + i * 1.3);
            return (
              <div key={l} style={{ margin: "26px 22px 0" }}>
                <div style={{ color: "#9a9aa3", fontSize: 20, marginBottom: 10 }}>{l}</div>
                <div style={{ height: 8, borderRadius: 4, background: "#2a2a2f", position: "relative" }}>
                  <div style={{ width: `${v * 100}%`, height: 8, borderRadius: 4, background: i === 1 ? RED : "#5b5b66" }} />
                  <div style={{ position: "absolute", left: `calc(${v * 100}% - 10px)`, top: -6, width: 20, height: 20, borderRadius: 10, background: "white" }} />
                </div>
              </div>
            );
          })}
        </Panel>

        {/* Timeline */}
        <Panel style={{ left: 30, top: 655, width: 1860, height: 395 }} />
        {new Array(31).fill(0).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: TL_X + i * 58, top: 670, width: 1, height: i % 5 === 0 ? 22 : 10, background: "#55555c" }}>
            {i % 5 === 0 && <div style={{ position: "absolute", left: 6, top: -2, color: "#77777f", fontSize: 15, fontFamily: MONO, whiteSpace: "nowrap" }}>{tc(i * 15)}</div>}
          </div>
        ))}
        {[["V2", V2_Y], ["V1", V1_Y], ["A1", A1_Y]].map(([l, y]) => (
          <React.Fragment key={l as string}>
            <div style={{ position: "absolute", left: 48, top: y as number, width: 70, height: TRACK_H, color: "#9a9aa3", fontSize: 24, fontWeight: 700, display: "flex", alignItems: "center" }}>{l}</div>
            <div style={{ position: "absolute", left: TL_X, top: y as number, width: 1730, height: TRACK_H, background: "#141417", borderRadius: 8 }} />
          </React.Fragment>
        ))}

        {/* Clips qui volent du panneau Médias vers la timeline, puis « clac » */}
        {CLIP_W.map((w, i) => {
          const t0 = clipStart(i);
          if (f < t0) return null;
          const p = anim(f, [t0, t0 + LAND], [0, 1], WHIP_IN);
          const b = BIN(i);
          const x = interpolate(p, [0, 1], [b.x, CLIP_X[i]]);
          const y = interpolate(p, [0, 1], [b.y, V1_Y]) - Math.sin(p * Math.PI) * 160;
          const ww = interpolate(p, [0, 1], [180, w]);
          const hh = interpolate(p, [0, 1], [101, TRACK_H]);
          const k = f - (t0 + LAND - 2);
          const squash = k >= 0 && k < 8 ? Math.sin((k / 8) * Math.PI) : 0;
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
                  background: grad(i),
                  border: "2px solid rgba(255,255,255,0.25)",
                  transform: `scaleY(${1 - squash * 0.18}) scaleX(${1 + squash * 0.03})`,
                  transformOrigin: "50% 100%",
                  boxShadow: p < 1 ? "0 30px 40px rgba(0,0,0,0.6)" : "none",
                  overflow: "hidden",
                }}
              >
                <div style={{ color: "white", fontWeight: 800, fontSize: 18, margin: "8px 10px" }}>{CLIPS[i].t}</div>
              </div>
              {k >= 0 && k < 10 && (
                <div style={{ position: "absolute", left: CLIP_X[i] - 3, top: V2_Y - 10, width: 6, height: 270, background: "white", opacity: 1 - k / 10, boxShadow: "0 0 20px white" }} />
              )}
              {landed(i) && (
                <div style={{ position: "absolute", left: CLIP_X[i] + 4, top: A1_Y + 6, width: w - 8, height: TRACK_H - 12, borderRadius: 6, background: "#0f3d2e", display: "flex", alignItems: "center", gap: 3, overflow: "hidden", padding: "0 4px", boxSizing: "border-box" }}>
                  {new Array(Math.floor((w - 12) / 7)).fill(0).map((_, j) => {
                    const near = Math.max(0, 1 - Math.abs(playX - (CLIP_X[i] + j * 7)) / 160);
                    const h = 6 + random(`w${i}-${j}`) * 30 * (0.5 + 0.5 * Math.sin(f / 4 + j)) * (0.4 + near * 1.2);
                    return <div key={j} style={{ width: 4, height: Math.min(58, h), borderRadius: 2, background: "#2ee59d", flexShrink: 0 }} />;
                  })}
                </div>
              )}
            </React.Fragment>
          );
        })}

        {/* Clip titre sur V2 */}
        {f >= 104 && (
          <div
            style={{
              position: "absolute",
              left: CLIP_X[2],
              top: V2_Y + anim(f, [104, 120], [-260, 0], WHIP_IN),
              width: TL_END - CLIP_X[2],
              height: TRACK_H,
              borderRadius: 8,
              background: "#7b2ff7",
              color: "white",
              fontWeight: 800,
              fontSize: 20,
              display: "flex",
              alignItems: "center",
              paddingLeft: 12,
              boxSizing: "border-box",
            }}
          >
            T  Titre : « Ta chaîne »
          </div>
        )}

        {/* Tête de lecture */}
        <div style={{ position: "absolute", left: playX - 2, top: 668, width: 4, height: 380, background: RED, boxShadow: "0 0 14px rgba(255,0,0,0.8)" }} />
        <div style={{ position: "absolute", left: playX - 14, top: 660, width: 0, height: 0, borderLeft: "14px solid transparent", borderRight: "14px solid transparent", borderTop: `20px solid ${RED}` }} />
      </AbsoluteFill>
      {/* Flash blanc quand on traverse l'écran */}
      <AbsoluteFill style={{ background: "white", opacity: anim(f, [200, 214], [0, 1]) }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 2) Le tunnel 3D de miniatures
// ---------------------------------------------------------------------------
const makeThumb = (i: number) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 512, 288);
  g.addColorStop(0, CLIPS[i].a);
  g.addColorStop(1, CLIPS[i].b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 288);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.arc(60, 260, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath();
  ctx.arc(470, 20, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = "900 64px Inter, Arial";
  ctx.fillText(CLIPS[i].t, 28, 86);
  ctx.fillStyle = "rgba(0,0,0,0.8)";
  ctx.fillRect(400, 236, 92, 34);
  ctx.fillStyle = "white";
  ctx.font = "700 24px Inter, Arial";
  ctx.fillText(`${3 + (i % 9)}:${String((i * 17) % 60).padStart(2, "0")}`, 410, 262);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 280, 140 + ((i * 53) % 300), 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const makeScreenTexture = () => {
  const c = document.createElement("canvas");
  c.width = 620;
  c.height = 1340;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, 620, 1340);
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(250, 590);
  ctx.lineTo(250, 750);
  ctx.lineTo(390, 670);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const RINGS = 30;
const PER = 9;
const RADIUS = 3.4;
const SPACING = 2.6;
const PHONE_Z = -(RINGS * SPACING + 4);

const TunnelScene: React.FC = () => {
  const f = useCurrentFrame();
  const thumbs = useMemo(() => CLIPS.map((_, i) => makeThumb(i)), []);
  const screen = useMemo(() => makeScreenTexture(), []);
  const DUR = T_END - T_START;
  // Le vol accélère, puis freine juste devant le téléphone, puis plonge dedans
  const travel = interpolate(f, [0, DUR - 70, DUR - 12], [0, -PHONE_Z - 9, -PHONE_Z + 4.62], {
    ...clamp,
    easing: Easing.bezier(0.45, 0, 0.55, 1),
  });
  const spin = f * 0.004;

  return (
    <>
      <color attach="background" args={["#000"]} />
      <fog attach="fog" args={["#000", 6, 34]} />
      <ambientLight intensity={1.2} />
      <pointLight position={[0, 0, 2]} intensity={30} color="#ff4d4d" />
      <group position={[0, 0, travel]}>
        {new Array(RINGS).fill(0).map((_, k) =>
          new Array(PER).fill(0).map((__, j) => {
            const a = (j / PER) * Math.PI * 2 + k * 0.33 + spin;
            const idx = (k * PER + j) % CLIPS.length;
            const r = RADIUS + random(`r${k}-${j}`) * 0.6;
            return (
              <mesh
                key={`${k}-${j}`}
                position={[Math.cos(a) * r, Math.sin(a) * r, -k * SPACING - random(`z${k}-${j}`) * 1.2]}
                rotation={[Math.sin(a) * 0.55, -Math.cos(a) * 0.55, 0]}
              >
                <planeGeometry args={[1.9, 1.07]} />
                <meshBasicMaterial map={thumbs[idx]} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            );
          }),
        )}
        {/* Le téléphone au bout du tunnel */}
        <group position={[0, 0, PHONE_Z]}>
          <RoundedBox args={[3.4, 7, 0.34]} radius={0.32} smoothness={8}>
            <meshPhysicalMaterial color="#16191d" metalness={0.6} roughness={0.25} clearcoat={1} />
          </RoundedBox>
          <mesh position={[0, 0, 0.18]}>
            <planeGeometry args={[3.1, 6.7]} />
            <meshBasicMaterial map={screen} toneMapped={false} />
          </mesh>
        </group>
      </group>
    </>
  );
};

const FLY_WORDS = [
  { w: "Gaming.", t: 50 },
  { w: "Musique.", t: 115 },
  { w: "Cuisine.", t: 180 },
  { w: "Toi.", t: 255 },
];

const Tunnel: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const flashIn = anim(f, [0, 14], [1, 0]);
  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: FONT }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 5], fov: 60, near: 0.1, far: 120 }}>
        <TunnelScene />
      </ThreeCanvas>
      {/* Vignette pour la profondeur */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.75) 100%)" }} />
      {/* Mots qui foncent vers la caméra et la traversent */}
      {FLY_WORDS.map(({ w, t }) => {
        const k = f - t;
        if (k < 0 || k > 46) return null;
        const sc = interpolate(k, [0, 46], [0.25, 9], { ...clamp, easing: Easing.in(Easing.cubic) });
        const o = interpolate(k, [0, 8, 32, 46], [0, 1, 1, 0], clamp);
        return (
          <AbsoluteFill key={w} style={{ alignItems: "center", justifyContent: "center" }}>
            <div
              style={{
                fontSize: 170,
                fontWeight: 900,
                color: w === "Toi." ? RED : "white",
                letterSpacing: -4,
                transform: `scale(${sc})`,
                opacity: o,
                filter: `blur(${Math.max(0, sc - 3) * 1.2}px)`,
                textShadow: "0 0 40px rgba(0,0,0,0.6)",
              }}
            >
              {w}
            </div>
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ background: "white", opacity: flashIn }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 3) Fin : on ressort collé au logo 3D, la caméra recule, texte tapé au clavier
// ---------------------------------------------------------------------------
const YTLogo3D: React.FC = () => {
  const tri = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.42, 0.52);
    s.lineTo(-0.42, -0.52);
    s.lineTo(0.62, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 });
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

const TEXT = "Ta chaîne commence ici.";
const Final: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const pull = anim(f, [6, 96], [0, 1], Easing.bezier(0.16, 1, 0.3, 1));
  const z = interpolate(pull, [0, 1], [8.75, 0]);
  const y = interpolate(pull, [0, 1], [0, 0.85]);
  const rotY = (1 - pull) * 0.6 + Math.sin(f / 26) * 0.18;
  const typed = Math.floor(anim(f, [100, 170], [0, TEXT.length], (t) => t));
  const caret = Math.floor(f / 18) % 2 === 0 || typed < TEXT.length;
  const barIn = anim(f, [150, 180], [0, 1], WHIP_IN);
  const head = anim(f, [170, 290], [0, 1], Easing.bezier(0.3, 0, 0.2, 1));
  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: FONT }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, rgba(255,0,0,0.22), rgba(0,0,0,0) 55%)", opacity: pull }} />
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0, 10], fov: 40 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 5, 8]} intensity={2.4} />
        <pointLight position={[-6, 2, 5]} intensity={60} color="#ff7a7a" />
        <pointLight position={[6, -3, 6]} intensity={45} color="#ffffff" />
        <group position={[0, y + Math.sin(f / 20) * 0.04, z]} rotation={[Math.sin(f / 30) * 0.08, rotY, 0]}>
          <YTLogo3D />
        </group>
      </ThreeCanvas>
      {/* Texte tapé au clavier, avec un curseur */}
      <div style={{ position: "absolute", top: 700, width: "100%", textAlign: "center", fontSize: 100, fontWeight: 800, color: "white", letterSpacing: -2 }}>
        {TEXT.slice(0, typed).split("").map((ch, i) => (
          <span key={i} style={{ color: i >= 10 && i < 18 ? RED : "white" }}>{ch}</span>
        ))}
        <span style={{ display: "inline-block", width: 8, height: 96, marginLeft: 6, background: RED, verticalAlign: "-12px", opacity: caret && f >= 96 ? 1 : 0 }} />
      </div>
      {/* On sort du triangle blanc du bouton play : flash blanc qui se dissipe */}
      <AbsoluteFill style={{ background: "white", opacity: anim(f, [0, 22], [1, 0], Easing.out(Easing.cubic)) }} />
      {/* Mini timeline qui arrive au bout : 00:15 */}
      <div style={{ position: "absolute", left: 460, bottom: 70, width: 1000, opacity: barIn, transform: `translateY(${(1 - barIn) * 40}px)` }}>
        <div style={{ height: 10, borderRadius: 5, background: "#2a2a2f" }}>
          <div style={{ width: `${head * 100}%`, height: 10, borderRadius: 5, background: RED }} />
        </div>
        <div style={{ position: "absolute", left: `calc(${head * 100}% - 12px)`, top: -7, width: 24, height: 24, borderRadius: 12, background: "white", boxShadow: "0 0 18px rgba(255,0,0,0.9)" }} />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: MONO, fontSize: 24, color: "#9a9aa3" }}>
          <span>{tc(head * 450)}</span>
          <span>00:00:15:00</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
export const YouTubeTunnel: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={M_END}>
      <Montage />
    </Sequence>
    <Sequence from={T_START} durationInFrames={T_END - T_START}>
      <Tunnel />
    </Sequence>
    <Sequence from={F_START} durationInFrames={TOTAL - F_START}>
      <Final />
    </Sequence>
  </AbsoluteFill>
);
