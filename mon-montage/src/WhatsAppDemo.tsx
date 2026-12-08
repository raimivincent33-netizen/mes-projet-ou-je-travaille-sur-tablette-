import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// Vidéo d'exemple de 20 s (30 images/s, 600 images), format vertical 1080x1920.
// Icône dessinée à la main : ce n'est pas le logo officiel de WhatsApp.

const GREEN = "#25D366";
const DARK_GREEN = "#075E54";
const TEAL = "#128C7E";
const CHAT_BG = "#ECE5DD";
const BUBBLE_ME = "#DCF8C6";
const FONT =
  "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const ChatIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <circle cx="50" cy="46" r="38" fill="white" />
    <path d="M22 70 L14 90 L36 80 Z" fill="white" />
    <circle cx="50" cy="46" r="30" fill={GREEN} />
    <circle cx="38" cy="46" r="4.5" fill="white" />
    <circle cx="50" cy="46" r="4.5" fill="white" />
    <circle cx="62" cy="46" r="4.5" fill="white" />
  </svg>
);

// ---------- Scène 1 : intro (0 à 3 s) ----------
const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 10 } });
  const textIn = spring({ frame: frame - 15, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [75, 90], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${GREEN}, ${DARK_GREEN})`,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
        opacity: exit,
      }}
    >
      <div style={{ transform: `scale(${pop}) rotate(${(1 - pop) * -30}deg)` }}>
        <ChatIcon size={360} />
      </div>
      <div
        style={{
          color: "white",
          fontSize: 130,
          fontWeight: 800,
          marginTop: 40,
          opacity: textIn,
          transform: `translateY(${(1 - textIn) * 60}px)`,
        }}
      >
        WhatsApp
      </div>
      <div
        style={{
          color: "white",
          fontSize: 56,
          marginTop: 20,
          opacity: textIn * 0.9,
        }}
      >
        Restez en contact, partout.
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scène 2 : conversation (3 à 13 s) ----------
type Msg = { from: "me" | "them"; text: string; at: number; time: string };
const MESSAGES: Msg[] = [
  { from: "them", text: "Coucou ! Tu viens ce soir ? 🎉", at: 20, time: "18:02" },
  { from: "me", text: "Oui bien sûr ! À quelle heure ?", at: 70, time: "18:03" },
  { from: "them", text: "20h chez moi 🍕", at: 135, time: "18:03" },
  { from: "me", text: "Parfait, j'apporte le dessert 😋", at: 185, time: "18:04" },
  { from: "them", text: "Trop bien, à tout à l'heure !", at: 245, time: "18:04" },
];

const Ticks: React.FC<{ read: boolean }> = ({ read }) => (
  <svg width="34" height="20" viewBox="0 0 34 20" style={{ marginLeft: 8 }}>
    <path
      d="M2 11 L8 17 L20 3 M12 15 L14 17 L28 3"
      stroke={read ? "#34B7F1" : "#8A8A8A"}
      strokeWidth="3"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Bubble: React.FC<{ msg: Msg; frame: number; fps: number }> = ({
  msg,
  frame,
  fps,
}) => {
  const s = spring({ frame: frame - msg.at, fps, config: { damping: 14 } });
  if (frame < msg.at) return null;
  const me = msg.from === "me";
  const read = frame > msg.at + 35;
  return (
    <div
      style={{
        alignSelf: me ? "flex-end" : "flex-start",
        background: me ? BUBBLE_ME : "white",
        borderRadius: 22,
        borderTopRightRadius: me ? 4 : 22,
        borderTopLeftRadius: me ? 22 : 4,
        padding: "18px 24px 12px",
        maxWidth: "78%",
        fontSize: 38,
        color: "#111",
        boxShadow: "0 2px 2px rgba(0,0,0,0.12)",
        transform: `scale(${s})`,
        transformOrigin: me ? "bottom right" : "bottom left",
        opacity: s,
      }}
    >
      {msg.text}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          fontSize: 24,
          color: "#777",
          marginTop: 6,
        }}
      >
        {msg.time}
        {me && <Ticks read={read} />}
      </div>
    </div>
  );
};

const Typing: React.FC<{ frame: number }> = ({ frame }) => (
  <div
    style={{
      alignSelf: "flex-start",
      background: "white",
      borderRadius: 22,
      borderTopLeftRadius: 4,
      padding: "22px 28px",
      display: "flex",
      gap: 10,
    }}
  >
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          background: "#999",
          transform: `translateY(${Math.sin((frame + i * 6) / 4) * 6}px)`,
        }}
      />
    ))}
  </div>
);

const Conversation: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phoneIn = spring({ frame, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [285, 300], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // L'autre personne « écrit » juste avant chacun de ses messages.
  const typing = MESSAGES.some(
    (m) => m.from === "them" && frame >= m.at - 25 && frame < m.at,
  );
  const status = typing ? "en train d'écrire…" : "en ligne";

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${DARK_GREEN}, #0b3d36)`,
        alignItems: "center",
        fontFamily: FONT,
        opacity: exit,
      }}
    >
      <div
        style={{
          color: "white",
          fontSize: 64,
          fontWeight: 800,
          marginTop: 110,
          opacity: phoneIn,
        }}
      >
        Discutez en temps réel
      </div>
      <div
        style={{
          marginTop: 60,
          width: 860,
          height: 1520,
          borderRadius: 70,
          background: "#111",
          padding: 22,
          transform: `translateY(${(1 - phoneIn) * 900}px)`,
          boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 52,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            background: CHAT_BG,
          }}
        >
          {/* En-tête de la discussion */}
          <div
            style={{
              background: TEAL,
              padding: "60px 30px 26px",
              display: "flex",
              alignItems: "center",
              gap: 22,
              color: "white",
            }}
          >
            <div
              style={{
                width: 90,
                height: 90,
                borderRadius: 45,
                background: "#F4B400",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 46,
                fontWeight: 700,
              }}
            >
              S
            </div>
            <div>
              <div style={{ fontSize: 44, fontWeight: 700 }}>Sarah</div>
              <div style={{ fontSize: 30, opacity: 0.85 }}>{status}</div>
            </div>
          </div>
          {/* Messages */}
          <div
            style={{
              flex: 1,
              padding: 28,
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              gap: 20,
            }}
          >
            {MESSAGES.map((m) => (
              <Bubble key={m.text} msg={m} frame={frame} fps={fps} />
            ))}
            {typing && <Typing frame={frame} />}
          </div>
          {/* Barre de saisie */}
          <div
            style={{
              padding: 22,
              display: "flex",
              gap: 16,
              alignItems: "center",
            }}
          >
            <div
              style={{
                flex: 1,
                background: "white",
                borderRadius: 50,
                padding: "24px 32px",
                fontSize: 34,
                color: "#999",
              }}
            >
              Message
            </div>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                background: TEAL,
              }}
            />
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scène 3 : fonctionnalités (13 à 17 s) ----------
const FEATURES = [
  { title: "Appels vocaux et vidéo", sub: "Gratuits, partout dans le monde", color: "#34B7F1" },
  { title: "Chiffrement de bout en bout", sub: "Vos messages restent privés", color: GREEN },
  { title: "Statuts, photos et vidéos", sub: "Partagez vos moments", color: "#F4B400" },
];

