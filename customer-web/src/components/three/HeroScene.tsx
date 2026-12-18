/**
 * Hero 3D scene – a stylised red car, a stack of 22K coins and a gold ring with a ruby.
 * Built from primitives (no model downloads). Lazy-loaded so it never blocks first paint.
 */
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, Lightformer, RoundedBox } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';

const GOLD = { color: '#FFC21A', metalness: 0.9, roughness: 0.28, emissive: '#6b4200', emissiveIntensity: 0.35 };

function Coin({ y, tilt = 0 }: { y: number; tilt?: number }) {
  return (
    <group position={[0, y, 0]} rotation={[tilt, 0, tilt / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.55, 0.55, 0.1, 48]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0, 0.051, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.46, 48]} />
        <meshStandardMaterial color="#E5AE19" metalness={1} roughness={0.35} />
      </mesh>
    </group>
  );
}

function CoinStack() {
  return (
    <group position={[1.3, -0.58, 0.1]} scale={0.85}>
      {Array.from({ length: 6 }).map((_, i) => <Coin key={i} y={i * 0.11} tilt={(i % 3) * 0.02} />)}
      <Float speed={2} rotationIntensity={1.2} floatIntensity={1.4}>
        <group position={[-0.35, 1.35, -0.2]} rotation={[1.1, 0.3, 0.2]} scale={0.8}><Coin y={0} /></group>
      </Float>
    </group>
  );
}

function Ring() {
  return (
    <Float speed={1.6} rotationIntensity={0.8} floatIntensity={1.2}>
      <group position={[0.15, 1.3, -0.8]} rotation={[0.5, 0.4, 0.2]}>
        <mesh castShadow>
          <torusGeometry args={[0.42, 0.09, 32, 96]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
        <mesh position={[0, 0.5, 0]} castShadow>
          <octahedronGeometry args={[0.16, 0]} />
          <meshPhysicalMaterial color="#D71920" roughness={0.05} metalness={0} transmission={0.2} clearcoat={1} />
        </mesh>
      </group>
    </Float>
  );
}

function Wheel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow><cylinderGeometry args={[0.27, 0.27, 0.2, 32]} /><meshStandardMaterial color="#1b1b1b" roughness={0.8} /></mesh>
      <mesh position={[0, 0.105, 0]}><cylinderGeometry args={[0.16, 0.16, 0.02, 24]} /><meshStandardMaterial color="#d9d9d9" metalness={1} roughness={0.25} /></mesh>
    </group>
  );
}

function Car() {
  const ref = useRef<Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = -0.55 + Math.sin(s.clock.elapsedTime * 0.35) * 0.12;
  });
  return (
    <group ref={ref} position={[-1.05, -0.55, 0.4]} scale={0.95}>
      <RoundedBox args={[2.5, 0.48, 1.12]} radius={0.18} smoothness={6} position={[0, 0.32, 0]} castShadow>
        <meshPhysicalMaterial color="#D71920" metalness={0.45} roughness={0.25} clearcoat={1} clearcoatRoughness={0.08} />
      </RoundedBox>
      <RoundedBox args={[1.35, 0.46, 1.0]} radius={0.16} smoothness={6} position={[-0.12, 0.74, 0]} castShadow>
        <meshPhysicalMaterial color="#1d2b36" metalness={0.2} roughness={0.05} clearcoat={1} />
      </RoundedBox>
      <mesh position={[1.255, 0.38, 0.34]}><boxGeometry args={[0.02, 0.1, 0.22]} /><meshStandardMaterial color="#FFE36A" emissive="#FFD000" emissiveIntensity={1.6} /></mesh>
      <mesh position={[1.255, 0.38, -0.34]}><boxGeometry args={[0.02, 0.1, 0.22]} /><meshStandardMaterial color="#FFE36A" emissive="#FFD000" emissiveIntensity={1.6} /></mesh>
      <mesh position={[0, 0.2, 0.565]}><boxGeometry args={[2.1, 0.04, 0.01]} /><meshStandardMaterial color="#FFD000" metalness={1} roughness={0.3} /></mesh>
      <mesh position={[0, 0.2, -0.565]}><boxGeometry args={[2.1, 0.04, 0.01]} /><meshStandardMaterial color="#FFD000" metalness={1} roughness={0.3} /></mesh>
      <Wheel position={[0.78, 0.1, 0.52]} /><Wheel position={[-0.78, 0.1, 0.52]} />
      <Wheel position={[0.78, 0.1, -0.52]} /><Wheel position={[-0.78, 0.1, -0.52]} />
    </group>
  );
}

export default function HeroScene({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const dpr = useMemo<[number, number]>(() => [1, Math.min(1.75, window.devicePixelRatio || 1)], []);
  return (
    <Canvas shadows dpr={dpr} camera={{ position: [0, 1.4, window.innerWidth < 640 ? 7.8 : 6.2], fov: 38 }} frameloop={reduceMotion ? 'demand' : 'always'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }} aria-hidden="true">
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-3, 1, 2]} intensity={12} color="#FFD000" />
      <Car />
      <CoinStack />
      <Ring />
      <ContactShadows position={[0, -0.62, 0]} opacity={0.45} scale={9} blur={2.4} far={2} color="#4A070B" />
      <Environment resolution={256}>
        <Lightformer intensity={4} position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer intensity={2.5} color="#FFE9A0" position={[0, 0.5, 6]} scale={[10, 3, 1]} />
        <Lightformer intensity={2} color="#FFD000" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer intensity={1.5} color="#ffffff" position={[5, 1, 0]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
      </Environment>
    </Canvas>
  );
}
