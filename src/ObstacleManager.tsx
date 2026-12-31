import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, BASE_SPEED } from './store';
import { ItemModel } from './itemModels';
import { emitGlitterBurst, emitParticleBurst } from './particles';
import { soundEngine } from './audio';
import { createContactShadowTexture } from './textures';
import { getTrackBendOffset, getTrackTangentPitch, getTrackTangentYaw } from './trackCurve';
import { LANE_WIDTH, PlayerPhysicsState } from './types';

const SPAWN_DISTANCE = -82;
const DESPAWN_DISTANCE = 10;

export type EntityType =
  | 'barrier' // Tipo C: Full-height wall (must dodge lane)
  | 'low_barrier' // Tipo A: Low hurdle (must jump over)
  | 'high_barrier' // Tipo B: High overhead beam with open bottom gap (must slide under)
  | 'positive_item'
  | 'negative_item'
  | 'coin';

interface SpawnedEntity {
  id: number;
  type: EntityType;
  lane: number;
  z: number;
  prevZ: number;
  yOffset: number;
  itemType?: string;
  collected: boolean;
  halfW: number;
  halfD: number;
  minY: number;
  maxY: number;
}

const POSITIVE_ITEMS = ['Sleep Clock', 'Book', 'Water', 'Protein'] as const;
const NEGATIVE_ITEMS = ['Junk Food', 'Candy', 'Netflix', 'Timer'] as const;

const POSITIVE_LABELS: Record<string, string> = {
  'Sleep Clock': 'Sono',
  Book: 'Livro',
  Water: 'Água',
  Protein: 'Proteína',
};

const NEGATIVE_LABELS: Record<string, string> = {
  'Junk Food': 'Junk Food',
  Candy: 'Doces',
  Netflix: 'Maratona TV',
  Timer: 'Timer',
};

interface ObstacleManagerProps {
  playerStateRef: React.MutableRefObject<PlayerPhysicsState>;
}