const Features: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exit = interpolate(frame, [105, 120], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill
      style={{
        background: "#0b3d36",
        justifyContent: "center",
        padding: 80,
        gap: 50,
        fontFamily: FONT,
        opacity: exit,
      }}
    >
      {FEATURES.map((f, i) => {
        const s = spring({ frame: frame - i * 15, fps, config: { damping: 15 } });
        return (
          <div
            key={f.title}
            style={{
              background: "white",
              borderRadius: 40,
              padding: "50px 50px",
              display: "flex",
              alignItems: "center",
              gap: 40,
              transform: `translateX(${(1 - s) * (i % 2 ? 1200 : -1200)}px)`,
            }}
          >
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 55,
                background: f.color,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontSize: 60,
                fontWeight: 800,
              }}
            >
              {i + 1}
            </div>
            <div>
              <div style={{ fontSize: 52, fontWeight: 800, color: "#111" }}>
                {f.title}
              </div>
              <div style={{ fontSize: 38, color: "#555", marginTop: 8 }}>
                {f.sub}
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- Scène 4 : fin (17 à 20 s) ----------
const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12 } });
  const words = ["Simple.", "Fiable.", "Privé."];
  const pulse = 1 + Math.sin(frame / 6) * 0.03;
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${GREEN}, ${DARK_GREEN})`,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
        color: "white",
      }}
    >
      <div style={{ transform: `scale(${s * pulse})` }}>
        <ChatIcon size={260} />
      </div>
      <div style={{ display: "flex", gap: 30, marginTop: 50 }}>
        {words.map((w, i) => {
          const o = interpolate(frame, [10 + i * 10, 22 + i * 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          });
          return (
            <div
              key={w}
              style={{
                fontSize: 80,
                fontWeight: 800,
                opacity: o,
                transform: `translateY(${(1 - o) * 40}px)`,
              }}
            >
              {w}
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 60,
          fontSize: 44,
          background: "rgba(255,255,255,0.2)",
          padding: "20px 44px",
          borderRadius: 60,
          opacity: interpolate(frame, [45, 60], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Disponible sur iPhone et Android
      </div>
    </AbsoluteFill>
  );
};

export const WhatsAppDemo: React.FC = () => (
  <AbsoluteFill style={{ background: "black" }}>
    <Sequence durationInFrames={90}>
      <Intro />
    </Sequence>
    <Sequence from={90} durationInFrames={300}>
      <Conversation />
    </Sequence>
    <Sequence from={390} durationInFrames={120}>
      <Features />
    </Sequence>
    <Sequence from={510} durationInFrames={90}>
      <Outro />
    </Sequence>
  </AbsoluteFill>
);
