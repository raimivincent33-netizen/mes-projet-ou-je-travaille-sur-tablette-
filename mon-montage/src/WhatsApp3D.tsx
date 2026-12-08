import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";

// Vidéo 3D de 20 s (600 images à 30 i/s), format vertical 1080x1920.
// Toute l'animation suit useCurrentFrame() (règle Remotion pour la 3D).
// L'icône est une bulle 3D dessinée ici : ce n'est pas le logo officiel.

const GREEN = "#25D366";
const DARK_GREEN = "#075E54";
const TEAL = "#128C7E";
const FONT =
  "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Repères de temps (en images)
const T_PHONE = 100; // le téléphone arrive
const T_FEATURES = 400; // les fonctionnalités
const T_OUTRO = 510; // la fin

// ---------------------------------------------------------------------------
// Bulle de chat 3D (icône)
// ---------------------------------------------------------------------------
const ChatBubble3D: React.FC<{ color?: string }> = ({ color = GREEN }) => (
  <group>
    <mesh scale={[1, 1, 0.42]}>
      <sphereGeometry args={[1, 64, 64]} />
      <meshPhysicalMaterial
        color={color}
        roughness={0.25}
        clearcoat={1}
        clearcoatRoughness={0.1}
      />
    </mesh>
    <mesh position={[-0.72, -0.78, 0]} rotation={[0, 0, -0.75]}>
      <coneGeometry args={[0.32, 0.75, 32]} />
      <meshPhysicalMaterial color={color} roughness={0.25} clearcoat={1} />
    </mesh>
    {[-0.38, 0, 0.38].map((x) => (
      <mesh key={x} position={[x, 0, 0.42]}>
        <sphereGeometry args={[0.13, 32, 32]} />
        <meshStandardMaterial color="white" roughness={0.3} />
      </mesh>
    ))}
  </group>
);

// ---------------------------------------------------------------------------
// Petites bulles qui flottent en arrière-plan
// ---------------------------------------------------------------------------
const BUBBLE_COLORS = ["#DCF8C6", "#ffffff", GREEN, "#34B7F1"];
const FloatingBubbles: React.FC<{ frame: number; burst: number }> = ({
  frame,
  burst,
}) => (
  <group>
    {new Array(18).fill(0).map((_, i) => {
      const x = (random(`x${i}`) - 0.5) * 7;
      const y = (random(`y${i}`) - 0.5) * 11;
      const z = -2 - random(`z${i}`) * 5;
      const w = 0.6 + random(`w${i}`) * 0.9;
      const phase = random(`p${i}`) * Math.PI * 2;
      const fy = Math.sin(frame / 25 + phase) * 0.3;
      const k = 1 + burst * 0.6;
      return (
        <RoundedBox
          key={i}
          args={[w, w * 0.6, 0.18]}
          radius={0.08}
          position={[x * k, y * k + fy, z]}
          rotation={[
            Math.sin(frame / 40 + phase) * 0.4,
            frame / 60 + phase,
            Math.cos(frame / 50 + phase) * 0.2,
          ]}
        >
          <meshStandardMaterial
            color={BUBBLE_COLORS[i % BUBBLE_COLORS.length]}
            roughness={0.35}
            transparent
            opacity={0.85}
          />
        </RoundedBox>
      );
    })}
  </group>
);

// ---------------------------------------------------------------------------
// Écran du téléphone : la conversation est dessinée sur un canvas 2D
// puis appliquée comme texture sur l'écran 3D.
// ---------------------------------------------------------------------------
type Msg = { me: boolean; text: string; at: number; time: string };
const MESSAGES: Msg[] = [
  { me: false, text: "Coucou ! Tu viens ce soir ?", at: 45, time: "18:02" },
  { me: true, text: "Oui bien sûr ! À quelle heure ?", at: 95, time: "18:03" },
  { me: false, text: "20h chez moi, il y aura des pizzas", at: 155, time: "18:03" },
  { me: true, text: "Parfait, j'apporte le dessert !", at: 205, time: "18:04" },
  { me: false, text: "Trop bien, à tout à l'heure !", at: 255, time: "18:04" },
];

const SCREEN_W = 620;
const SCREEN_H = 1340;

const roundRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const wrap = (ctx: CanvasRenderingContext2D, text: string, max: number) => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  lines.push(line);
  return lines;
};