export function ObstacleManager({ playerStateRef }: ObstacleManagerProps) {
  const isPlaying = useGameStore((s) => s.isPlaying);
  const [entities, setEntities] = useState<SpawnedEntity[]>([]);
  const spawnAccumRef = useRef(0);
  const idRef = useRef(1);
  const entitiesRef = useRef<SpawnedEntity[]>([]);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  useEffect(() => {
    return () => {
      shadowTex.dispose();
    };
  }, [shadowTex]);

  // Cleanly reset entities on new game start (outside render)
  useEffect(() => {
    if (isPlaying) {
      entitiesRef.current = [];
      spawnAccumRef.current = 12; // First row arrives swiftly for instant action
      setEntities([]);
    }
  }, [isPlaying]);

  useFrame((_, rawDelta) => {
    const state = useGameStore.getState();
    if (!state.isPlaying || state.isGameOver || state.isPaused || state.isCrashing) return;
    const delta = Math.min(rawDelta, 0.05) * state.timeScale;

    // Dynamic spacing scales gently with speed so reaction time always remains fair!
    const spacing = 18.5 + Math.max(0, state.speed - BASE_SPEED) * 0.45;
    spawnAccumRef.current += state.speed * delta;
    if (spawnAccumRef.current >= spacing) {
      spawnAccumRef.current = 0;
      spawnRow(state.distance);
    }
  });

  const spawnRow = (distance: number) => {
    const row: SpawnedEntity[] = [];
    const lanes = [-1, 0, 1];
    // Fisher-Yates shuffle
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    // Progressive fairness: start gentle (1 obstacle), ramp up to 2 obstacles later
    const twoObstacleChance = Math.min(0.68, 0.25 + distance / 1800);
    const numObstacles = Math.random() < twoObstacleChance ? 2 : 1;

    // Guaranteed navigable lane (lanes[2] is always kept free of Tipo C walls!)
    const obstacleLanes = lanes.slice(0, numObstacles);
    const openLane = lanes[2];

    for (const lane of obstacleLanes) {
      const r = Math.random();
      let type: EntityType = 'barrier';
      let minY = 0;
      let maxY = 2.8;
      let halfW = 0.78;
      let halfD = 0.46;

      if (r < 0.36) {
        // TIPO A — Low barrier (jump over)
        type = 'low_barrier';
        minY = 0;
        maxY = 0.86;
        halfW = 0.82;
        halfD = 0.38;
      } else if (r < 0.7) {
        // TIPO B — High barrier with open bottom clearance (slide under!)
        type = 'high_barrier';
        minY = 1.02;
        maxY = 2.68;
        halfW = 0.86;
        halfD = 0.34;
      } else {
        // TIPO C — Full-height sealed library vault (dodge left/right)
        type = 'barrier';
        minY = 0;
        maxY = 2.85;
        halfW = 0.82;
        halfD = 0.5;
      }

      row.push({
        id: idRef.current++,
        type,
        lane,
        z: SPAWN_DISTANCE,
        prevZ: SPAWN_DISTANCE,
        yOffset: 0,
        collected: false,
        halfW,
        halfD,
        minY,
        maxY,
      });

      // Spawn inviting coin guidance cues over low barriers or under high barriers!
      if (type === 'low_barrier' && Math.random() < 0.6) {
        row.push({
          id: idRef.current++,
          type: 'coin',
          lane,
          z: SPAWN_DISTANCE,
          prevZ: SPAWN_DISTANCE,
          yOffset: 1.78, // Rewards jumping right over the hurdle!
          collected: false,
          halfW: 0.52,
          halfD: 0.5,
          minY: 1.32,
          maxY: 2.24,
        });
      } else if (type === 'high_barrier' && Math.random() < 0.6) {
        row.push({
          id: idRef.current++,
          type: 'coin',
          lane,
          z: SPAWN_DISTANCE,
          prevZ: SPAWN_DISTANCE,
          yOffset: 0.52, // Rewards sliding cleanly underneath!
          collected: false,
          halfW: 0.52,
          halfD: 0.5,
          minY: 0.1,
          maxY: 0.94,
        });
      }
    }

    // Place a habit item or golden coin arc in the open lane
    const openRoll = Math.random();
    if (openRoll < 0.58) {
      // Positive habit (~62%) vs Negative habit (~38%) — fair and motivating progression!
      const isPositive = Math.random() < 0.62;
      const itemType = isPositive
        ? POSITIVE_ITEMS[Math.floor(Math.random() * POSITIVE_ITEMS.length)]
        : NEGATIVE_ITEMS[Math.floor(Math.random() * NEGATIVE_ITEMS.length)];
      row.push({
        id: idRef.current++,
        type: isPositive ? 'positive_item' : 'negative_item',
        lane: openLane,
        z: SPAWN_DISTANCE,
        prevZ: SPAWN_DISTANCE,
        yOffset: 1.05,
        itemType,
        collected: false,
        halfW: 0.62,
        halfD: 0.55,
        minY: 0.4,
        maxY: 1.75,
      });
    } else {
      // Inviting line of 3 special golden coins!
      for (let c = 0; c < 3; c++) {
        const cz = SPAWN_DISTANCE - c * 2.6;
        row.push({
          id: idRef.current++,
          type: 'coin',
          lane: openLane,
          z: cz,
          prevZ: cz,
          yOffset: 1.02,
          collected: false,
          halfW: 0.52,
          halfD: 0.5,
          minY: 0.55,
          maxY: 1.5,
        });
      }
    }

    // Optional bonus coin in remaining empty lane if only 1 obstacle spawned
    if (numObstacles === 1 && Math.random() < 0.55) {
      row.push({
        id: idRef.current++,
        type: 'coin',
        lane: lanes[1],
        z: SPAWN_DISTANCE - 1.5,
        prevZ: SPAWN_DISTANCE - 1.5,
        yOffset: 1.02,
        collected: false,
        halfW: 0.52,
        halfD: 0.5,
        minY: 0.55,
        maxY: 1.5,
      });
    }

    const alive = entitiesRef.current.filter((e) => e.z < DESPAWN_DISTANCE && !e.collected);
    const next = [...alive, ...row];
    entitiesRef.current = next;
    setEntities(next);
  };

  return (
    <group>
      {entities.map((ent) => (
        <EntityMesh
          key={ent.id}
          data={ent}
          playerStateRef={playerStateRef}
          shadowTex={shadowTex}
        />
      ))}
    </group>
  );
}

