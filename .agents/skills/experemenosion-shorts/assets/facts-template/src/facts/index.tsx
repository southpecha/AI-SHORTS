import React from "react";
import { AbsoluteFill, Audio, Composition, registerRoot, Sequence, staticFile, useCurrentFrame } from "remotion";
import episode from "./episode.json";
import { Scene } from "./Scene";

type Shot = (typeof episode.scenes)[number] & {voice: string | null};

const ShotView: React.FC<{shot: Shot}> = ({shot}) => {
  const frame = useCurrentFrame();
  const cue = shot.cues.find((line) => line.from <= frame && frame < line.to);
  return (
    <AbsoluteFill>
      <Scene id={shot.id} frame={frame} duration={shot.frames} cues={shot.cues} activeCue={cue} speaking={Boolean(shot.voice && cue)} />
      {shot.voice ? <Audio src={staticFile(shot.voice)} /> : null}
      {cue && (
        <div style={{position: "absolute", left: 90, width: 810, top: 1440, display: "flex", justifyContent: "center", textAlign: "center"}}>
          <div style={{maxWidth: "100%", boxSizing: "border-box", font: "800 61px/1.1 Arial, sans-serif", color: "#fffdf3", padding: "18px 30px", borderRadius: 28, background: "#1f1732", boxShadow: "0 9px 0 rgba(20,13,33,.24)", overflowWrap: "break-word"}}>
            {cue.text}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

let total = 0;
const sequences = episode.scenes.map((shot) => {
  const from = total;
  total += shot.frames;
  return <Sequence key={shot.id} from={from} durationInFrames={shot.frames}><ShotView shot={shot} /></Sequence>;
});

const Video: React.FC = () => <AbsoluteFill>{sequences}</AbsoluteFill>;
const Root: React.FC = () => (
  <Composition id="FactsCartoon" component={Video} durationInFrames={total} fps={episode.fps} width={1080} height={1920} />
);
registerRoot(Root);