const drawChat = (ctx: CanvasRenderingContext2D, f: number, fps: number) => {
  // Fond de la discussion
  ctx.fillStyle = "#ECE5DD";
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  const typing = MESSAGES.some((m) => !m.me && f >= m.at - 28 && f < m.at);

  // En-tête
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0, SCREEN_W, 170);
  ctx.fillStyle = "#F4B400";
  ctx.beginPath();
  ctx.arc(70, 108, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("S", 70, 122);
  ctx.textAlign = "left";
  ctx.fillText("Sarah", 130, 100);
  ctx.font = `28px ${FONT}`;
  ctx.fillText(typing ? "en train d'écrire…" : "en ligne", 130, 140);

  // Messages : on les empile du bas vers le haut
  ctx.font = `30px ${FONT}`;
  const maxText = SCREEN_W * 0.7;
  const visible = MESSAGES.filter((m) => f >= m.at);
  const blocks = visible.map((m) => {
    const lines = wrap(ctx, m.text, maxText);
    const w =
      Math.max(...lines.map((l) => ctx.measureText(l).width), 110) + 44;
    const h = lines.length * 38 + 62;
    return { m, lines, w, h };
  });

  let y = SCREEN_H - 130;
  if (typing) y -= 86;
  for (let i = blocks.length - 1; i >= 0; i--) {
    const { m, lines, w, h } = blocks[i];
    y -= h + 18;
    const s = spring({ frame: f - m.at, fps, config: { damping: 14 } });
    const x = m.me ? SCREEN_W - 24 - w : 24;
    ctx.save();
    const ox = m.me ? x + w : x;
    ctx.translate(ox, y + h);
    ctx.scale(s, s);
    ctx.translate(-ox, -(y + h));
    ctx.globalAlpha = Math.min(1, s);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    roundRect(ctx, x, y + 3, w, h, 20);
    ctx.fill();
    ctx.fillStyle = m.me ? "#DCF8C6" : "white";
    roundRect(ctx, x, y, w, h, 20);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.font = `30px ${FONT}`;
    lines.forEach((l, li) => ctx.fillText(l, x + 22, y + 44 + li * 38));
    ctx.fillStyle = "#777";
    ctx.font = `22px ${FONT}`;
    const timeX = x + w - (m.me ? 100 : 72);
    ctx.fillText(m.time, timeX, y + h - 14);
    if (m.me) {
      // Double coche, bleue quand c'est lu
      ctx.strokeStyle = f > m.at + 35 ? "#34B7F1" : "#8A8A8A";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      const cx = x + w - 40;
      const cy = y + h - 22;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 5, cy + 6);
      ctx.lineTo(cx + 15, cy - 6);
      ctx.moveTo(cx + 9, cy + 4);
      ctx.lineTo(cx + 11, cy + 6);
      ctx.lineTo(cx + 21, cy - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Indicateur « en train d'écrire »
  if (typing) {
    const ty = SCREEN_H - 130 - 86;
    ctx.fillStyle = "white";
    roundRect(ctx, 24, ty, 120, 66, 20);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#999";
      ctx.beginPath();
      ctx.arc(54 + i * 30, ty + 33 + Math.sin((f + i * 6) / 4) * 6, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Barre de saisie
  ctx.fillStyle = "white";
  roundRect(ctx, 20, SCREEN_H - 105, SCREEN_W - 130, 80, 40);
  ctx.fill();
  ctx.fillStyle = "#999";
  ctx.font = `30px ${FONT}`;
  ctx.fillText("Message", 50, SCREEN_H - 55);
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.arc(SCREEN_W - 60, SCREEN_H - 65, 40, 0, Math.PI * 2);
  ctx.fill();
};

const Phone3D: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);

  // On redessine l'écran à chaque image (piloté par useCurrentFrame).
  const ctx = canvas.getContext("2d");
  if (ctx) {
    drawChat(ctx, frame - T_PHONE, fps);
    texture.needsUpdate = true;
  }

  return (
    <group>
      <RoundedBox args={[3.4, 7, 0.34]} radius={0.32} smoothness={8}>
        <meshPhysicalMaterial
          color="#16191d"
          metalness={0.6}
          roughness={0.25}
          clearcoat={1}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0.175]}>
        <planeGeometry args={[3.1, 6.7]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      {/* Caméra du téléphone */}
      <mesh position={[0, 3.2, 0.18]}>
        <circleGeometry args={[0.07, 24]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Icônes 3D des fonctionnalités
// ---------------------------------------------------------------------------
const VideoIcon: React.FC = () => (
  <group>
    <RoundedBox args={[1.1, 0.8, 0.5]} radius={0.15}>
      <meshPhysicalMaterial color="#34B7F1" clearcoat={1} roughness={0.3} />
    </RoundedBox>
    <mesh position={[0.75, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <coneGeometry args={[0.35, 0.45, 4]} />
      <meshPhysicalMaterial color="#34B7F1" clearcoat={1} roughness={0.3} />
    </mesh>
  </group>
);

const LockIcon: React.FC = () => (
  <group>
    <RoundedBox args={[1, 0.8, 0.45]} radius={0.12} position={[0, -0.2, 0]}>
      <meshPhysicalMaterial color={GREEN} clearcoat={1} roughness={0.3} />
    </RoundedBox>
    <mesh position={[0, 0.25, 0]}>
      <torusGeometry args={[0.32, 0.09, 24, 48, Math.PI]} />
      <meshStandardMaterial color="#cfd8dc" metalness={0.8} roughness={0.2} />
    </mesh>
  </group>
);

const CameraIcon: React.FC = () => (
  <group>
    <RoundedBox args={[1.2, 0.85, 0.45]} radius={0.14}>
      <meshPhysicalMaterial color="#F4B400" clearcoat={1} roughness={0.3} />
    </RoundedBox>
    <mesh position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.28, 0.28, 0.2, 40]} />
      <meshStandardMaterial color="#222" metalness={0.7} roughness={0.2} />
    </mesh>
  </group>
);

const FEATURES = [
  { title: "Appels vocaux et vidéo", sub: "Gratuits, partout dans le monde", Icon: VideoIcon },
  { title: "Chiffrement de bout en bout", sub: "Vos messages restent privés", Icon: LockIcon },
  { title: "Statuts, photos et vidéos", sub: "Partagez vos moments", Icon: CameraIcon },
];
const FEATURE_Y = [2.4, 0, -2.4];

// ---------------------------------------------------------------------------
// Scène 3D complète
// ---------------------------------------------------------------------------
const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Bulle-icône : arrive (intro), part, puis revient (fin)
  const introIn = spring({ frame, fps, config: { damping: 12 }, durationInFrames: 45 });
  const introOut = interpolate(frame, [T_PHONE - 15, T_PHONE + 5], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const outroIn = spring({ frame: frame - T_OUTRO, fps, config: { damping: 11 } });
  const iconVisible = frame < T_PHONE + 5 || frame >= T_OUTRO;
  const iconScale =
    frame < T_OUTRO ? 1.25 * introIn * (1 - introOut) : 1.1 * outroIn;
  const iconZ = frame < T_OUTRO ? -12 * (1 - introIn) + introOut * 6 : 0;
  const iconY = frame < T_OUTRO ? 1 : 1.4;
  const iconRotY =
    frame < T_OUTRO
      ? (1 - introIn) * Math.PI * 2 + Math.sin(frame / 20) * 0.25
      : (1 - outroIn) * Math.PI * 2 + Math.sin(frame / 15) * 0.3;

  // Téléphone : monte en tournant, oscille, puis s'envole
  const phoneIn = spring({ frame: frame - T_PHONE, fps, config: { damping: 18 }, durationInFrames: 50 });
  const phoneOut = interpolate(frame, [T_FEATURES - 15, T_FEATURES + 10], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  const phoneVisible = frame >= T_PHONE - 5 && frame < T_FEATURES + 10;
  const phoneY = -12 * (1 - phoneIn) - 0.55 + phoneOut * 14;
  const phoneRotY =
    (1 - phoneIn) * -Math.PI * 1.5 + Math.sin((frame - T_PHONE) / 35) * 0.28 + phoneOut * 2;
  const phoneRotX = Math.sin((frame - T_PHONE) / 50) * 0.08 - 0.05;

  // Arrière-plan : les bulles s'écartent à la fin
  const burst = interpolate(frame, [T_OUTRO, T_OUTRO + 40], [0, 1], clamp);

  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 8]} intensity={2.2} />
      <pointLight position={[-5, -3, 5]} intensity={40} color="#9cffc6" />
      <pointLight position={[5, 2, 4]} intensity={30} color="#ffffff" />

      <FloatingBubbles frame={frame} burst={burst} />

      {iconVisible && (
        <group
          position={[0, iconY, iconZ]}
          scale={iconScale}
          rotation={[Math.sin(frame / 30) * 0.15, iconRotY, 0]}
        >
          <ChatBubble3D />
        </group>
      )}

      {phoneVisible && (
        <group position={[0, phoneY, 0]} rotation={[phoneRotX, phoneRotY, 0]}>
          <Phone3D frame={frame} fps={fps} />
        </group>
      )}

      {frame >= T_FEATURES && frame < T_OUTRO &&
        FEATURES.map(({ title, Icon }, i) => {
          const s = spring({
            frame: frame - T_FEATURES - 10 - i * 12,
            fps,
            config: { damping: 12 },
          });
          const out = interpolate(frame, [T_OUTRO - 15, T_OUTRO], [1, 0], clamp);
          return (
            <group
              key={title}
              position={[-1.75, FEATURE_Y[i], 0]}
              scale={s * out}
              rotation={[0.3, frame / 18 + i, 0.1]}
            >
              <Icon />
            </group>
          );
        })}
    </>
  );
};

// ---------------------------------------------------------------------------
// Textes en surimpression (HTML par-dessus la 3D)
// ---------------------------------------------------------------------------
const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = (a: number, b: number, c: number, d: number) =>
    interpolate(frame, [a, b, c, d], [0, 1, 1, 0], clamp);

  const introText = fade(25, 45, T_PHONE - 20, T_PHONE - 5);
  const chatTitle = fade(T_PHONE + 20, T_PHONE + 40, T_FEATURES - 20, T_FEATURES - 5);
  const outro = (i: number) =>
    interpolate(frame, [T_OUTRO + 15 + i * 10, T_OUTRO + 27 + i * 10], [0, 1], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: "white" }}>
      {/* Intro */}
      <div
        style={{
          position: "absolute",
          top: 1180,
          width: "100%",
          textAlign: "center",
          opacity: introText,
          transform: `translateY(${(1 - introText) * 50}px)`,
        }}
      >
        <div style={{ fontSize: 140, fontWeight: 800, textShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
          WhatsApp
        </div>
        <div style={{ fontSize: 56, marginTop: 10 }}>Restez en contact, partout.</div>
      </div>

      {/* Conversation */}
      <div
        style={{
          position: "absolute",
          top: 70,
          width: "100%",
          textAlign: "center",
          fontSize: 66,
          fontWeight: 800,
          opacity: chatTitle,
          textShadow: "0 6px 20px rgba(0,0,0,0.4)",
        }}
      >
        Discutez en temps réel
      </div>

      {/* Fonctionnalités */}
      {frame >= T_FEATURES &&
        frame < T_OUTRO &&
        FEATURES.map((f, i) => {
          const s = spring({
            frame: frame - T_FEATURES - 18 - i * 12,
            fps,
            config: { damping: 200 },
          });
          const out = interpolate(frame, [T_OUTRO - 15, T_OUTRO], [1, 0], clamp);
          const yPx = 960 - FEATURE_Y[i] * 205.8;
          return (
            <div
              key={f.title}
              style={{
                position: "absolute",
                left: 400,
                top: yPx - 70,
                width: 620,
                opacity: s * out,
                transform: `translateX(${(1 - s) * 200}px)`,
              }}
            >
              <div style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.1 }}>{f.title}</div>
              <div style={{ fontSize: 36, opacity: 0.85, marginTop: 10 }}>{f.sub}</div>
            </div>
          );
        })}

      {/* Fin */}
      {frame >= T_OUTRO && (
        <div style={{ position: "absolute", top: 1180, width: "100%", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 28 }}>
            {["Simple.", "Fiable.", "Privé."].map((w, i) => (
              <div
                key={w}
                style={{
                  fontSize: 84,
                  fontWeight: 800,
                  opacity: outro(i),
                  transform: `translateY(${(1 - outro(i)) * 40}px)`,
                  textShadow: "0 8px 24px rgba(0,0,0,0.35)",
                }}
              >
                {w}
              </div>
            ))}
          </div>
          <div
            style={{
              display: "inline-block",
              marginTop: 50,
              fontSize: 44,
              background: "rgba(255,255,255,0.2)",
              padding: "20px 44px",
              borderRadius: 60,
              opacity: outro(4),
            }}
          >
            Disponible sur iPhone et Android
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const WhatsApp3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  // Le dégradé de fond change doucement de teinte au fil de la vidéo
  const hue = interpolate(frame, [0, 600], [0, 25]);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 35%, ${GREEN}, ${DARK_GREEN} 55%, #062e29)`,
        filter: `hue-rotate(${hue}deg)`,
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 0, 10], fov: 50 }}
        gl={{ antialias: true }}
      >
        <Scene />
      </ThreeCanvas>
      <Overlay />
    </AbsoluteFill>
  );
};
