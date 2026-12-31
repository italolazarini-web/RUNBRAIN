import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createBookCoverTexture,
  createClockDialTexture,
  createShakerLabelTexture,
  createStreamingScreenTexture,
} from './textures';

interface ItemAssets {
  bookCoverTex: THREE.CanvasTexture;
  sleepDialTex: THREE.CanvasTexture;
  timerDialTex: THREE.CanvasTexture;
  streamingTex: THREE.CanvasTexture;
  shakerLabelTex: THREE.CanvasTexture;
  bottleGeo: THREE.LatheGeometry;
  shakerGeo: THREE.LatheGeometry;
  bunGeo: THREE.LatheGeometry;
  candyTwistGeo: THREE.LatheGeometry;
  coinStarGeo: THREE.ExtrudeGeometry;
}

let cachedAssets: ItemAssets | null = null;

function getItemAssets(): ItemAssets {
  if (cachedAssets) return cachedAssets;

  // Contoured water bottle profile (pivoted vertically around 0)
  const bottlePts = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.18, -0.44),
    new THREE.Vector2(0.21, -0.38),
    new THREE.Vector2(0.21, -0.14),
    new THREE.Vector2(0.175, -0.02),
    new THREE.Vector2(0.185, 0.08),
    new THREE.Vector2(0.21, 0.2),
    new THREE.Vector2(0.18, 0.31),
    new THREE.Vector2(0.085, 0.39),
    new THREE.Vector2(0.085, 0.45),
    new THREE.Vector2(0.0, 0.45),
  ];
  const bottleGeo = new THREE.LatheGeometry(bottlePts, 48);

  // Tapered athletic protein shaker profile
  const shakerPts = [
    new THREE.Vector2(0.0, -0.42),
    new THREE.Vector2(0.19, -0.42),
    new THREE.Vector2(0.22, -0.34),
    new THREE.Vector2(0.27, 0.28),
    new THREE.Vector2(0.26, 0.32),
    new THREE.Vector2(0.0, 0.32),
  ];
  const shakerGeo = new THREE.LatheGeometry(shakerPts, 48);

  // Dome top burger bun
  const bunPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.0),
    new THREE.Vector2(0.33, 0.04),
    new THREE.Vector2(0.3, 0.12),
    new THREE.Vector2(0.22, 0.19),
    new THREE.Vector2(0.11, 0.225),
    new THREE.Vector2(0.0, 0.23),
  ];
  const bunGeo = new THREE.LatheGeometry(bunPts, 44);

  // Fluted candy wrapper twist end
  const twistPts = [
    new THREE.Vector2(0.045, 0.0),
    new THREE.Vector2(0.06, 0.05),
    new THREE.Vector2(0.16, 0.19),
    new THREE.Vector2(0.19, 0.25),
    new THREE.Vector2(0.02, 0.23),
  ];
  const candyTwistGeo = new THREE.LatheGeometry(twistPts, 18);

  // Raised 3D star/crest emblem for golden coin faces
  const starShape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.23 : 0.115;
    const sx = Math.cos(angle) * r;
    const sy = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();
  const coinStarGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 4,
    curveSegments: 16,
  });
  coinStarGeo.center();

  cachedAssets = {
    bookCoverTex: createBookCoverTexture(16),
    sleepDialTex: createClockDialTexture('sleep', 16),
    timerDialTex: createClockDialTexture('timer', 16),
    streamingTex: createStreamingScreenTexture(16),
    shakerLabelTex: createShakerLabelTexture(16),
    bottleGeo,
    shakerGeo,
    bunGeo,
    candyTwistGeo,
    coinStarGeo,
  };
  return cachedAssets;
}

