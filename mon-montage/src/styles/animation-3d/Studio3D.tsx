import React, { useEffect, useMemo, useState } from "react";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { ThreeElements, useThree } from "@react-three/fiber";
import { continueRender, delayRender, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Font, FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";

// Boîte à outils « studio 3D » (rendu façon Blender) :
// éclairage studio par panneaux lumineux (reflets réalistes, aucun fichier HDR externe),
// sol brillant + ombres douces, brouillard. Le grain, le vignettage et les fuites de lumière sont
// dans PostFilm.tsx (posés par-dessus en 2D : le post-traitement WebGL ne marche pas sans carte graphique).

export type Lumieres = { cle: string; contre: string; ambiance: string };

export const Studio: React.FC<{
  lumieres: Lumieres;
  fond: string;
  sol?: boolean;
  brouillard?: [number, number];
  children: React.ReactNode;
}> = ({ lumieres, fond, sol = true, brouillard = [9, 26], children }) => {
  return (
    <>
      <color attach="background" args={[fond]} />
      <fog attach="fog" args={[fond, brouillard[0], brouillard[1]]} />
      <ambientLight intensity={0.25} color={lumieres.ambiance} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} color="#ffffff" />
      <spotLight position={[-5, 4, 3]} angle={0.5} penumbra={0.8} intensity={60} color={lumieres.cle} />
      <spotLight position={[5, 3, -4]} angle={0.6} penumbra={1} intensity={80} color={lumieres.contre} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={6} position={[0, 5, -6]} scale={[12, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={5} position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={4} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} color={lumieres.cle} />
        <Lightformer form="rect" intensity={4} position={[6, 1, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color={lumieres.contre} />
        <Lightformer form="ring" intensity={2} position={[0, 3, 6]} scale={3} color="#ffffff" />
        {/* Grand panneau face aux objets : le chrome reflète du clair (sinon il paraît noir) */}
        <Lightformer form="rect" intensity={2.2} position={[0, 0.5, 10]} scale={[14, 5, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.5} position={[0, -3, 6]} rotation-x={-Math.PI / 3} scale={[12, 3, 1]} color={lumieres.cle} />
      </Environment>
      {sol && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.6, 0]}>
            <planeGeometry args={[80, 80]} />
            <meshPhysicalMaterial color={fond} roughness={0.55} metalness={0.3} clearcoat={0.15} clearcoatRoughness={0.4} envMapIntensity={0.08} />
          </mesh>
          <ContactShadows position={[0, -1.59, 0]} opacity={0.65} scale={14} blur={2.6} far={5} resolution={512} frames={1} />
        </>
      )}
      {children}
    </>
  );
};

// Caméra pilotée à la main : position, cible, et un léger « tremblé caméra à l'épaule » (déterministe).
export const Camera: React.FC<{ position: [number, number, number]; cible?: [number, number, number]; tremble?: number; fov?: number }> = ({
  position,
  cible = [0, 0, 0],
  tremble = 1,
  fov,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const n = (k: string) => (Math.sin(t * (1.3 + random(k) * 0.7) + random(k + "p") * 6) * 0.6 + Math.sin(t * (2.9 + random(k + "q")) + 1) * 0.4) * 0.025 * tremble;
  camera.position.set(position[0] + n("x"), position[1] + n("y"), position[2]);
  camera.lookAt(cible[0] + n("cx") * 0.5, cible[1] + n("cy") * 0.5, cible[2]);
  if (fov && camera.fov !== fov) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

// Police 3D (Inter Display Black convertie par scripts/police-3d.cjs).
export const usePolice3D = (src = "polices/inter-black.json") => {
  const [font, setFont] = useState<Font | null>(null);
  const [handle] = useState(() => delayRender("police 3D"));
  useEffect(() => {
    fetch(staticFile(src))
      .then((r) => r.json())
      .then((j) => {
        setFont(new FontLoader().parse(j));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [src, handle]);
  return font;
};

export type Matiere = "chrome" | "verre" | "brillant" | "mat";
export const materiau = (m: Matiere, couleur: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
  const base: THREE.MeshPhysicalMaterialParameters =
    m === "chrome"
      ? { color: couleur, metalness: 1, roughness: 0.12, envMapIntensity: 1.6 }
      : m === "verre"
        ? { color: couleur, metalness: 0, roughness: 0.05, transmission: 0.95, thickness: 0.6, ior: 1.45, clearcoat: 1, envMapIntensity: 1.4 }
        : m === "brillant"
          ? { color: couleur, metalness: 0.1, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.2 }
          : { color: couleur, metalness: 0, roughness: 0.8 };
  return new THREE.MeshPhysicalMaterial({ ...base, ...extra });
};

// Titre 3D en relief avec biseau, centré.
export const Titre3D: React.FC<{
  font: Font;
  texte: string;
  taille?: number;
  profondeur?: number;
  matiere?: Matiere;
  couleur: string;
  emissif?: string; // couleur qui « brille » (prise par le bloom)
  emission?: number;
  opacite?: number;
} & ThreeElements["group"]> = ({ font, texte, taille = 1, profondeur = 0.3, matiere = "brillant", couleur, emissif, emission = 0, opacite = 1, ...groupe }) => {
  const geo = useMemo(() => {
    const g = new TextGeometry(texte, { font, size: taille, depth: profondeur, curveSegments: 10, bevelEnabled: true, bevelThickness: taille * 0.04, bevelSize: taille * 0.025, bevelSegments: 5 });
    g.computeBoundingBox();
    const b = g.boundingBox!;
    g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
    return g;
  }, [font, texte, taille, profondeur]);
  const mat = useMemo(
    () => materiau(matiere, couleur, emissif ? { emissive: new THREE.Color(emissif), emissiveIntensity: emission, transparent: opacite < 1, opacity: opacite } : { transparent: opacite < 1, opacity: opacite }),
    [matiere, couleur, emissif, emission, opacite],
  );
  return (
    <group {...groupe}>
      <mesh geometry={geo} material={mat} />
    </group>
  );
};

// Poussière lumineuse qui flotte dans les faisceaux (effet cinéma). Positions déterministes.
export const Poussiere: React.FC<{ nombre?: number; couleur?: string; zone?: [number, number, number] }> = ({ nombre = 260, couleur = "#ffffff", zone = [8, 6, 8] }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nombre * 3), 3));
    return g;
  }, [nombre]);
  const pos = geo.attributes.position.array as Float32Array;
  for (let i = 0; i < nombre; i++) {
    const vy = 0.05 + random(`dv${i}`) * 0.12;
    pos[i * 3] = (random(`dx${i}`) - 0.5) * zone[0] + Math.sin(t * 0.4 + i) * 0.15;
    pos[i * 3 + 1] = ((((random(`dy${i}`) * zone[1] + t * vy) % zone[1]) + zone[1]) % zone[1]) - zone[1] / 2;
    pos[i * 3 + 2] = (random(`dz${i}`) - 0.5) * zone[2];
  }
  geo.attributes.position.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.035} color={couleur} transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
    </points>
  );
};
