import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Camera, Studio, Titre3D, usePolice3D } from "../styles/animation-3d/Studio3D";
import { FuiteLumiere, Grain, Vignettage } from "../styles/animation-3d/PostFilm";

export const TestStudio: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const font = usePolice3D();
  const s = spring({ frame: f, fps, config: { damping: 9 } });
  return (
    <AbsoluteFill style={{ background: "#0b0614" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.6, 9], fov: 40 }}>
        <Camera position={[Math.sin(f / 60) * 1.5, 0.8, 9 - f / 60]} cible={[0, 0.2, 0]} />
        <Studio lumieres={{ cle: "#ff2e88", contre: "#00c8ff", ambiance: "#7b5cff" }} fond="#0b0614">
          {font && (
            <>
              <Titre3D font={font} texte="0 €" taille={1.6} profondeur={0.5} matiere="chrome" couleur="#ffffff" position={[0, (1 - s) * 5 + 0.4, 0]} rotation={[0, Math.sin(f / 40) * 0.3, 0]} />
              <Titre3D font={font} texte="PUB IA" taille={0.7} profondeur={0.25} matiere="brillant" couleur="#ff6b2c" emissif="#ff6b2c" emission={0.6} position={[0, -0.9, 0.5]} />
            </>
          )}
        </Studio>
      </ThreeCanvas>
      <FuiteLumiere duree={120} seed={3} />
      <Vignettage />
      <Grain />
    </AbsoluteFill>
  );
};
