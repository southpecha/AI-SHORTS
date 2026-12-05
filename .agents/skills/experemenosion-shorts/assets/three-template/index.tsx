import React from "react";
import { Composition, registerRoot } from "remotion";
import { Hook3D } from "./Hook3D";

registerRoot(() => (
  <>
    <Composition id="Hook3D" component={Hook3D} durationInFrames={165} fps={30} width={1080} height={1920} />
  </>
));