interface EntityMeshProps {
  data: SpawnedEntity;
  playerStateRef: React.MutableRefObject<PlayerPhysicsState>;
  shadowTex: THREE.CanvasTexture;
}

function EntityMesh({ data, playerStateRef, shadowTex }: EntityMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group || data.collected) return;

    const game = useGameStore.getState();
    if (!game.isPlaying || game.isGameOver || game.isPaused) return;
    const delta = Math.min(rawDelta, 0.05) * game.timeScale;

    // Swept Z movement (prevZ -> currZ prevents tunneling at high speed!)
    if (!game.isCrashing) {
      data.prevZ = data.z;
      data.z += game.speed * delta;
    } else {
      // Creep forward dramatically in slow-motion during the crash finale
      data.z += game.speed * delta * 0.25;
    }

    // Apply shared curved/sloped track visual offset & tangent rotation!
    const obsBaseX = data.lane * LANE_WIDTH;
    const { dx, dy } = getTrackBendOffset(data.z);
    group.position.set(obsBaseX + dx, dy, data.z);
    group.rotation.set(getTrackTangentPitch(data.z), getTrackTangentYaw(data.z), 0);

    // Individual idle animations for collectibles
    if (spinRef.current) {
      if (data.type === 'coin') {
        spinRef.current.rotation.y += 3.2 * delta;
        spinRef.current.position.y = data.yOffset + Math.sin(state.clock.elapsedTime * 4 + data.id) * 0.14;
      } else if (data.type === 'positive_item' || data.type === 'negative_item') {
        spinRef.current.rotation.y += 1.65 * delta;
        spinRef.current.position.y = data.yOffset + Math.sin(state.clock.elapsedTime * 2.8 + data.id) * 0.12;
      }
    }

    if (game.isCrashing) return;

    // === ACCURATE 3D SWEPT AABB COLLISION DETECTION ===
    const p = playerStateRef.current;
    const obsX = obsBaseX;

    // 1. Z-axis swept overlap (never collides with an obstacle already passed behind player!)
    const zMin = Math.min(data.prevZ, data.z) - data.halfD;
    const zMax = Math.max(data.prevZ, data.z) + data.halfD;
    const playerZMin = -p.halfD;
    const playerZMax = p.halfD;
    const zOverlap = zMax >= playerZMin && zMin <= playerZMax && data.z < 0.85;
    if (!zOverlap) return;

    // 2. X-axis lane overlap (wider magnet pull on good items/coins during Special Boost!)
    const isItem = data.type === 'coin' || data.type === 'positive_item' || data.type === 'negative_item';
    const isGood = data.type === 'coin' || data.type === 'positive_item';
    const xTolerance =
      isGood && game.isSpecialActive
        ? data.halfW + p.halfW + 1.45
        : isItem
        ? data.halfW + p.halfW + 0.18
        : game.isSpecialActive
        ? data.halfW + p.halfW + 0.35
        : data.halfW + p.halfW - 0.12;
    const xOverlap = Math.abs(obsX - p.x) < xTolerance;
    if (!xOverlap) return;

    // 3. Y-axis vertical height overlap using exact obstacle & player bounds
    const yForgiveness = isItem ? 0.18 : 0.1;
    const yOverlap =
      (isGood && game.isSpecialActive) ||
      (p.maxY - yForgiveness > data.minY && p.minY + yForgiveness < data.maxY);
    if (!yOverlap) return;

    // Skip harmful obstacle collision during brief post-hit invulnerability window (unless Special smashes it!)
    if (!isItem && !game.isSpecialActive && p.invulnTimer > 0) return;

    // === COLLISION CONFIRMED! ===
    const isFatalHit = !isItem && !game.isSpecialActive && game.lives <= 1;

    if (!isFatalHit) {
      data.collected = true;
      group.visible = false;
    }

    if (data.type === 'coin') {
      soundEngine.playCoin();
      if (game.isSpecialActive) {
        emitGlitterBurst(obsX + dx, data.yOffset + dy, data.z, 22);
      } else {
        emitParticleBurst({
          x: obsX + dx,
          y: data.yOffset + dy,
          z: data.z,
          color: '#fde047',
          count: 14,
          speed: 4.5,
          size: 1.0,
        });
      }
      game.addCoin(1);
    } else if (data.type === 'positive_item') {
      soundEngine.playPositive();
      const label = data.itemType ? POSITIVE_LABELS[data.itemType] ?? data.itemType : 'Hábito';
      if (game.isSpecialActive) {
        emitGlitterBurst(obsX + dx, data.yOffset + dy, data.z, 28);
      } else {
        emitParticleBurst({
          x: obsX + dx,
          y: data.yOffset + dy,
          z: data.z,
          color: '#34d399',
          count: 18,
          speed: 5.2,
          size: 1.15,
        });
      }
      game.addScore(12, `+12 ${label}`, 'positive');
    } else if (data.type === 'negative_item') {
      if (game.isSpecialActive) {
        soundEngine.playGlitterSmash();
        emitGlitterBurst(obsX + dx, data.yOffset + dy, data.z, 44);
        game.smashObstacle('Purpurina! +20 CRIVOS');
      } else {
        soundEngine.playNegative();
        const label = data.itemType ? NEGATIVE_LABELS[data.itemType] ?? data.itemType : 'Hábito';
        emitParticleBurst({
          x: obsX + dx,
          y: data.yOffset + dy,
          z: data.z,
          color: '#f43f5e',
          count: 16,
          speed: 4.6,
          size: 1.05,
        });
        game.addScore(-12, `-12 ${label}`, 'negative');
      }
    } else {
      if (game.isSpecialActive) {
        soundEngine.playGlitterSmash();
        emitGlitterBurst(obsX + dx, Math.max(0.9, data.minY + 0.6) + dy, data.z, 48);
        game.smashObstacle('Quebrou! +20 CRIVOS');
      } else {
        if (isFatalHit) {
          soundEngine.playCrashSplat();
        } else {
          soundEngine.playHit();
        }
        const label =
          data.type === 'low_barrier'
            ? 'Tropeço! Pule (↑)'
            : data.type === 'high_barrier'
            ? 'Impacto! Abaixe (↓)'
            : 'Colisão! Desvie (←/→)';
        game.loseLife(label);
      }
    }
  });

  const x = data.lane * LANE_WIDTH;

  // === TIPO A: LOW BARRIER (PULAR / JUMP OVER — maxY = 0.86m) ===
  if (data.type === 'low_barrier') {
    return (
      <group ref={groupRef} position={[x, 0, data.z]}>
        {/* Lower giant leather tome */}
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.66, 0.42, 0.72]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.62} metalness={0.08} />
        </mesh>
        {/* Cream pages visible on front face */}
        <mesh position={[0, 0.22, 0.365]}>
          <boxGeometry args={[1.5, 0.3, 0.02]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.85} />
        </mesh>
        {/* Upper stacked encyclopedia */}
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.58, 0.38, 0.66]} />
          <meshStandardMaterial color="#1e3a8a" roughness={0.55} metalness={0.14} />
        </mesh>
        {/* Gleaming bright golden top clearance bar -> instant visual "JUMP!" signifier */}
        <mesh position={[0, 0.835, 0]} castShadow>
          <boxGeometry args={[1.68, 0.06, 0.72]} />
          <meshStandardMaterial
            color="#facc15"
            emissive="#f59e0b"
            emissiveIntensity={0.48}
            roughness={0.22}
            metalness={0.82}
          />
        </mesh>
        {/* Upward chevron accents on front edge */}
        {[-0.45, 0, 0.45].map((cx, idx) => (
          <mesh key={idx} position={[cx, 0.62, 0.34]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.16, 0.16, 0.03]} />
            <meshBasicMaterial color="#fde047" />
          </mesh>
        ))}
        {/* Soft floor contact shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <planeGeometry args={[2.0, 1.1]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.5} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  // === TIPO B: HIGH BARRIER (ABAIXAR / SLIDE UNDER — open bottom gap 0..1.08m!) ===
  if (data.type === 'high_barrier') {
    return (
      <group ref={groupRef} position={[x, 0, data.z]}>
        {/* Thin side support stanchions outside the lane center so bottom gap reads cleanly */}
        {[-0.86, 0.86].map((sx, idx) => (
          <group key={idx} position={[sx, 0, 0]}>
            <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.065, 0.08, 2.76, 10]} />
              <meshStandardMaterial color="#452718" roughness={0.48} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[0.12, 0.14, 0.16, 10]} />
              <meshStandardMaterial color="#b4832b" roughness={0.28} metalness={0.85} />
            </mesh>
          </group>
        ))}
        {/* Main heavy suspended mahogany archive beam blocking y = 1.08 .. 2.68 */}
        <mesh position={[0, 1.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.82, 1.54, 0.62]} />
          <meshStandardMaterial color="#3b2114" roughness={0.52} metalness={0.14} />
        </mesh>
        {/* Recessed decorative brass plaque panel facing player */}
        <mesh position={[0, 1.88, 0.32]}>
          <boxGeometry args={[1.48, 1.14, 0.04]} />
          <meshStandardMaterial color="#1f1422" roughness={0.45} metalness={0.25} />
        </mesh>
        {/* Bright cyan/amber lower edge bar clearly showing "SLIDE UNDER HERE!" */}
        <mesh position={[0, 1.12, 0.02]}>
          <boxGeometry args={[1.84, 0.085, 0.66]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.62}
            roughness={0.22}
            metalness={0.65}
          />
        </mesh>
        {/* Downward triangle chevron markers */}
        {[-0.45, 0, 0.45].map((cx, idx) => (
          <mesh key={idx} position={[cx, 1.62, 0.35]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.16, 0.24, 3]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        ))}
      </group>
    );
  }

  // === TIPO C: FULL-HEIGHT BARRIER (DESVIAR / DODGE LANE — y = 0..2.85m) ===
  if (data.type === 'barrier') {
    return (
      <group ref={groupRef} position={[x, 0, data.z]}>
        {/* Tall monolithic archive vault cabinet */}
        <mesh position={[0, 1.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.66, 2.84, 0.96]} />
          <meshStandardMaterial color="#2b1915" roughness={0.62} metalness={0.16} />
        </mesh>
        {/* Recessed vault door frame panels */}
        <mesh position={[0, 1.42, 0.49]}>
          <boxGeometry args={[1.38, 2.48, 0.05]} />
          <meshStandardMaterial color="#451a1a" roughness={0.55} metalness={0.18} />
        </mesh>
        {/* Bold crimson X warning cross-braces */}
        <mesh position={[0, 1.42, 0.53]} rotation={[0, 0, 0.54]}>
          <boxGeometry args={[0.14, 2.0, 0.04]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.4} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.42, 0.53]} rotation={[0, 0, -0.54]}>
          <boxGeometry args={[0.14, 2.0, 0.04]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.4} roughness={0.3} />
        </mesh>
        {/* Carved top brass cornice cap */}
        <mesh position={[0, 2.86, 0]} castShadow>
          <boxGeometry args={[1.8, 0.14, 1.06]} />
          <meshStandardMaterial color="#d4af37" roughness={0.28} metalness={0.86} />
        </mesh>
        {/* Contact shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <planeGeometry args={[2.1, 1.35]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.65} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  // === COLLECTIBLES: Positive Habits, Negative Habits, Golden Coins ===
  return (
    <group ref={groupRef} position={[x, 0, data.z]}>
      <group ref={spinRef} position={[0, data.yOffset, 0]}>
        <ItemModel type={data.type} itemType={data.itemType} />
      </group>
      {/* Subtle grounded shadow / aura disc on floor for clear lane reading */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <circleGeometry args={[data.type === 'coin' ? 0.36 : 0.48, 20]} />
        <meshBasicMaterial
          color={
            data.type === 'coin'
              ? '#fde047'
              : data.type === 'positive_item'
              ? '#34d399'
              : '#f43f5e'
          }
          transparent
          opacity={0.26}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
