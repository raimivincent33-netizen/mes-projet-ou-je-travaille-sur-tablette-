import React, { useEffect, useMemo, useState } from "react";
import { RoundedBox } from "@react-three/drei";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import type { Logo } from "./theme";

// Logo 3D brillant réglable : un corps (carré arrondi, rond, carré) + un symbole blanc en relief.
// Ou bien une image (PNG) posée sur une plaque brillante.

export const formeSymbole = (symbole: string): THREE.Shape | null => {
  const s = new THREE.Shape();
  if (symbole === "play") {
    s.moveTo(-0.42, 0.52);
    s.lineTo(-0.42, -0.52);
    s.lineTo(0.62, 0);
  } else if (symbole === "eclair") {
    s.moveTo(0.16, 0.7);
    s.lineTo(-0.42, -0.06);
    s.lineTo(-0.03, -0.06);
    s.lineTo(-0.18, -0.7);
    s.lineTo(0.42, 0.1);
    s.lineTo(0.03, 0.1);
  } else if (symbole === "etoile") {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.68 : 0.28;
      const a = Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
  } else if (symbole === "coeur") {
    s.moveTo(0, -0.6);
    s.bezierCurveTo(-0.2, -0.4, -0.7, -0.1, -0.62, 0.25);
    s.bezierCurveTo(-0.55, 0.6, -0.1, 0.62, 0, 0.32);
    s.bezierCurveTo(0.1, 0.62, 0.55, 0.6, 0.62, 0.25);
    s.bezierCurveTo(0.7, -0.1, 0.2, -0.4, 0, -0.6);
  } else {
    return null;
  }
  s.closePath();
  return s;
};

// Texture d'une lettre blanche (pour symbole = "lettre"), dessinée sur un canvas.
export const textureLettre = (lettre: string, police: string) => {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.font = `900 400px ${police}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(lettre, 256, 280);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const useImage = (src: string | null) => {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const [handle] = useState(() => (src ? delayRender("logo " + src) : null));
  useEffect(() => {
    if (!src || handle === null) return;
    new THREE.TextureLoader().load(
      src.startsWith("http") ? src : staticFile(src),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        setTex(t);
        continueRender(handle);
      },
      undefined,
      () => continueRender(handle),
    );
  }, [src, handle]);
  return tex;
};

export const Logo3D: React.FC<{ logo: Logo; couleur: string; police?: string }> = ({ logo, couleur, police = "Inter, Arial" }) => {
  const forme = logo.type === "forme" ? logo : null;
  const geo = useMemo(() => {
    const s = forme ? formeSymbole(forme.symbole) : null;
    return s ? new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 }) : null;
  }, [forme]);
  const lettre = useMemo(
    () => (forme && forme.symbole === "lettre" ? textureLettre(forme.lettre ?? "A", police) : null),
    [forme, police],
  );
  const image = useImage(logo.type === "image" ? logo.src : null);
  const brillant = <meshPhysicalMaterial color={couleur} roughness={0.22} clearcoat={1} clearcoatRoughness={0.08} />;
  const corps = forme?.corps ?? "carre-arrondi";
  return (
    <group>
      {corps === "rond" ? (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.35, 1.35, 0.7, 96]} />
          {brillant}
        </mesh>
      ) : corps === "carre" ? (
        <RoundedBox args={[2.5, 2.5, 0.7]} radius={0.5} smoothness={10}>
          {brillant}
        </RoundedBox>
      ) : (
        <RoundedBox args={[3.2, 2.24, 0.7]} radius={0.5} smoothness={10}>
          {brillant}
        </RoundedBox>
      )}
      {geo && (
        <mesh geometry={geo} position={[0.02, 0, 0.32]}>
          <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} />
        </mesh>
      )}
      {lettre && (
        <mesh position={[0, 0, 0.37]}>
          <planeGeometry args={[1.7, 1.7]} />
          <meshBasicMaterial map={lettre} transparent toneMapped={false} />
        </mesh>
      )}
      {image && (
        <mesh position={[0, 0, 0.37]}>
          <planeGeometry args={[1.9, 1.9 * ((image.image as HTMLImageElement).height / (image.image as HTMLImageElement).width)]} />
          <meshBasicMaterial map={image} transparent toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

// Le même logo en 2D, dessiné sur un canvas (écran du téléphone, icônes de notifications).
export const dessinerLogo2D = (ctx: CanvasRenderingContext2D, logo: Logo, cx: number, cy: number, taille: number, police: string) => {
  ctx.fillStyle = "white";
  if (logo.type === "image") return;
  if (logo.symbole === "lettre") {
    ctx.font = `900 ${taille * 1.2}px ${police}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(logo.lettre ?? "A", cx, cy + taille * 0.08);
    return;
  }
  const s = formeSymbole(logo.symbole);
  if (!s) return;
  const pts = s.getPoints(24);
  ctx.beginPath();
  pts.forEach((p, i) => {
    const x = cx + p.x * taille;
    const y = cy - p.y * taille;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fill();
};
