import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { C } from "./palette";

export type Pose = {
  breath?: number;
  look?: number;
  brow?: number;
  mouth?: number;
  blink?: number;
  tilt?: number;
  turn?: number;
  armL?: number;
  armR?: number;
  bodyLean?: number;
};

const skinMat = { color: C.skin, roughness: 0.62, metalness: 0, clearcoat: 0.15 } as const;

const Head: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { look = 0, brow = 0, mouth = 0, blink = 0, tilt = 0, turn = 0 } = pose;

  const headGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.17, 96, 96);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      const t = Math.max(0, -y / 0.17);
      const taper = 1 - 0.4 * Math.pow(t, 1.8);
      let nz = z * (1 - 0.16 * Math.pow(t, 2));
      nz += 0.05 * Math.pow(t, 3.2);
      if (z < 0) nz *= 0.93;
      p.setXYZ(i, x * taper, y * 1.06, nz);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const browGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0, 0),
      new THREE.Vector3(-0.022, 0.012, 0.004),
      new THREE.Vector3(0.008, 0.004, 0.002),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.0072, 12, false);
  }, []);

  const smileGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, 0, 0),
      new THREE.Vector3(0, -0.009, 0.004),
      new THREE.Vector3(0.03, 0, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.0052, 12, false);
  }, []);

  const eyeY = 0.022;
  const eyeX = 0.05;
  const eyeZ = 0.133;
  const eyeR = 0.032;

  return (
    <group rotation={[0, turn, tilt]}>
      <mesh geometry={headGeo} castShadow receiveShadow>
        <meshPhysicalMaterial color={C.skin} roughness={0.58} clearcoat={0.2} clearcoatRoughness={0.6} />
      </mesh>

      {/* ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.168, -0.004, 0.004]} scale={[0.5, 1, 0.78]} castShadow>
          <sphereGeometry args={[0.038, 32, 32]} />
          <meshPhysicalMaterial color={C.skinDeep} roughness={0.6} />
        </mesh>
      ))}

      {/* eyes */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * eyeX, eyeY, eyeZ]} scale={[1, 1 - blink * 0.92, 1]}>
          <mesh>
            <sphereGeometry args={[eyeR, 48, 48]} />
            <meshPhysicalMaterial color="#f6ede2" roughness={0.25} clearcoat={1} clearcoatRoughness={0.08} />
          </mesh>
          <group position={[look * 0.008, 0, eyeR * 0.62]}>
            <mesh>
              <sphereGeometry args={[0.0155, 40, 40]} />
              <meshPhysicalMaterial color={C.iris} roughness={0.12} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0, 0.006]}>
              <sphereGeometry args={[0.0082, 32, 32]} />
              <meshPhysicalMaterial color={C.pupil} roughness={0.18} clearcoat={1} />
            </mesh>
            <mesh position={[0.0045, 0.006, 0.0105]}>
              <sphereGeometry args={[0.0038, 16, 16]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
          {/* lid line */}
          <mesh rotation={[0.1, 0, 0]} position={[0, eyeR * 0.52 - blink * eyeR * 0.5, 0.004]}>
            <torusGeometry args={[eyeR * 0.92, 0.0035, 8, 28, Math.PI]} />
            <meshStandardMaterial color={C.hair} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* brows */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={browGeo}
          position={[s * 0.048, 0.086 - brow * 0.012, 0.145]}
          rotation={[0.1, 0, s * (0.12 + brow * 0.1)]}
          scale={[s, 1, 1]}
          castShadow
        >
          <meshStandardMaterial color={C.hair} roughness={0.55} />
        </mesh>
      ))}

      {/* nose */}
      <mesh position={[0, -0.008, 0.157]} scale={[0.85, 1.25, 0.9]} castShadow>
        <sphereGeometry args={[0.019, 32, 32]} />
        <meshPhysicalMaterial color={C.skinDeep} roughness={0.55} clearcoat={0.2} />
      </mesh>

      {/* mouth */}
      <group position={[0, -0.058, 0.147]} scale={[1.05, 1 + mouth * 1.4, 1]}>
        <mesh geometry={smileGeo} castShadow>
          <meshStandardMaterial color={C.lip} roughness={0.45} />
        </mesh>
        {mouth > 0.05 && (
          <mesh position={[0, -0.008, -0.002]} scale={[0.75, mouth * 0.8, 0.6]}>
            <sphereGeometry args={[0.018, 24, 24]} />
            <meshStandardMaterial color="#5d2530" roughness={0.6} />
          </mesh>
        )}
      </group>

      {/* hair */}
      <mesh position={[0, 0.006, -0.004]} rotation={[-0.06, 0, 0]} scale={[1.03, 1.04, 1.04]} castShadow>
        <sphereGeometry args={[0.177, 64, 64, 0, Math.PI * 2, 0, Math.PI * 0.3]} />
        <meshStandardMaterial color={C.hair} roughness={0.72} metalness={0.05} />
      </mesh>
      <mesh position={[0.0, 0.118, 0.075]} rotation={[0.85, 0, 0]} scale={[1.0, 0.2, 0.34]} castShadow>
        <sphereGeometry args={[0.13, 48, 48]} />
        <meshStandardMaterial color={C.hair} roughness={0.72} />
      </mesh>

      {/* blush */}
      {[-1, 1].map((sd) => (
        <mesh key={`bl-${sd}`} position={[sd * 0.085, -0.03, 0.13]} rotation={[0, sd * 0.5, 0]} scale={[1, 0.6, 0.3]}>
          <sphereGeometry args={[0.035, 24, 24]} />
          <meshStandardMaterial color="#ff7d7d" transparent opacity={0.28} roughness={1} />
        </mesh>
      ))}

      {/* neck */}
      <mesh position={[0, -0.2, -0.005]} castShadow receiveShadow>
        <cylinderGeometry args={[0.052, 0.058, 0.14, 32]} />
        <meshPhysicalMaterial color={C.skinDeep} roughness={0.62} clearcoat={0.1} />
      </mesh>
    </group>
  );
};