export function BookItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.12} rotation={[0.16, 0.35, -0.08]}>
      {/* Back hardcover */}
      <mesh position={[0, 0, -0.115]} castShadow>
        <boxGeometry args={[0.6, 0.8, 0.045]} />
        <meshStandardMaterial color="#172554" roughness={0.55} metalness={0.12} />
      </mesh>
      {/* Front ornate hardcover */}
      <mesh position={[0, 0, 0.115]} castShadow>
        <boxGeometry args={[0.6, 0.8, 0.045]} />
        <meshStandardMaterial map={assets.bookCoverTex} roughness={0.38} metalness={0.28} />
      </mesh>
      {/* Spine */}
      <mesh position={[-0.295, 0, 0]} castShadow>
        <cylinderGeometry args={[0.135, 0.135, 0.8, 12, 1, false, Math.PI, Math.PI]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.48} metalness={0.18} />
      </mesh>
      {/* Raised gold spine bands */}
      {[-0.24, 0, 0.24].map((y, idx) => (
        <mesh key={idx} position={[-0.315, y, 0]}>
          <boxGeometry args={[0.04, 0.032, 0.26]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.22} metalness={0.88} />
        </mesh>
      ))}
      {/* Cream stacked pages block */}
      <mesh position={[0.02, 0, 0]} castShadow>
        <boxGeometry args={[0.54, 0.74, 0.19]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.85} metalness={0.0} />
      </mesh>
      {/* Gold leaf page-edge accent */}
      <mesh position={[0.292, 0, 0]}>
        <boxGeometry args={[0.012, 0.73, 0.18]} />
        <meshStandardMaterial color="#e5c158" roughness={0.3} metalness={0.78} />
      </mesh>
      {/* Silk bookmark ribbon */}
      <mesh position={[0.08, -0.45, 0.02]} rotation={[0.05, 0, 0.12]}>
        <boxGeometry args={[0.06, 0.28, 0.015]} />
        <meshStandardMaterial color="#dc2626" roughness={0.55} />
      </mesh>
      {/* Subtle knowledge halo ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.48, 0]}>
        <torusGeometry args={[0.46, 0.018, 8, 32]} />
        <meshBasicMaterial color="#60a5fa" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function SleepClockItem() {
  const assets = useMemo(() => getItemAssets(), []);
  const minHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (minHandRef.current) minHandRef.current.rotation.z = -t * 1.6;
    if (hourHandRef.current) hourHandRef.current.rotation.z = -t * 0.28;
  });

  return (
    <group scale={1.12}>
      {/* Main cylindrical enamel body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.38, 0.24, 48]} />
        <meshPhysicalMaterial color="#0d9488" roughness={0.28} metalness={0.35} clearcoat={0.7} />
      </mesh>
      {/* Outer brushed brass bezel */}
      <mesh position={[0, 0, 0.12]}>
        <torusGeometry args={[0.355, 0.042, 20, 48]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.2} metalness={0.92} />
      </mesh>
      {/* Clock dial face */}
      <mesh position={[0, 0, 0.122]}>
        <circleGeometry args={[0.33, 48]} />
        <meshStandardMaterial map={assets.sleepDialTex} roughness={0.4} metalness={0.05} />
      </mesh>
      {/* Hour hand */}
      <mesh ref={hourHandRef} position={[0, 0, 0.145]}>
        <boxGeometry args={[0.032, 0.17, 0.014]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} />
      </mesh>
      {/* Minute hand */}
      <mesh ref={minHandRef} position={[0, 0, 0.155]}>
        <boxGeometry args={[0.022, 0.24, 0.014]} />
        <meshStandardMaterial color="#0284c7" roughness={0.3} />
      </mesh>
      {/* Center cap pin */}
      <mesh position={[0, 0, 0.165]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.02, 12]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.2} metalness={0.9} />
      </mesh>
      {/* Twin brass alarm bells */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.29, 0.34, 0]} rotation={[0, 0, -side * 0.55]}>
          <mesh position={[0, 0.04, 0]} castShadow>
            <sphereGeometry args={[0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.18} metalness={0.92} />
          </mesh>
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.18, 8]} />
            <meshStandardMaterial color="#d97706" roughness={0.28} metalness={0.85} />
          </mesh>
        </group>
      ))}
      {/* Top snooze hammer & button */}
      <mesh position={[0, 0.43, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.16, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.22} metalness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#fef08a" roughness={0.25} metalness={0.8} />
      </mesh>
      {/* Two angled brass feet */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.24, -0.37, 0]} rotation={[0, 0, side * 0.45]}>
          <cylinderGeometry args={[0.028, 0.04, 0.16, 10]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.2} metalness={0.92} />
        </mesh>
      ))}
      {/* Subtle aura */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <torusGeometry args={[0.45, 0.018, 8, 32]} />
        <meshBasicMaterial color="#2dd4bf" transparent opacity={0.5} />
      </mesh>
    </group>
  );
}

