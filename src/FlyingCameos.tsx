import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from './store';
import { getTrackBendOffset } from './trackCurve';
import { emitParticleBurst } from './particles';
import { PlayerPhysicsState } from './types';

type CameoId = 'superman' | 'batman' | 'ironman' | 'powerpuff' | 'harrypotter';

const CAMEO_ORDER: CameoId[] = ['superman', 'harrypotter', 'powerpuff', 'ironman', 'batman'];

function SupermanModel() {
  const capeRef = useRef<THREE.Mesh>(null);
  const waveArmRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (capeRef.current) {
      capeRef.current.rotation.x = -0.16 + Math.sin(t * 11) * 0.14;
    }
    if (waveArmRef.current) {
      waveArmRef.current.rotation.z = Math.sin(t * 8) * 0.45;
    }
  });
  return (
    <group rotation={[0, Math.PI / 2, 0]} scale={1.18}>
      {/* Torso */}
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <capsuleGeometry args={[0.24, 0.56, 10, 16]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
      </mesh>
      {/* Chest diamond S-crest */}
      <mesh position={[0.14, -0.22, 0]} rotation={[Math.PI / 2, Math.PI / 4, 0]}>
        <boxGeometry args={[0.2, 0.2, 0.05]} />
        <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.28} />
      </mesh>
      <mesh position={[0.14, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <boxGeometry args={[0.12, 0.06, 0.05]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      {/* Red trunks & gold belt */}
      <mesh position={[-0.24, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.245, 0.23, 0.2, 16]} />
        <meshStandardMaterial color="#dc2626" roughness={0.4} />
      </mesh>
      <mesh position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.255, 0.255, 0.06, 16]} />
        <meshStandardMaterial color="#facc15" metalness={0.6} roughness={0.25} />
      </mesh>
      {/* Head + dark hair */}
      <mesh position={[0.56, 0.04, 0]}>
        <sphereGeometry args={[0.19, 18, 16]} />
        <meshStandardMaterial color="#f1c29b" roughness={0.55} />
      </mesh>
      <mesh position={[0.58, 0.14, 0]} scale={[1.05, 0.65, 1.02]}>
        <sphereGeometry args={[0.19, 14, 12]} />
        <meshStandardMaterial color="#18181b" roughness={0.6} />
      </mesh>
      {/* Outstretched fist forward arm */}
      <mesh position={[0.68, 0.06, 0.22]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.075, 0.56, 8, 12]} />
        <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
      </mesh>
      <mesh position={[1.0, 0.06, 0.22]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshStandardMaterial color="#f1c29b" />
      </mesh>
      {/* Waving arm toward the brain! */}
      <group ref={waveArmRef} position={[0.24, -0.05, -0.25]}>
        <mesh position={[0, -0.18, -0.14]} rotation={[0.5, 0, 0.3]}>
          <capsuleGeometry args={[0.07, 0.38, 8, 12]} />
          <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.35, -0.28]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color="#f1c29b" />
        </mesh>
      </group>
      {/* Legs + red boots */}
      {[-0.12, 0.12].map((z, i) => (
        <group key={i} position={[-0.66, i === 0 ? 0.03 : -0.03, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.09, 0.46, 8, 12]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
          </mesh>
          <mesh position={[-0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.095, 0.09, 0.26, 12]} />
            <meshStandardMaterial color="#dc2626" roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Fluttering Red Cape */}
      <mesh ref={capeRef} position={[-0.36, 0.26, 0]} rotation={[-0.18, 0, 0.14]}>
        <boxGeometry args={[1.38, 0.04, 0.72]} />
        <meshStandardMaterial color="#dc2626" emissive="#991b1b" emissiveIntensity={0.2} roughness={0.5} />
      </mesh>
    </group>
  );
}

function BatmanModel() {
  const capeRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (capeRef.current) {
      capeRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 7.5) * 0.1;
    }
  });
  return (
    <group rotation={[0, Math.PI / 2, 0]} scale={1.18}>
      {/* Armored dark torso */}
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <capsuleGeometry args={[0.25, 0.56, 10, 16]} />
        <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.45} />
      </mesh>
      {/* Yellow utility belt */}
      <mesh position={[-0.14, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.265, 0.265, 0.08, 16]} />
        <meshStandardMaterial color="#facc15" metalness={0.65} roughness={0.28} />
      </mesh>
      {/* Bat emblem chest oval */}
      <mesh position={[0.14, -0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.04, 16]} />
        <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.22} />
      </mesh>
      {/* Cowl + iconic pointed bat ears */}
      <mesh position={[0.56, 0.04, 0]}>
        <sphereGeometry args={[0.2, 18, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.35} />
      </mesh>
      {[-0.1, 0.1].map((z, i) => (
        <mesh key={i} position={[0.56, 0.26, z]} rotation={[0, 0, -0.18]}>
          <coneGeometry args={[0.055, 0.24, 6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.35} />
        </mesh>
      ))}
      {/* Glowing white slit eyes */}
      {[-0.075, 0.075].map((z, i) => (
        <mesh key={i} position={[0.74, 0.08, z]}>
          <boxGeometry args={[0.03, 0.035, 0.07]} />
          <meshBasicMaterial color="#f8fafc" />
        </mesh>
      ))}
      {/* Wide Scalloped Gliding Bat-Cape */}
      <group ref={capeRef} position={[-0.2, 0.26, 0]}>
        <mesh rotation={[0, 0, 0.08]}>
          <boxGeometry args={[1.3, 0.045, 2.2]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.22} />
        </mesh>
        {[-0.85, 0, 0.85].map((z, i) => (
          <mesh key={i} position={[-0.78, 0, z]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.32, 0.42, 4]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        ))}
      </group>
      {/* Legs */}
      {[-0.12, 0.12].map((z, i) => (
        <mesh key={i} position={[-0.68, 0, z]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.09, 0.5, 8, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function IronManModel() {
  const armRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (armRef.current) {
      armRef.current.rotation.z = 0.25 + Math.sin(state.clock.elapsedTime * 7) * 0.28;
    }
  });
  return (
    <group rotation={[0, Math.PI / 2, 0]} scale={1.18}>
      {/* Crimson & Gold armored torso */}
      <mesh rotation={[0, 0, -Math.PI / 2]}>
        <capsuleGeometry args={[0.24, 0.54, 12, 18]} />
        <meshPhysicalMaterial color="#dc2626" metalness={0.86} roughness={0.22} clearcoat={0.8} />
      </mesh>
      {/* Gold shoulder & abdomen armor plates */}
      <mesh position={[0.26, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.255, 0.255, 0.16, 18]} />
        <meshPhysicalMaterial color="#f59e0b" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Glowing cyan Arc Reactor */}
      <mesh position={[0.2, -0.23, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 16]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0.56, 0.04, 0]}>
        <sphereGeometry args={[0.2, 20, 18]} />
        <meshPhysicalMaterial color="#dc2626" metalness={0.86} roughness={0.2} clearcoat={0.85} />
      </mesh>
      <mesh position={[0.64, 0.04, 0]} scale={[0.7, 0.85, 0.78]}>
        <sphereGeometry args={[0.17, 16, 14]} />
        <meshPhysicalMaterial color="#f59e0b" metalness={0.92} roughness={0.16} />
      </mesh>
      {/* Glowing eyes */}
      {[-0.075, 0.075].map((z, i) => (
        <mesh key={i} position={[0.755, 0.07, z]}>
          <boxGeometry args={[0.025, 0.032, 0.07]} />
          <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
        </mesh>
      ))}
      {/* Arms angled back with palm repulsors */}
      {[-0.32, 0.32].map((z, i) => (
        <group key={i} ref={i === 0 ? armRef : undefined} position={[0.08, -0.02, z]} rotation={[0, 0, 0.25]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.08, 0.48, 8, 12]} />
            <meshPhysicalMaterial color="#f59e0b" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[-0.34, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.08, 0.65, 10]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.75} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Armored legs + glowing boot jet contrails */}
      {[-0.13, 0.13].map((z, i) => (
        <group key={i} position={[-0.68, 0, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.092, 0.5, 8, 12]} />
            <meshPhysicalMaterial color="#dc2626" metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh position={[-0.78, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[0.11, 1.15, 12]} />
            <meshBasicMaterial color="#7dd3fc" transparent opacity={0.78} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PowerpuffGirl({
  dressColor,
  hairColor,
  trailColor,
  bowColor,
  pigtails,
  offset,
}: {
  dressColor: string;
  hairColor: string;
  trailColor: string;
  bowColor?: string;
  pigtails?: boolean;
  offset: [number, number, number];
}) {
  const gRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (gRef.current) {
      gRef.current.position.y = offset[1] + Math.sin(state.clock.elapsedTime * 5.2 + offset[2] * 2.2) * 0.28;
    }
  });
  return (
    <group ref={gRef} position={offset} rotation={[0, Math.PI / 2, 0]} scale={0.92}>
      {/* Big signature round head */}
      <mesh position={[0.38, 0.08, 0]}>
        <sphereGeometry args={[0.32, 22, 20]} />
        <meshStandardMaterial color="#f6d5c0" roughness={0.48} />
      </mesh>
      {/* Big expressive eyes */}
      {[-0.12, 0.12].map((z, i) => (
        <group key={i} position={[0.64, 0.09, z]}>
          <mesh>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.18} />
          </mesh>
          <mesh position={[0.065, 0, 0]}>
            <sphereGeometry args={[0.072, 12, 12]} />
            <meshStandardMaterial color={dressColor} roughness={0.15} />
          </mesh>
        </group>
      ))}
      {/* Hair cap */}
      <mesh position={[0.34, 0.22, 0]} scale={[1.05, 0.78, 1.05]}>
        <sphereGeometry args={[0.32, 18, 14]} />
        <meshStandardMaterial color={hairColor} roughness={0.5} />
      </mesh>
      {/* Blossom's red bow */}
      {bowColor && (
        <group position={[0.34, 0.44, 0]}>
          <mesh position={[0, 0, 0.14]} rotation={[0.2, 0, 0]}>
            <sphereGeometry args={[0.12, 12, 10]} />
            <meshStandardMaterial color={bowColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, -0.14]} rotation={[-0.2, 0, 0]}>
            <sphereGeometry args={[0.12, 12, 10]} />
            <meshStandardMaterial color={bowColor} roughness={0.4} />
          </mesh>
        </group>
      )}
      {/* Bubbles' pigtails */}
      {pigtails &&
        [-0.36, 0.36].map((z, i) => (
          <mesh key={i} position={[0.18, 0.22, z]} scale={[1.2, 0.75, 0.75]}>
            <sphereGeometry args={[0.16, 14, 12]} />
            <meshStandardMaterial color={hairColor} roughness={0.45} />
          </mesh>
        ))}
      {/* Small flying dress body */}
      <mesh position={[-0.08, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.24, 0.56, 16]} />
        <meshStandardMaterial color={dressColor} roughness={0.4} />
      </mesh>
      {/* Outstretched fist */}
      <mesh position={[0.58, -0.08, 0.24]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.06, 0.32, 8, 10]} />
        <meshStandardMaterial color="#f6d5c0" roughness={0.48} />
      </mesh>
      {/* Sleek pastel glowing flight streak */}
      <mesh position={[-1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.18, 2.4, 12]} />
        <meshBasicMaterial color={trailColor} transparent opacity={0.62} toneMapped={false} />
      </mesh>
    </group>
  );
}

function PowerpuffTrio() {
  return (
    <group>
      <PowerpuffGirl
        dressColor="#ec4899"
        hairColor="#f97316"
        trailColor="#f472b6"
        bowColor="#ef4444"
        offset={[0, 0.22, 0]}
      />
      <PowerpuffGirl
        dressColor="#38bdf8"
        hairColor="#facc15"
        trailColor="#7dd3fc"
        pigtails
        offset={[-0.85, -0.28, 0.58]}
      />
      <PowerpuffGirl
        dressColor="#22c55e"
        hairColor="#09090b"
        trailColor="#86efac"
        offset={[-0.85, -0.2, -0.58]}
      />
    </group>
  );
}

function HarryPotterModel() {
  const snitchRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const scarfRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (snitchRef.current) {
      snitchRef.current.position.y = 0.2 + Math.sin(t * 9.5) * 0.38;
      snitchRef.current.position.z = Math.cos(t * 6.5) * 0.3;
    }
    const flap = Math.sin(t * 36) * 0.72;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
    if (scarfRef.current) scarfRef.current.rotation.x = Math.sin(t * 11) * 0.16;
  });

  return (
    <group rotation={[0, Math.PI / 2, 0]} scale={1.15}>
      {/* Nimbus Wooden Broomstick */}
      <mesh position={[0.1, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.055, 2.3, 12]} />
        <meshStandardMaterial color="#78350f" roughness={0.62} />
      </mesh>
      {/* Bristles tail */}
      <mesh position={[-1.18, -0.18, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.2, 0.62, 14]} />
        <meshStandardMaterial color="#b45309" roughness={0.85} />
      </mesh>
      {/* Dark Wizard Robe torso leaning forward */}
      <mesh position={[-0.08, 0.16, 0]} rotation={[0, 0, -0.82]}>
        <capsuleGeometry args={[0.2, 0.48, 10, 14]} />
        <meshStandardMaterial color="#1f2937" roughness={0.68} />
      </mesh>
      {/* Burgundy & Gold fluttering Hogwarts scarf */}
      <mesh ref={scarfRef} position={[-0.36, 0.34, 0]} rotation={[0, 0, 0.22]}>
        <boxGeometry args={[0.88, 0.06, 0.14]} />
        <meshStandardMaterial color="#b91c1c" emissive="#7f1d1d" emissiveIntensity={0.22} />
      </mesh>
      {/* Head + messy dark hair + round glasses */}
      <mesh position={[0.26, 0.44, 0]}>
        <sphereGeometry args={[0.18, 18, 16]} />
        <meshStandardMaterial color="#f1c29b" roughness={0.5} />
      </mesh>
      <mesh position={[0.24, 0.54, 0]} scale={[1.08, 0.72, 1.06]}>
        <sphereGeometry args={[0.18, 14, 12]} />
        <meshStandardMaterial color="#18181b" roughness={0.7} />
      </mesh>
      {[-0.065, 0.065].map((z, i) => (
        <mesh key={i} position={[0.43, 0.45, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.048, 0.01, 8, 16]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      {/* Reaching right arm toward Golden Snitch */}
      <mesh position={[0.58, 0.28, 0.14]} rotation={[0, 0, Math.PI / 2 - 0.18]}>
        <capsuleGeometry args={[0.065, 0.46, 8, 10]} />
        <meshStandardMaterial color="#1f2937" roughness={0.65} />
      </mesh>

      {/* === GOLDEN SNITCH (POMO DE OURO) darting right ahead near the brain! === */}
      <group ref={snitchRef} position={[1.55, 0.24, 0]}>
        <mesh>
          <sphereGeometry args={[0.125, 18, 16]} />
          <meshPhysicalMaterial
            color="#fde047"
            emissive="#f59e0b"
            emissiveIntensity={0.65}
            metalness={0.98}
            roughness={0.12}
          />
        </mesh>
        <mesh ref={leftWingRef} position={[0, 0.04, 0.24]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[0.1, 0.022, 0.38]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.88} toneMapped={false} />
        </mesh>
        <mesh ref={rightWingRef} position={[0, 0.04, -0.24]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[0.1, 0.022, 0.38]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.88} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

interface FlyingCameosProps {
  playerStateRef: React.MutableRefObject<PlayerPhysicsState>;
}

/**
 * Iconic stylized cameos swoop close alongside the brain, greet/escort it playfully, and dash off!
 */
export function FlyingCameos({ playerStateRef }: FlyingCameosProps) {
  const actorRef = useRef<THREE.Group>(null);
  const timerRef = useRef(2.4); // First cameo arrives quickly so player sees them right away!
  const activeRef = useRef<{
    active: boolean;
    dir: 1 | -1;
    t: number; // Normalized interaction progress 0..1
    duration: number;
    baseZ: number;
    side: 1 | -1;
    greeted: boolean;
    id: CameoId;
  }>({
    active: false,
    dir: 1,
    t: 0,
    duration: 5.4,
    baseZ: -6.5,
    side: -1,
    greeted: false,
    id: 'superman',
  });
  const indexRef = useRef(0);
  const [activeId, setActiveId] = useState<CameoId | null>(null);

  useFrame((state, rawDelta) => {
    const game = useGameStore.getState();
    if (game.isPaused) return;
    const delta = Math.min(rawDelta, 0.05) * game.timeScale;

    const a = activeRef.current;
    if (!a.active) {
      timerRef.current -= delta;
      if (timerRef.current <= 0) {
        const nextId = CAMEO_ORDER[indexRef.current % CAMEO_ORDER.length];
        indexRef.current += 1;
        a.active = true;
        a.id = nextId;
        a.t = 0;
        a.duration = nextId === 'powerpuff' ? 5.8 : 5.2;
        a.dir = indexRef.current % 2 === 1 ? 1 : -1;
        a.side = indexRef.current % 2 === 1 ? -1 : 1;
        a.baseZ = -5.2 - Math.random() * 3.8; // MUCH closer & crystal clear!
        a.greeted = false;
        setActiveId(nextId);
      }
      return;
    }

    a.t += delta / a.duration;
    if (a.t >= 1) {
      a.active = false;
      setActiveId(null);
      timerRef.current = 4.2 + Math.random() * 3.2; // Frequent lively cameos every ~4-7s!
      return;
    }

    // Interactive choreography: swoop IN toward the brain -> hover/escort right beside it -> wave/spark -> blast OUT!
    const px = playerStateRef.current.x;
    const py = playerStateRef.current.y;
    const u = a.t;
    const clock = state.clock.elapsedTime;

    let localX = 0;
    let localY = 2.4;
    let localZ = a.baseZ;
    let yaw = 0;
    let pitch = 0;
    let roll = 0;

    if (u < 0.28) {
      // Phase 1: Swoop in toward the brain
      const k = u / 0.28;
      const ease = 1 - Math.pow(1 - k, 3);
      localX = THREE.MathUtils.lerp(a.side * 9.5, px + a.side * 2.15, ease);
      localY = THREE.MathUtils.lerp(4.4, py + 2.15, ease);
      localZ = THREE.MathUtils.lerp(a.baseZ - 9, a.baseZ, ease);
      yaw = a.side === -1 ? 0.35 : -0.35;
      roll = a.side * 0.28 * (1 - ease);
    } else if (u < 0.72) {
      // Phase 2: Escort & interact closely beside/above the brain!
      const k = (u - 0.28) / 0.44;
      const sway = Math.sin(k * Math.PI * 2);
      localX = px + a.side * (2.05 - Math.sin(k * Math.PI) * 0.75) + sway * 0.35;
      localY = py + 1.95 + Math.sin(clock * 4.5) * 0.32;
      localZ = a.baseZ + Math.sin(k * Math.PI) * 2.1; // Swings even closer (~-3.5m) right in view!
      // Face slightly toward the brain while cruising forward
      const lookDir = Math.atan2(px - localX, -localZ);
      yaw = Math.PI + lookDir * 0.55;
      pitch = Math.sin(clock * 3.5) * 0.08;
      roll = sway * 0.14;

      if (!a.greeted && k > 0.38) {
        a.greeted = true;
        // Friendly sparkle cheer burst as they fly past the brain!
        const sparkColor =
          a.id === 'ironman'
            ? '#38bdf8'
            : a.id === 'superman'
            ? '#ef4444'
            : a.id === 'powerpuff'
            ? '#f472b6'
            : a.id === 'harrypotter'
            ? '#fde047'
            : '#facc15';
        emitParticleBurst({
          x: localX,
          y: localY,
          z: localZ,
          color: sparkColor,
          count: 14,
          speed: 3.4,
          size: 0.9,
        });
      }
    } else {
      // Phase 3: Cross playfully right above the brain and zoom off to the opposite side!
      const k = (u - 0.72) / 0.28;
      const ease = k * k;
      localX = THREE.MathUtils.lerp(px + a.side * 1.9, -a.side * 11.5, ease);
      localY = THREE.MathUtils.lerp(py + 2.05, 5.2, ease);
      localZ = THREE.MathUtils.lerp(a.baseZ + 0.6, a.baseZ - 14, ease);
      yaw = a.side === -1 ? 0.1 : Math.PI - 0.1;
      roll = -a.side * 0.32 * ease;
    }

    const { dx, dy } = getTrackBendOffset(localZ);
    if (actorRef.current) {
      actorRef.current.position.set(localX + dx, localY + dy, localZ);
      actorRef.current.rotation.set(pitch, yaw, roll);
    }
  });

  if (!activeId) return null;

  return (
    <group ref={actorRef} position={[0, 3, -6]}>
      {activeId === 'superman' && <SupermanModel />}
      {activeId === 'batman' && <BatmanModel />}
      {activeId === 'ironman' && <IronManModel />}
      {activeId === 'powerpuff' && <PowerpuffTrio />}
      {activeId === 'harrypotter' && <HarryPotterModel />}
    </group>
  );
}