const Arm: React.FC<{ side: -1 | 1; raise?: number; bend?: number }> = ({ side, raise = 0, bend = 0.15 }) => (
  <group position={[side * 0.235, 0.16, 0]} rotation={[0, 0, side * (0.12 + raise * 1.25)]}>
    <mesh position={[0, -0.12, 0]} castShadow>
      <capsuleGeometry args={[0.058, 0.16, 12, 24]} />
      <meshStandardMaterial color={C.hoodie} roughness={0.86} />
    </mesh>
    <group position={[0, -0.26, 0]} rotation={[bend, 0, 0]}>
      <mesh position={[0, -0.1, 0]} castShadow>
        <capsuleGeometry args={[0.05, 0.15, 12, 24]} />
        <meshStandardMaterial color={C.hoodieDeep} roughness={0.86} />
      </mesh>
      <mesh position={[0, -0.2, 0.005]} rotation={[0.1, 0, 0]} castShadow>
        <RoundedBox args={[0.085, 0.1, 0.05]} radius={0.024} smoothness={4}>
          <meshPhysicalMaterial color={C.skin} roughness={0.6} clearcoat={0.15} />
        </RoundedBox>
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[-0.028 + i * 0.019, -0.262 - (i === 3 ? 0.008 : 0), 0.004]} castShadow>
          <capsuleGeometry args={[0.0095, 0.03 - Math.abs(i - 1.2) * 0.004, 8, 12]} />
          <meshPhysicalMaterial color={C.skin} roughness={0.6} clearcoat={0.15} />
        </mesh>
      ))}
      <mesh position={[side * -0.045, -0.225, 0.012]} rotation={[0.2, 0, side * -0.7]} castShadow>
        <capsuleGeometry args={[0.011, 0.028, 8, 12]} />
        <meshPhysicalMaterial color={C.skin} roughness={0.6} clearcoat={0.15} />
      </mesh>
    </group>
  </group>
);

export const Character: React.FC<{ pose: Pose; scale?: number; position?: [number, number, number] }> = ({
  pose,
  scale = 1,
  position = [0, 0, 0],
}) => {
  const breath = pose.breath ?? 0;
  const lean = pose.bodyLean ?? 0;
  return (
    <group position={position} scale={scale}>
      <group position={[0, breath * 0.004, 0]} rotation={[lean * 0.12, 0, 0]}>
        {/* torso */}
        <mesh position={[0, -0.42, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.19, 0.3, 16, 32]} />
          <meshStandardMaterial color={C.hoodie} roughness={0.88} />
        </mesh>
        <RoundedBox args={[0.46, 0.24, 0.32]} radius={0.1} smoothness={5} position={[0, -0.215, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={C.hoodie} roughness={0.88} />
        </RoundedBox>
        {/* collar */}
        <mesh position={[0, -0.16, 0.02]} rotation={[Math.PI / 2.1, 0, 0]} castShadow>
          <torusGeometry args={[0.088, 0.026, 16, 40]} />
          <meshStandardMaterial color={C.hoodieDeep} roughness={0.85} />
        </mesh>
        {/* zip */}
        <mesh position={[0, -0.36, 0.185]}>
          <boxGeometry args={[0.014, 0.34, 0.012]} />
          <meshStandardMaterial color={C.cream} roughness={0.5} metalness={0.2} />
        </mesh>
        <Arm side={-1} raise={pose.armL ?? 0} />
        <Arm side={1} raise={pose.armR ?? 0} />
        <group position={[0, 0.035, 0]} scale={0.92}>
          <Head pose={pose} />
        </group>
      </group>
    </group>
  );
};
