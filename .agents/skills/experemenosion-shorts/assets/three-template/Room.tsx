import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";
import { C } from "./palette";

export const Environment: React.FC = () => {
  const tex = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(undefined as unknown as THREE.WebGLRenderer);
    void pmrem;
    return null;
  }, []);
  void tex;
  return null;
};

export const Room: React.FC<{ lamp?: number; window?: number }> = ({ lamp = 1, window = 1 }) => (
  <group>
    {/* floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]} receiveShadow>
      <planeGeometry args={[14, 14]} />
      <meshStandardMaterial color="#2a2050" roughness={0.75} metalness={0.05} />
    </mesh>
    {/* back wall */}
    <mesh position={[0, 0.6, -1.15]} receiveShadow>
      <planeGeometry args={[9, 6]} />
      <meshStandardMaterial color="#2b2a63" roughness={0.92} />
    </mesh>
    {/* warm wall wash */}
    <mesh position={[1.35, 0.75, -1.14]}>
      <circleGeometry args={[1.5, 64]} />
      <meshBasicMaterial color="#ff9a63" transparent opacity={0.18 * window} />
    </mesh>

    {/* window */}
    <group position={[1.15, 0.55, -1.13]}>
      <mesh>
        <planeGeometry args={[1.5, 1.75]} />
        <meshBasicMaterial color="#ffd8a2" />
      </mesh>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[1.5, 1.75]} />
        <meshBasicMaterial color="#ff8f5a" transparent opacity={0.35} />
      </mesh>
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0, 0.03]} castShadow>
          <boxGeometry args={[0.06, 1.8, 0.07]} />
          <meshStandardMaterial color="#1a1a3a" roughness={0.6} />
        </mesh>
      ))}
      {[-0.87, 0.87].map((y) => (
        <mesh key={y} position={[0, y, 0.03]} castShadow>
          <boxGeometry args={[1.56, 0.06, 0.07]} />
          <meshStandardMaterial color="#1a1a3a" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[0.05, 1.75, 0.05]} />
        <meshStandardMaterial color="#1a1a3a" roughness={0.6} />
      </mesh>
    </group>

    {/* bed */}
    <group position={[-0.75, -0.62, -0.35]}>
      <RoundedBox args={[1.9, 0.28, 1.25]} radius={0.08} smoothness={5} castShadow receiveShadow>
        <meshStandardMaterial color="#3b3f8f" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[1.75, 0.18, 1.1]} radius={0.07} smoothness={5} position={[0, 0.2, 0]} castShadow>
        <meshStandardMaterial color={C.blanket} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[0.55, 0.16, 0.34]} radius={0.07} smoothness={5} position={[-0.55, 0.27, 0.34]} rotation={[0, 0.2, 0]} castShadow>
        <meshStandardMaterial color={C.linen} roughness={0.95} />
      </RoundedBox>
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[1.9, 0.14, 1.25]} />
        <meshStandardMaterial color="#241a3c" roughness={0.9} />
      </mesh>
    </group>

    {/* nightstand + lamp */}
    <group position={[0.95, -0.62, -0.25]}>
      <RoundedBox args={[0.5, 0.5, 0.45]} radius={0.05} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#6b4a33" roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.16, 24]} />
        <meshStandardMaterial color="#2a2440" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <sphereGeometry args={[0.12, 32, 32]} />
        <meshStandardMaterial color="#ffe6bb" emissive="#ffb86b" emissiveIntensity={2.4 * lamp} roughness={0.35} />
      </mesh>
      <pointLight position={[0, 0.46, 0]} intensity={3.2 * lamp} color="#ffb072" distance={4.5} castShadow />
    </group>

    {/* foreground curtain */}
    <mesh position={[-1.45, 0.35, 0.15]} rotation={[0, 0.35, 0]} castShadow>
      <planeGeometry args={[0.9, 2.6, 24, 24]} />
      <meshStandardMaterial color="#4a2f6b" roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  </group>
);