export function WaterItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.15}>
      {/* Inner glowing cyan water liquid */}
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.175, 0.185, 0.56, 20]} />
        <meshPhysicalMaterial
          color="#0ea5e9"
          emissive="#0284c7"
          emissiveIntensity={0.22}
          roughness={0.08}
          metalness={0.0}
          transparent
          opacity={0.78}
        />
      </mesh>
      {/* Water meniscus ring */}
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.175, 20]} />
        <meshBasicMaterial color="#bae6fd" transparent opacity={0.85} />
      </mesh>
      {/* Contoured transparent bottle shell */}
      <mesh geometry={assets.bottleGeo} castShadow renderOrder={2}>
        <meshPhysicalMaterial
          color="#e0f2fe"
          roughness={0.06}
          metalness={0.02}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
          transparent
          opacity={0.42}
          depthWrite={false}
          ior={1.48}
        />
      </mesh>
      {/* Wrap label band */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.194, 0.194, 0.22, 24, 1, true]} />
        <meshStandardMaterial color="#0284c7" roughness={0.4} metalness={0.08} side={THREE.DoubleSide} />
      </mesh>
      {/* Neck collar ring */}
      <mesh position={[0, 0.4, 0]}>
        <torusGeometry args={[0.095, 0.018, 8, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
      </mesh>
      {/* Sport screw cap */}
      <mesh position={[0, 0.49, 0]} castShadow>
        <cylinderGeometry args={[0.092, 0.098, 0.11, 20]} />
        <meshStandardMaterial color="#0369a1" roughness={0.32} metalness={0.12} />
      </mesh>
      {/* Floating water droplets */}
      {[
        [0.34, 0.18, 0.08],
        [-0.31, -0.06, -0.1],
        [0.24, -0.26, -0.14],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshPhysicalMaterial color="#7dd3fc" roughness={0.05} clearcoat={1} emissive="#38bdf8" emissiveIntensity={0.35} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <torusGeometry args={[0.42, 0.018, 8, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function ProteinItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.12}>
      {/* Tapered frosted shaker cup */}
      <mesh geometry={assets.shakerGeo} castShadow>
        <meshPhysicalMaterial
          color="#cbd5e1"
          roughness={0.32}
          metalness={0.18}
          clearcoat={0.55}
        />
      </mesh>
      {/* Wraparound athletic PRO+ label */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.246, 0.222, 0.29, 24, 1, true]} />
        <meshStandardMaterial map={assets.shakerLabelTex} roughness={0.42} metalness={0.12} side={THREE.DoubleSide} />
      </mesh>
      {/* Grip base band */}
      <mesh position={[0, -0.36, 0]}>
        <cylinderGeometry args={[0.215, 0.195, 0.1, 24]} />
        <meshStandardMaterial color="#f97316" roughness={0.62} metalness={0.05} />
      </mesh>
      {/* Screw collar lid */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.295, 0.285, 0.14, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.28} />
      </mesh>
      {/* Domed upper lid */}
      <mesh position={[0, 0.44, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.275, 0.07, 24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.32} metalness={0.32} />
      </mesh>
      {/* Flip-top drinking spout cap */}
      <mesh position={[0.08, 0.51, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.078, 0.12, 16]} />
        <meshStandardMaterial color="#f97316" roughness={0.28} metalness={0.15} />
      </mesh>
      {/* Carrying loop handle */}
      <mesh position={[-0.14, 0.52, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.08, 0.02, 8, 18, Math.PI]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <torusGeometry args={[0.44, 0.018, 8, 32]} />
        <meshBasicMaterial color="#fb923c" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function JunkFoodItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.12}>
      {/* Hero Cheeseburger */}
      <group position={[-0.1, -0.1, 0.06]}>
        {/* Bottom bun */}
        <mesh position={[0, -0.14, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.28, 0.1, 22]} />
          <meshStandardMaterial color="#d97706" roughness={0.78} />
        </mesh>
        {/* Seared beef patty */}
        <mesh position={[0, -0.04, 0]} castShadow>
          <cylinderGeometry args={[0.33, 0.33, 0.095, 22]} />
          <meshStandardMaterial color="#5c2d16" roughness={0.86} />
        </mesh>
        {/* Melted square cheddar cheese */}
        <mesh position={[0, 0.018, 0]} rotation={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.48, 0.028, 0.48]} />
          <meshStandardMaterial color="#facc15" roughness={0.35} />
        </mesh>
        {/* Crisp lettuce ruffle */}
        <mesh position={[0, 0.052, 0]} castShadow>
          <torusGeometry args={[0.25, 0.065, 6, 14]} />
          <meshStandardMaterial color="#4ade80" roughness={0.68} />
        </mesh>
        {/* Tomato ring */}
        <mesh position={[0.02, 0.085, 0.01]}>
          <cylinderGeometry args={[0.28, 0.28, 0.036, 18]} />
          <meshStandardMaterial color="#ef4444" roughness={0.38} />
        </mesh>
        {/* Top dome bun */}
        <mesh geometry={assets.bunGeo} position={[0, 0.095, 0]} castShadow>
          <meshStandardMaterial color="#e6922e" roughness={0.62} />
        </mesh>
        {/* Sesame seeds */}
        {[
          [0, 0.325, 0],
          [0.14, 0.295, 0.08],
          [-0.14, 0.295, 0.08],
          [0.1, 0.29, -0.13],
          [-0.12, 0.29, -0.12],
          [0.2, 0.25, -0.02],
          [-0.2, 0.25, -0.02],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} scale={[1.2, 0.55, 0.8]}>
            <sphereGeometry args={[0.025, 6, 6]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* Side French Fries carton */}
      <group position={[0.38, -0.04, -0.14]} rotation={[0.08, -0.35, -0.22]}>
        <mesh castShadow>
          <boxGeometry args={[0.3, 0.34, 0.16]} />
          <meshStandardMaterial color="#dc2626" roughness={0.42} />
        </mesh>
        {[-0.1, -0.05, 0, 0.05, 0.1].map((fx, i) => (
          <mesh key={i} position={[fx, 0.2 + (i % 2) * 0.045, (i - 2) * 0.012]} rotation={[0, 0, (i - 2) * 0.11]} castShadow>
            <boxGeometry args={[0.044, 0.34, 0.044]} />
            <meshStandardMaterial color="#facc15" roughness={0.65} />
          </mesh>
        ))}
      </group>

      {/* Mini pepperoni pizza slice accent */}
      <group position={[-0.42, 0.2, -0.18]} rotation={[0.45, 0.35, 0.55]}>
        <mesh castShadow>
          <coneGeometry args={[0.24, 0.42, 3]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.65} />
        </mesh>
        <mesh position={[0, -0.2, 0]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.38, 0.06, 0.09]} />
          <meshStandardMaterial color="#b45309" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.02, 0.08]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color="#b91c1c" roughness={0.5} />
        </mesh>
      </group>

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
        <torusGeometry args={[0.52, 0.02, 8, 32]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function CandyItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.18}>
      {/* Main wrapped bonbon */}
      <group rotation={[0.12, 0.2, -0.24]}>
        {/* Glossy candy center body */}
        <mesh scale={[1.25, 0.92, 0.92]} castShadow>
          <sphereGeometry args={[0.26, 22, 18]} />
          <meshPhysicalMaterial
            color="#ec4899"
            roughness={0.14}
            metalness={0.05}
            clearcoat={1.0}
            clearcoatRoughness={0.08}
          />
        </mesh>
        {/* Decorative wrapper stripes */}
        {[-0.14, 0, 0.14].map((sx, idx) => (
          <mesh key={idx} position={[sx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[idx === 1 ? 0.24 : 0.21, 0.026, 8, 22]} />
            <meshStandardMaterial color={idx === 1 ? '#fef08a' : '#f472b6'} roughness={0.22} />
          </mesh>
        ))}
        {/* Fluted twisted left wrapper tail */}
        <mesh geometry={assets.candyTwistGeo} position={[-0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <meshPhysicalMaterial color="#f472b6" roughness={0.25} clearcoat={0.9} transparent opacity={0.9} />
        </mesh>
        {/* Fluted twisted right wrapper tail */}
        <mesh geometry={assets.candyTwistGeo} position={[0.28, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <meshPhysicalMaterial color="#f472b6" roughness={0.25} clearcoat={0.9} transparent opacity={0.9} />
        </mesh>
      </group>

      {/* Companion swirl lollipop */}
      <group position={[0.26, 0.22, -0.18]} rotation={[0, 0, -0.35]}>
        <mesh position={[0, -0.26, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.48, 8]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.17, 0.06, 20]} />
          <meshPhysicalMaterial color="#a855f7" roughness={0.14} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <torusGeometry args={[0.095, 0.02, 8, 20]} />
          <meshStandardMaterial color="#facc15" roughness={0.2} />
        </mesh>
      </group>

      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.45, 0]}>
        <torusGeometry args={[0.48, 0.02, 8, 32]} />
        <meshBasicMaterial color="#ec4899" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function NetflixItem() {
  const assets = useMemo(() => getItemAssets(), []);
  return (
    <group scale={1.12}>
      {/* Sleek TV outer bezel housing */}
      <mesh position={[0, 0.06, 0]} castShadow>
        <boxGeometry args={[1.08, 0.66, 0.09]} />
        <meshStandardMaterial color="#18181b" roughness={0.32} metalness={0.62} />
      </mesh>
      {/* Rear electronics bulge */}
      <mesh position={[0, 0.02, -0.06]}>
        <boxGeometry args={[0.72, 0.42, 0.07]} />
        <meshStandardMaterial color="#09090b" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* Recessed glowing streaming UI screen (front) */}
      <mesh position={[0, 0.06, 0.048]}>
        <planeGeometry args={[0.98, 0.56]} />
        <meshStandardMaterial
          map={assets.streamingTex}
          emissiveMap={assets.streamingTex}
          emissive="#ffffff"
          emissiveIntensity={0.62}
          roughness={0.12}
          metalness={0.08}
        />
      </mesh>
      {/* Also show screen on rear so spinning looks awesome */}
      <mesh position={[0, 0.06, -0.098]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.98, 0.56]} />
        <meshStandardMaterial
          map={assets.streamingTex}
          emissiveMap={assets.streamingTex}
          emissive="#ffffff"
          emissiveIntensity={0.52}
          roughness={0.12}
        />
      </mesh>
      {/* Red power LED accent */}
      <mesh position={[0, -0.245, 0.05]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshBasicMaterial color="#ef4444" />
      </mesh>
      {/* Twin angled metallic stand feet */}
      {[-0.3, 0.3].map((x, idx) => (
        <mesh key={idx} position={[x, -0.32, 0]} rotation={[0, 0, idx === 0 ? 0.28 : -0.28]} castShadow>
          <boxGeometry args={[0.045, 0.16, 0.24]} />
          <meshStandardMaterial color="#3f3f46" roughness={0.28} metalness={0.8} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.46, 0]}>
        <torusGeometry args={[0.56, 0.02, 8, 32]} />
        <meshBasicMaterial color="#e50914" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

export function TimerItem() {
  const assets = useMemo(() => getItemAssets(), []);
  const sweepRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (sweepRef.current) {
      sweepRef.current.rotation.z = -state.clock.elapsedTime * 5.2;
    }
  });

  return (
    <group scale={1.14}>
      {/* Chunky crimson stopwatch body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.37, 0.37, 0.2, 28]} />
        <meshPhysicalMaterial color="#dc2626" roughness={0.26} metalness={0.38} clearcoat={0.75} />
      </mesh>
      {/* Chrome bezel ring */}
      <mesh position={[0, 0, 0.1]}>
        <torusGeometry args={[0.34, 0.04, 12, 32]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.14} metalness={0.95} />
      </mesh>
      {/* Recessed stopwatch dial texture */}
      <mesh position={[0, 0, 0.104]}>
        <circleGeometry args={[0.315, 28]} />
        <meshStandardMaterial map={assets.timerDialTex} roughness={0.35} />
      </mesh>
      {/* Fast-sweeping countdown needle */}
      <mesh ref={sweepRef} position={[0, 0, 0.125]}>
        <boxGeometry args={[0.024, 0.26, 0.015]} />
        <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.138]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.024, 12]} />
        <meshStandardMaterial color="#1f2937" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Top knurled crown stem + button */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.052, 0.045, 0.12, 12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.92} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.09, 0.085, 0.06, 16]} />
        <meshStandardMaterial color="#991b1b" roughness={0.3} metalness={0.4} />
      </mesh>
      {/* Side angled start/reset pushers */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.29, 0.3, 0]} rotation={[0, 0, -side * 0.72]}>
          <cylinderGeometry args={[0.048, 0.048, 0.12, 12]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.18} metalness={0.92} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.48, 0]}>
        <torusGeometry args={[0.45, 0.018, 8, 32]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

/**
 * Special golden coin — thick chamfered 3D metallic disc with embossed star-crest emblem on both faces
 * and orbiting luminous sparkle particles!
 */
export function GoldCoinItem() {
  const assets = useMemo(() => getItemAssets(), []);
  const sparklesRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (sparklesRef.current) {
      sparklesRef.current.rotation.y = state.clock.elapsedTime * 2.4;
      sparklesRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.5) * 0.2;
    }
  });

  return (
    <group scale={1.08}>
      {/* Thick gold disc core */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.39, 0.39, 0.11, 56]} />
        <meshPhysicalMaterial
          color="#fbbf24"
          emissive="#b45309"
          emissiveIntensity={0.22}
          roughness={0.14}
          metalness={0.96}
          clearcoat={0.72}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {/* Chamfered outer milled rim rings on both sides */}
      {[-0.052, 0.052].map((z, idx) => (
        <mesh key={idx} position={[0, 0, z]}>
          <torusGeometry args={[0.365, 0.04, 20, 56]} />
          <meshPhysicalMaterial color="#fde047" roughness={0.1} metalness={0.98} />
        </mesh>
      ))}
      {/* Raised embossed central crest emblem on BOTH front and back */}
      {[-0.06, 0.06].map((z, idx) => (
        <mesh key={idx} geometry={assets.coinStarGeo} position={[0, 0, z]}>
          <meshPhysicalMaterial
            color="#fef08a"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            roughness={0.1}
            metalness={0.98}
          />
        </mesh>
      ))}
      {/* Orbiting golden luminous sparkles */}
      <group ref={sparklesRef}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.56, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.56]}>
              <octahedronGeometry args={[0.052, 0]} />
              <meshBasicMaterial color="#fef9c3" />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export function ItemModel({ type, itemType }: { type: string; itemType?: string }) {
  if (type === 'coin') return <GoldCoinItem />;
  if (type === 'positive_item') {
    switch (itemType) {
      case 'Book':
        return <BookItem />;
      case 'Sleep Clock':
        return <SleepClockItem />;
      case 'Water':
        return <WaterItem />;
      case 'Protein':
        return <ProteinItem />;
      default:
        return <BookItem />;
    }
  }
  if (type === 'negative_item') {
    switch (itemType) {
      case 'Junk Food':
        return <JunkFoodItem />;
      case 'Candy':
        return <CandyItem />;
      case 'Netflix':
        return <NetflixItem />;
      case 'Timer':
        return <TimerItem />;
      default:
        return <CandyItem />;
    }
  }
  return null;
}
