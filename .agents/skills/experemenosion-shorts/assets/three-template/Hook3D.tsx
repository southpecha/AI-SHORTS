import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Character, Pose } from "./Character";
import { Room } from "./Room";
import { C } from "./palette";

const Env: React.FC = () => {
  const { gl, scene } = useThree();
  React.useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.5;
    return () => {
      env.texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
};

const Cam: React.FC<{ frame: number; base: [number, number, number]; look: [number, number, number]; drift?: number }> = ({
  frame,
  base,
  look,
  drift = 1,
}) => {
  const { camera } = useThree();
  const t = frame / 30;
  const shake = Math.sin(t * 1.7) * 0.004 + Math.sin(t * 3.1) * 0.0015;
  camera.position.set(
    base[0] + Math.sin(t * 0.5) * 0.012 * drift + shake,
    base[1] + Math.cos(t * 0.42) * 0.008 * drift + shake * 0.6,
    base[2] - t * 0.006 * drift
  );
  camera.lookAt(look[0], look[1], look[2]);
  camera.updateProjectionMatrix();
  return null;
};

const Orb: React.FC<{ y: number; opacity: number; frame: number }> = ({ y, opacity, frame }) => {
  const s = 1 + Math.sin(frame / 9) * 0.04;
  return (
    <group position={[0.34, y, 0.16]} scale={s}>
      <mesh>
        <sphereGeometry args={[0.055, 48, 48]} />
        <meshStandardMaterial
          color="#ffd9a0"
          emissive="#ffb45c"
          emissiveIntensity={3.2 * opacity}
          roughness={0.25}
          transparent
          opacity={opacity}
        />
      </mesh>
      <pointLight color="#ffb45c" intensity={2.2 * opacity} distance={1.6} />
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 0.075 + Math.sin(frame / 14 + i) * 0.02;
        return (
          <mesh key={i} position={[Math.cos(a) * r, Math.sin(a * 1.3 + frame / 30) * r, Math.sin(a) * r * 0.6]}>
            <sphereGeometry args={[0.0045, 10, 10]} />
            <meshBasicMaterial color={i % 2 ? "#ffd23f" : "#ff3d5a"} transparent opacity={0.85 * opacity} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Hook3D: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const blink = useMemo(() => {
    const p = (t % 3.1) / 0.16;
    return p < 1 ? Math.sin(p * Math.PI) : 0;
  }, [t]);

  const pose: Pose = {
    breath: Math.sin(t * 1.6),
    look: 0.15 + Math.sin(t * 0.7) * 0.25,
    brow: 0.5,
    mouth: 0.15 + Math.sin(t * 2.2) * 0.1,
    blink,
    tilt: -0.04,
    turn: 0.06,
    armR: 0.75 + Math.sin(t * 1.2) * 0.02,
    armL: 0.02,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#0b0a1e" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ position: [0.3, 0.06, 1.42], fov: 30, near: 0.05, far: 40 }} shadows>
        <color attach="background" args={["#151033"]} />
        <fog attach="fog" args={["#1a1240", 2.4, 7]} />
        <Env />
        <ambientLight intensity={0.28} color="#8ea6ff" />
        <directionalLight
          position={[1.6, 2.2, 1.4]}
          intensity={2.6}
          color="#ffd9a0"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0005}
        />
        <pointLight position={[-1.1, 0.2, 0.9]} intensity={2.4} color="#5f7bff" distance={4} />
        <spotLight position={[-0.4, 1.4, -1.2]} intensity={6} color="#ff8a5c" angle={0.7} penumbra={1} distance={6} />

        <Room lamp={1} window={1} />
        <group position={[0, 0.02, 0.12]}>
          <Character pose={pose} scale={1} />
        </group>
        <Orb y={0.3} opacity={Math.max(0, 1 - Math.max(0, (t - 3.2) / 1.6))} frame={frame} />
        <Cam frame={frame} base={[0.3, 0.06, 1.42]} look={[0, -0.02, 0]} />


      </ThreeCanvas>

      <AbsoluteFill
        style={{
          background:
            "radial-gradient(120% 80% at 50% 45%, rgba(0,0,0,0) 38%, rgba(4,3,14,0.55) 78%, rgba(3,2,10,0.9) 100%)",
          mixBlendMode: "multiply",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='160' height='160' filter='url(%23n)' opacity='0.5'/></svg>\")",
          opacity: 0.07,
          mixBlendMode: "overlay",
        }}
      />
      <AbsoluteFill style={{ justifyContent: "flex-end", paddingBottom: 260 }}>
        <div
          style={{
            margin: "0 90px",
            padding: "26px 40px",
            borderRadius: 46,
            background: "rgba(10,12,34,0.72)",
            border: "2px solid rgba(255,210,140,0.25)",
            color: C.cream,
            fontFamily: "'Unbounded', Arial Black, sans-serif",
            fontWeight: 800,
            fontSize: 54,
            lineHeight: 1.2,
            textAlign: "center",
            letterSpacing: -0.5,
          }}
        >
          ТЫ ТОЛЬКО ЧТО ЗАБЫЛ СОН
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
