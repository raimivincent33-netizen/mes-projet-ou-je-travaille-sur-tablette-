import { Composition, Folder } from "remotion";
import { HelloWorld } from "./HelloWorld";
import { WhatsAppDemo } from "./WhatsAppDemo";
import { WhatsApp3D } from "./WhatsApp3D";
import { SpotifyPub } from "./SpotifyPub";
import { WhatsAppPub } from "./WhatsAppPub";
import { YouTubePub } from "./YouTubePub";
import { YouTubeTunnel } from "./YouTubeTunnel";
import { Animation3D, calculerAnimation3D, THEME_YOUTUBE } from "./styles/animation-3d";
import { PULSE_GYM } from "./PulseGym";
import { FORGE_CARTES, FORGE_PARTICULES, FORGE_SALLE3D } from "./ForgeClub";
import { calculerPubIA, PubIA } from "./PubIA";
import { TestStudio } from "./pubia/TestStudio";
import { calculerPubIA2, PubIA2 } from "./PubIA2";
import { Logo } from "./HelloWorld/Logo";
import { Title } from "./HelloWorld/Title";

// Each <Composition> is an entry in the sidebar!

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Elements">
        <Composition
          id="Logo"
          component={Logo}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            logoColor1: "#91EAE4",
            logoColor2: "#86A8E7",
          }}
        />
        <Composition
          id="Title"
          component={Title}
          durationInFrames={115}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{
            titleText: "Welcome to Remotion",
            titleColor: "#000000",
          }}
        />
      </Folder>
      <Composition
        // You can take the "id" to render a video:
        // bunx remotion render HelloWorld
        id="HelloWorld"
        component={HelloWorld}
        durationInFrames={150}
        fps={30}
        width={1920}
        height={1080}
        // You can override these props for each render:
        // https://www.remotion.dev/docs/parametrized-rendering
        defaultProps={{
          titleText: "Welcome to Remotion",
          titleColor: "#000000",
        }}
      />
      <Composition
        id="WhatsAppDemo"
        component={WhatsAppDemo}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="WhatsApp3D"
        component={WhatsApp3D}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="SpotifyPub"
        component={SpotifyPub}
        durationInFrames={900}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="WhatsAppPub"
        component={WhatsAppPub}
        durationInFrames={900}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="YouTubePub"
        component={YouTubePub}
        durationInFrames={900}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="YouTubeTunnel"
        component={YouTubeTunnel}
        durationInFrames={900}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition id="PubIA" component={PubIA} calculateMetadata={calculerPubIA} durationInFrames={60} fps={60} width={1080} height={1920} />
      <Composition id="PubIA2" component={PubIA2} calculateMetadata={calculerPubIA2} durationInFrames={60} fps={60} width={1080} height={1920} />
      <Composition id="Test-Studio" component={TestStudio} durationInFrames={120} fps={60} width={1080} height={1920} />
      <Folder name="Style-Animation-3D">
        {/* Démo de toutes les scènes du style, avec le thème YouTube */}
        <Composition
          id="Animation3D-Demo"
          component={Animation3D}
          calculateMetadata={calculerAnimation3D}
          durationInFrames={60}
          fps={60}
          width={1920}
          height={1080}
          defaultProps={{
            theme: THEME_YOUTUBE,
            format: "horizontal" as const,
            scenes: [
              { effet: "montage" as const, duree: 3.5 },
              { effet: "cartes" as const, duree: 3, transition: "ciseaux" as const },
              { effet: "compteur" as const, duree: 2.5, transition: "vhs" as const },
              { effet: "notifications" as const, duree: 2.5 },
              { effet: "tunnel" as const, duree: 4, transition: "coupe" as const },
              { effet: "fin" as const, duree: 4 },
            ],
          }}
        />
        <Composition
          id="PulseGym"
          component={Animation3D}
          calculateMetadata={calculerAnimation3D}
          durationInFrames={60}
          fps={60}
          width={1080}
          height={1920}
          defaultProps={PULSE_GYM}
        />
        {/* FORGE CLUB : plans 3D montés avec les parties HTML (gym-v2/4-combo) */}
        <Composition id="ForgeClub-Cartes" component={Animation3D} calculateMetadata={calculerAnimation3D} durationInFrames={60} fps={30} width={1080} height={1920} defaultProps={FORGE_CARTES} />
        <Composition id="ForgeClub-Particules" component={Animation3D} calculateMetadata={calculerAnimation3D} durationInFrames={60} fps={30} width={1080} height={1920} defaultProps={FORGE_PARTICULES} />
        <Composition id="ForgeClub-Salle3D" component={Animation3D} calculateMetadata={calculerAnimation3D} durationInFrames={60} fps={30} width={1080} height={1920} defaultProps={FORGE_SALLE3D} />
        {/* Essai de l'effet logo en particules */}
        <Composition
          id="Test-Particules"
          component={Animation3D}
          calculateMetadata={calculerAnimation3D}
          durationInFrames={60}
          fps={60}
          width={1080}
          height={1920}
          defaultProps={{
            theme: PULSE_GYM.theme,
            format: "vertical" as const,
            scenes: [{ effet: "particules" as const, duree: 4 }],
          }}
        />
        {/* Essai d'une transition seule */}
        <Composition
          id="Test-Globe"
          component={Animation3D}
          calculateMetadata={calculerAnimation3D}
          durationInFrames={60}
          fps={60}
          width={1080}
          height={1920}
          defaultProps={{
            theme: PULSE_GYM.theme,
            format: "vertical" as const,
            scenes: [
              { effet: "compteur" as const, duree: 2, transition: "globe" as const },
              { effet: "notifications" as const, duree: 2 },
            ],
          }}
        />
      </Folder>
    </>
  );
};
