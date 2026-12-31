import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from './store';
import { getBrainStages } from './brainGeometry';
import { createBrainBumpTexture, createContactShadowTexture } from './textures';
import { soundEngine } from './audio';
import { emitGlitterBurst, emitParticleBurst } from './particles';
import { LANE_WIDTH, PlayerPhysicsState } from './types';

const JUMP_VELOCITY = 14.8;
const GRAVITY = -38.0;
const FAST_FALL_GRAVITY = -76.0;
const SLIDE_DURATION = 0.68;

interface SneakerAssets {
  upperGeo: THREE.ExtrudeGeometry;
  midsoleGeo: THREE.ExtrudeGeometry;
  swooshGeo: THREE.ExtrudeGeometry;
  dispose: () => void;
}

let cachedSneakerAssets: SneakerAssets | null = null;

function getSneakerAssets(): SneakerAssets {
  if (cachedSneakerAssets) return cachedSneakerAssets;

  // Sculpted side-profile silhouette of a classic low-top Nike running sneaker (facing -Z via rotation!)
  const upperShape = new THREE.Shape();
  upperShape.moveTo(-0.145, 0.025);
  upperShape.lineTo(0.16, 0.025);
  upperShape.quadraticCurveTo(0.215, 0.032, 0.21, 0.068); // Rounded toe box
  upperShape.quadraticCurveTo(0.18, 0.095, 0.095, 0.112); // Vamp slope
  upperShape.lineTo(0.01, 0.145); // Eyestay rise
  upperShape.quadraticCurveTo(-0.045, 0.165, -0.09, 0.138); // Padded ankle collar dip
  upperShape.lineTo(-0.155, 0.155); // High heel counter
  upperShape.quadraticCurveTo(-0.178, 0.1, -0.145, 0.025);

  const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
    depth: 0.145,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.014,
    bevelSegments: 4,
    curveSegments: 16,
  });
  upperGeo.center();

  // Contoured thick white midsole
  const midShape = new THREE.Shape();
  midShape.moveTo(-0.17, 0.0);
  midShape.lineTo(0.2, 0.0);
  midShape.quadraticCurveTo(0.228, 0.012, 0.222, 0.044);
  midShape.lineTo(-0.165, 0.046);
  midShape.quadraticCurveTo(-0.19, 0.025, -0.17, 0.0);

  const midsoleGeo = new THREE.ExtrudeGeometry(midShape, {
    depth: 0.162,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 14,
  });
  midsoleGeo.center();

  // Crisp curved Nike Swoosh emblem
  const swoosh = new THREE.Shape();
  swoosh.moveTo(-0.09, 0.012);
  swoosh.quadraticCurveTo(-0.11, -0.036, -0.045, -0.032);
  swoosh.quadraticCurveTo(0.02, -0.022, 0.125, 0.038);
  swoosh.quadraticCurveTo(0.015, -0.002, -0.04, -0.006);
  swoosh.quadraticCurveTo(-0.078, -0.008, -0.09, 0.012);

  const swooshGeo = new THREE.ExtrudeGeometry(swoosh, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
    curveSegments: 18,
  });
  swooshGeo.center();

  cachedSneakerAssets = {
    upperGeo,
    midsoleGeo,
    swooshGeo,
    dispose: () => {
      upperGeo.dispose();
      midsoleGeo.dispose();
      swooshGeo.dispose();
    },
  };
  return cachedSneakerAssets;
}

/**
 * High-detail procedural Nike Air sneaker facing -Z forward.
 */
function NikeSneaker({ primaryColor, accentColor }: { primaryColor: string; accentColor: string }) {
  const assets = useMemo(() => getSneakerAssets(), []);

  return (
    <group rotation={[0, -Math.PI / 2, 0]} scale={[1.08, 1.08, 1.08]}>
      {/* Main sculpted upper body */}
      <mesh geometry={assets.upperGeo} position={[0, 0.055, 0]} castShadow>
        <meshPhysicalMaterial
          color={primaryColor}
          roughness={0.34}
          metalness={0.14}
          clearcoat={0.35}
        />
      </mesh>

      {/* Reinforced white leather toe cap overlay */}
      <mesh position={[0.145, 0.02, 0]} scale={[1.15, 0.56, 0.96]} castShadow>
        <sphereGeometry args={[0.088, 18, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.36} />
      </mesh>

      {/* Thick sculpted white Air midsole */}
      <mesh geometry={assets.midsoleGeo} position={[0.008, -0.016, 0]} castShadow>
        <meshStandardMaterial color="#f8fafc" roughness={0.32} />
      </mesh>

      {/* Iconic translucent Air Max heel bubble window */}
      {[-0.082, 0.082].map((z, idx) => (
        <mesh key={idx} position={[-0.095, -0.014, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.02, 16]} />
          <meshPhysicalMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.45}
            roughness={0.08}
            clearcoat={1}
          />
        </mesh>
      ))}

      {/* Dark contrast rubber waffle outsole tread */}
      <mesh position={[0.008, -0.045, 0]}>
        <boxGeometry args={[0.37, 0.018, 0.168]} />
        <meshStandardMaterial color="#18181b" roughness={0.85} />
      </mesh>

      {/* Raised padded sneaker tongue */}
      <mesh position={[0.025, 0.125, 0]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[0.095, 0.08, 0.115]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.5} />
      </mesh>

      {/* Heel pull-tab */}
      <mesh position={[-0.17, 0.125, 0]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.032, 0.055, 0.045]} />
        <meshStandardMaterial color={accentColor} roughness={0.35} />
      </mesh>

      {/* Crisscross white shoelaces */}
      {[0.02, 0.06, 0.1].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.098 - idx * 0.014, 0]} rotation={[0, 0, idx % 2 === 0 ? 0.18 : -0.18]}>
          <boxGeometry args={[0.02, 0.012, 0.128]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
      ))}

      {/* Iconic curved Nike Swoosh emblem on BOTH sides of the sneaker! */}
      <mesh geometry={assets.swooshGeo} position={[-0.01, 0.055, 0.09]} scale={[0.98, 0.98, 1]}>
        <meshStandardMaterial color={accentColor} roughness={0.2} metalness={0.5} emissive={accentColor} emissiveIntensity={0.18} />
      </mesh>
      <mesh geometry={assets.swooshGeo} position={[-0.01, 0.055, -0.09]} scale={[0.98, 0.98, 1]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial color={accentColor} roughness={0.2} metalness={0.5} emissive={accentColor} emissiveIntensity={0.18} />
      </mesh>
    </group>
  );
}

interface PlayerProps {
  playerStateRef: React.MutableRefObject<PlayerPhysicsState>;
  previewMode?: boolean;
}

export function Player({ playerStateRef, previewMode = false }: PlayerProps) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyPivotRef = useRef<THREE.Group>(null);
  const brainClusterRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  const orbsRef = useRef<THREE.Group>(null);
  const specialAuraRef = useRef<THREE.Mesh>(null);

  const stage = useGameStore((s) => s.stage);
  const score = useGameStore((s) => s.score);
  const isSpecialActive = useGameStore((s) => s.isSpecialActive);
  const hitFlash = useGameStore((s) => s.hitFlash);
  const respawnCount = useGameStore((s) => s.respawnCount);

  const stages = useMemo(() => getBrainStages(), []);
  const bumpTex = useMemo(() => createBrainBumpTexture(), []);
  const shadowTex = useMemo(() => createContactShadowTexture(), []);

  // Pre-build 7 radiant PBR physical materials tuned for each brain stage
  const stageMaterials = useMemo(
    () =>
      stages.map(
        (st) =>
          new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            bumpMap: bumpTex,
            bumpScale: 0.016 + st.spec.stage * 0.0045,
            roughness: st.spec.roughness,
            metalness: st.spec.stage >= 5 ? 0.16 : 0.05,
            clearcoat: st.spec.clearcoat,
            clearcoatRoughness: Math.max(0.08, 0.42 - st.spec.stage * 0.05),
            emissive: st.spec.emissiveColor,
            emissiveIntensity: st.spec.emissiveIntensity,
            sheen: 0.55,
            sheenRoughness: 0.45,
            sheenColor: new THREE.Color('#ffe4f0'),
          })
      ),
    [stages, bumpTex]
  );

  // Stage 1 cute tiny "just a few miolos" cluster geometry
  const tinyLobes = useMemo(
    () => [
      { pos: [-0.22, 0.02, -0.05] as [number, number, number], scale: [1.05, 0.85, 1.25] as [number, number, number], color: '#d89faa' },
      { pos: [0.22, 0.02, -0.05] as [number, number, number], scale: [1.05, 0.85, 1.25] as [number, number, number], color: '#d89faa' },
      { pos: [-0.1, 0.14, 0.18] as [number, number, number], scale: [0.95, 0.78, 0.9] as [number, number, number], color: '#c88b98' },
      { pos: [0.1, 0.14, 0.18] as [number, number, number], scale: [0.95, 0.78, 0.9] as [number, number, number], color: '#c88b98' },
      { pos: [0, 0.12, -0.22] as [number, number, number], scale: [0.9, 0.72, 0.85] as [number, number, number], color: '#e2adb7' },
    ],
    []
  );

  useEffect(() => {
    return () => {
      bumpTex.dispose();
      shadowTex.dispose();
      stageMaterials.forEach((m) => m.dispose());
    };
  }, [bumpTex, shadowTex, stageMaterials]);

  // Mutable physics state inside refs so useFrame never triggers React re-renders
  const phys = useRef({
    lane: 0,
    x: 0,
    y: 0,
    vy: 0,
    isJumping: false,
    isSliding: false,
    slideTimer: 0,
    fastFall: false,
    runPhase: 0,
    squashY: 1,
    squashXZ: 1,
    bankAngle: 0,
    hitStumbleTimer: 0,
    invulnTimer: 0,
    evolvePop: 0,
    lastStage: 1,
    lastHitFlash: 0,
    lastRespawn: 0,
    lastSpecial: false,
    jumpBuffer: 0,
    glitterTrailTimer: 0,
  });

  // Reset position on game start
  const isPlaying = useGameStore((s) => s.isPlaying);
  useEffect(() => {
    if (isPlaying && !previewMode) {
      const p = phys.current;
      p.lane = 0;
      p.x = 0;
      p.y = 0;
      p.vy = 0;
      p.isJumping = false;
      p.isSliding = false;
      p.slideTimer = 0;
      p.fastFall = false;
      p.squashY = 1;
      p.squashXZ = 1;
      p.bankAngle = 0;
      p.hitStumbleTimer = 0;
      p.invulnTimer = 0;
      p.evolvePop = 0;
      p.lastStage = 1;
      p.lastSpecial = false;
      p.jumpBuffer = 0;

      playerStateRef.current.x = 0;
      playerStateRef.current.y = 0;
      playerStateRef.current.lane = 0;
      playerStateRef.current.isJumping = false;
      playerStateRef.current.isSliding = false;
      playerStateRef.current.invulnTimer = 0;
    }
  }, [isPlaying, previewMode, playerStateRef]);

  // Play fanfare & emit dazzling glitter burst when Special activates!
  useEffect(() => {
    if (previewMode) return;
    const p = phys.current;
    if (isSpecialActive && !p.lastSpecial && isPlaying) {
      p.evolvePop = 1.0;
      soundEngine.playSpecialStart();
      emitGlitterBurst(p.x, p.y + 1.0, 0, 42);
    }
    p.lastSpecial = isSpecialActive;
  }, [isSpecialActive, isPlaying, previewMode]);

  // Trigger evolution burst when brain stage rises
  useEffect(() => {
    if (previewMode) return;
    const p = phys.current;
    if (stage > p.lastStage && isPlaying) {
      p.evolvePop = 1.0;
      soundEngine.playStageUp();
      emitParticleBurst({
        x: p.x,
        y: p.y + 1.05,
        z: 0,
        color: stage >= 5 ? '#fde047' : '#f472b6',
        count: 30,
        speed: 6.2,
        size: 1.4,
      });
    }
    p.lastStage = stage;
  }, [stage, isPlaying, previewMode]);

  // Trigger stumble + invulnerability blink on collision hit
  useEffect(() => {
    if (previewMode) return;
    const p = phys.current;
    if (hitFlash > p.lastHitFlash) {
      p.hitStumbleTimer = 0.42;
      p.invulnTimer = 1.45;
      p.squashY = 0.72;
      p.squashXZ = 1.24;
      emitParticleBurst({
        x: p.x,
        y: p.y + 0.9,
        z: 0,
        color: '#ef4444',
        count: 22,
        speed: 5.2,
        size: 1.2,
      });
    }
    p.lastHitFlash = hitFlash;
    p.lastRespawn = respawnCount;
  }, [hitFlash, respawnCount, previewMode]);

  // Keyboard controls
  useEffect(() => {
    if (previewMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (!state.isPlaying || state.isGameOver || state.isPaused) return;

      const p = phys.current;
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (p.lane > -1) {
            p.lane -= 1;
            soundEngine.playLaneSwitch();
          }
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (p.lane < 1) {
            p.lane += 1;
            soundEngine.playLaneSwitch();
          }
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
        case ' ':
          e.preventDefault();
          soundEngine.unlock();
          if (!p.isJumping) {
            p.vy = JUMP_VELOCITY;
            p.isJumping = true;
            p.isSliding = false;
            p.slideTimer = 0;
            p.fastFall = false;
            p.squashY = 1.26;
            p.squashXZ = 0.82;
            soundEngine.playJump();
          } else {
            p.jumpBuffer = 0.16;
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          soundEngine.unlock();
          if (p.isJumping) {
            p.fastFall = true;
            p.isSliding = true;
            p.slideTimer = SLIDE_DURATION;
            soundEngine.playSlide();
          } else if (!p.isSliding) {
            p.isSliding = true;
            p.slideTimer = SLIDE_DURATION;
            p.squashY = 0.72;
            p.squashXZ = 1.22;
            soundEngine.playSlide();
          } else {
            p.slideTimer = Math.max(p.slideTimer, 0.35);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewMode]);

  const currentStageIndex = previewMode ? 2 : Math.min(6, Math.max(0, stage - 1));
  const activeBuilt = stages[currentStageIndex];
  const activeMat = stageMaterials[currentStageIndex];
  const spec = activeBuilt.spec;

  // Dynamic leg length keeps brain anchored comfortably above the track while evolving through 7 sizes
  const legLength = 0.34 + spec.scale * 0.18;
  const brainCenterOffset = legLength + 0.36 * spec.scale;

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const root = rootRef.current;
    const pivot = bodyPivotRef.current;
    const brain = brainClusterRef.current;
    if (!root || !pivot || !brain) return;

    const p = phys.current;
    const game = useGameStore.getState();

    // Preview mode on start screen: lively jogging showcase displaying the Stage 3 big brain & Nike sneakers!
    if (previewMode) {
      const t = state.clock.elapsedTime;
      p.runPhase += delta * 9.5;
      const bounce = Math.abs(Math.sin(p.runPhase)) * 0.08;
      root.position.set(0, 0, 1.5);
      pivot.position.y = bounce;
      pivot.rotation.set(0.08, Math.PI + Math.sin(t * 0.65) * 0.62, Math.sin(p.runPhase) * 0.05);
      if (leftLegRef.current && rightLegRef.current) {
        leftLegRef.current.rotation.x = Math.sin(p.runPhase) * 0.72;
        rightLegRef.current.rotation.x = -Math.sin(p.runPhase) * 0.72;
      }
      if (leftArmRef.current && rightArmRef.current) {
        leftArmRef.current.rotation.x = -Math.sin(p.runPhase) * 0.62;
        rightArmRef.current.rotation.x = Math.sin(p.runPhase) * 0.62;
      }
      if (ring1Ref.current) ring1Ref.current.rotation.z = t * 1.4;
      if (ring2Ref.current) ring2Ref.current.rotation.x = t * 1.8;
      if (orbsRef.current) orbsRef.current.rotation.y = t * 2.2;
      if (shadowRef.current) {
        shadowRef.current.position.set(0, 0.025, 1.5);
        const ss = 0.75 + spec.scale * 0.65;
        shadowRef.current.scale.set(ss, ss, 1);
      }
      return;
    }

    if (game.isPaused || game.isGameOver) return;

    // 1. Smooth lateral lane damping
    const targetX = p.lane * LANE_WIDTH;
    const prevX = p.x;
    p.x = THREE.MathUtils.damp(p.x, targetX, game.isSpecialActive ? 18 : 14, delta);
    const latVel = (p.x - prevX) / Math.max(delta, 0.001);
    p.bankAngle = THREE.MathUtils.damp(p.bankAngle, -latVel * 0.045, 14, delta);

    // 2. Vertical jump & fast-fall gravity
    if (p.jumpBuffer > 0) p.jumpBuffer -= delta;
    if (p.isJumping) {
      const g = p.fastFall ? FAST_FALL_GRAVITY : GRAVITY;
      p.vy += g * delta;
      p.y += p.vy * delta;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = 0;
        p.isJumping = false;
        p.fastFall = false;
        p.squashY = 0.74;
        p.squashXZ = 1.24;
        if (p.jumpBuffer > 0) {
          p.jumpBuffer = 0;
          p.vy = JUMP_VELOCITY;
          p.isJumping = true;
          p.isSliding = false;
          soundEngine.playJump();
        }
      }
    }

    // 3. Slide timer
    if (p.isSliding && !p.isJumping) {
      p.slideTimer -= delta;
      if (p.slideTimer <= 0) {
        p.isSliding = false;
        p.squashY = 1.15;
        p.squashXZ = 0.9;
      }
    }

    // 4. Invulnerability & stumble decay
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - delta);
    if (p.hitStumbleTimer > 0) p.hitStumbleTimer = Math.max(0, p.hitStumbleTimer - delta);
    if (p.evolvePop > 0) p.evolvePop = Math.max(0, p.evolvePop - delta * 2.2);

    // 5. Squash & stretch recovery
    p.squashY = THREE.MathUtils.damp(p.squashY, 1, 14, delta);
    p.squashXZ = THREE.MathUtils.damp(p.squashXZ, 1, 14, delta);

    // 6. Running gait cycle scaled by current speed
    const cadence = (game.speed / 18) * 12.5;
    p.runPhase += delta * cadence;
    const isRunning = !p.isJumping && !p.isSliding;
    const strideBounce = isRunning ? Math.abs(Math.sin(p.runPhase)) * 0.11 : 0;

    // Emit dazzling purpurina glitter trail continuously while Special Boost is active!
    if (game.isSpecialActive) {
      p.glitterTrailTimer += delta;
      if (p.glitterTrailTimer > 0.045) {
        p.glitterTrailTimer = 0;
        emitGlitterBurst(p.x + (Math.random() - 0.5) * 0.65, p.y + 0.5 + Math.random() * 0.9, 0.35, 3);
      }
    }

    // 7. Apply transforms to character hierarchy
    root.position.set(p.x, p.y, 0);

    const slideActive = p.isSliding && !p.isJumping;
    const popScale = 1 + Math.sin(p.evolvePop * Math.PI) * 0.24;

    if (slideActive) {
      pivot.position.y = 0.04;
      pivot.scale.set(p.squashXZ * 1.12 * popScale, 0.5 * popScale, p.squashXZ * 1.08 * popScale);
      pivot.rotation.set(0.46, 0, p.bankAngle * 0.7);
    } else {
      pivot.position.y = strideBounce;
      pivot.scale.set(p.squashXZ * popScale, p.squashY * popScale, p.squashXZ * popScale);
      const forwardLean = p.isJumping ? 0.12 - p.vy * 0.015 : game.isSpecialActive ? 0.28 : 0.18;
      const stumblePitch = p.hitStumbleTimer > 0 ? Math.sin(p.hitStumbleTimer * 28) * 0.22 : 0;
      pivot.rotation.set(forwardLean + stumblePitch, 0, p.bankAngle + (isRunning ? Math.sin(p.runPhase) * 0.045 : 0));
    }

    // Articulated leg & arm animation
    const legSwing = slideActive ? 0.9 : p.isJumping ? 0.55 : Math.sin(p.runPhase) * 0.92;
    const armSwing = slideActive ? -0.6 : p.isJumping ? -0.75 : -Math.sin(p.runPhase) * 0.8;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = legSwing;
      rightLegRef.current.rotation.x = slideActive ? -0.4 : -legSwing;
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = armSwing;
      rightArmRef.current.rotation.x = slideActive ? -0.6 : -armSwing;
    }

    // Breathing / organic brilliance pulse
    const breath = 1 + Math.sin(state.clock.elapsedTime * (2.6 + game.stage * 0.4)) * (game.isSpecialActive ? 0.045 : 0.025);
    brain.scale.setScalar(spec.scale * breath);

    // Invulnerability visibility blink after taking a hit (never blinks during Special)
    if (p.invulnTimer > 0 && !game.isSpecialActive) {
      root.visible = Math.floor(p.invulnTimer * 16) % 2 === 0;
    } else {
      root.visible = true;
    }

    // Orbiting neural synapse rings & intelligence orbs for Stages 4-7
    const t = state.clock.elapsedTime;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 2.3;
      ring1Ref.current.rotation.y = t * 0.8;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 2.8;
      ring2Ref.current.rotation.x = t * 1.1;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z = t * 1.9;
    }
    if (orbsRef.current) {
      orbsRef.current.rotation.y = t * 2.6;
      orbsRef.current.position.y = Math.sin(t * 3.4) * 0.08;
    }
    if (specialAuraRef.current) {
      specialAuraRef.current.rotation.y = t * 4.2;
      specialAuraRef.current.rotation.x = Math.sin(t * 5) * 0.25;
      const sc = 1 + Math.sin(t * 10) * 0.08;
      specialAuraRef.current.scale.setScalar(sc);
    }

    // Grounded contact shadow always sits flush on track y=0.022
    if (shadowRef.current) {
      const heightFactor = Math.max(0.32, 1 - p.y * 0.24);
      const ss = (0.72 + spec.scale * 0.65) * heightFactor;
      shadowRef.current.position.set(p.x, 0.022, 0);
      shadowRef.current.scale.set(ss, ss * (slideActive ? 1.35 : 1.0), 1);
      (shadowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.62 * heightFactor;
    }

    // 8. Export exact dynamic AABB collision bounds to ObstacleManager
    const standingHeight = Math.max(1.22, Math.min(1.88, legLength + 0.92 * spec.scale));
    playerStateRef.current.x = p.x;
    playerStateRef.current.y = p.y;
    playerStateRef.current.lane = p.lane;
    playerStateRef.current.isJumping = p.isJumping;
    playerStateRef.current.isSliding = slideActive;
    playerStateRef.current.minY = p.y;
    playerStateRef.current.maxY = slideActive ? p.y + 0.72 : p.y + standingHeight;
    playerStateRef.current.halfW = Math.min(0.54, 0.28 + spec.scale * 0.22);
    playerStateRef.current.halfD = 0.44;
    playerStateRef.current.invulnTimer = p.invulnTimer;
  });

  const isLowEnergy = score < 16 && !previewMode && !isSpecialActive;
  const shoePrimary = isSpecialActive
    ? '#fbbf24'
    : spec.stage >= 6
    ? '#18181b'
    : spec.stage >= 4
    ? '#ec4899'
    : '#dc2626';
  const shoeAccent = isSpecialActive ? '#ffffff' : spec.stage >= 6 ? '#facc15' : '#f8fafc';

  return (
    <>
      <group ref={rootRef} position={[0, 0, 0]}>
        <group ref={bodyPivotRef}>
          {/* === ANATOMICAL 7-STAGE BRAIN ASSEMBLY === */}
          <group ref={brainClusterRef} position={[0, brainCenterOffset, 0]} scale={spec.scale}>
            {spec.stage === 1 && !previewMode ? (
              /* Stage 1: Tiny cute budding brain — just a few little lobes ("só alguns miolos") */
              <group>
                {tinyLobes.map((l, idx) => (
                  <mesh key={idx} position={l.pos} scale={l.scale} castShadow receiveShadow>
                    <sphereGeometry args={[0.28, 28, 24]} />
                    <meshStandardMaterial color={l.color} roughness={0.56} metalness={0.04} />
                  </mesh>
                ))}
              </group>
            ) : (
              /* Stages 2-7: Progressive high-polygon anatomical hemispheres + cerebellum */
              <>
                <mesh geometry={activeBuilt.leftHemisphere} material={activeMat} castShadow receiveShadow />
                <mesh geometry={activeBuilt.rightHemisphere} material={activeMat} castShadow receiveShadow />
                {spec.cerebellumScale > 0 && (
                  <mesh
                    geometry={activeBuilt.cerebellum}
                    material={activeMat}
                    position={[0, -0.32, 0.34]}
                    scale={spec.cerebellumScale}
                    castShadow
                  />
                )}
              </>
            )}

            {/* Sculpted Brainstem connecting down into torso */}
            <mesh position={[0, -0.44, 0.14]} rotation={[0.32, 0, 0]} scale={spec.brainstemScale} castShadow>
              <cylinderGeometry args={[0.14, 0.11, 0.34, 24]} />
              <meshStandardMaterial color="#c995a4" roughness={0.44} />
            </mesh>

            {/* Expressive Character Face on Front (-Z) */}
            <group position={[0, -0.02, -0.52]}>
              {[-0.17, 0.17].map((ex, i) => (
                <group key={i} position={[ex, 0.04, 0]}>
                  <mesh scale={[1, isLowEnergy ? 0.65 : 1.08, 0.6]}>
                    <sphereGeometry args={[0.105, 22, 20]} />
                    <meshStandardMaterial color="#f8fafc" roughness={0.14} />
                  </mesh>
                  <mesh position={[0, isLowEnergy ? -0.015 : 0.0, -0.056]}>
                    <sphereGeometry args={[0.056, 18, 16]} />
                    <meshStandardMaterial
                      color={isSpecialActive ? '#fde047' : spec.stage >= 5 ? '#38bdf8' : '#1e1b4b'}
                      emissive={isSpecialActive ? '#f59e0b' : spec.stage >= 5 ? '#38bdf8' : '#000000'}
                      emissiveIntensity={isSpecialActive ? 1.2 : spec.stage >= 5 ? 0.75 : 0}
                      roughness={0.1}
                    />
                  </mesh>
                  <mesh
                    position={[0, 0.128, -0.015]}
                    rotation={[0, 0, i === 0 ? (isLowEnergy ? 0.32 : -0.22) : (isLowEnergy ? -0.32 : 0.22)]}
                  >
                    <boxGeometry args={[0.14, 0.03, 0.03]} />
                    <meshStandardMaterial color="#4a1034" roughness={0.55} />
                  </mesh>
                </group>
              ))}
            </group>

            {/* Radiant Neural Rings & Genius Intelligence Crown Orbs (Stages 4-7) */}
            {spec.synapseRings >= 1 && (
              <mesh ref={ring1Ref} rotation={[Math.PI * 0.38, 0, 0]}>
                <torusGeometry args={[0.78, 0.018, 14, 64]} />
                <meshBasicMaterial
                  color={isSpecialActive ? '#fde047' : spec.stage >= 6 ? '#38bdf8' : '#f472b6'}
                  transparent
                  opacity={Math.min(1, spec.auraOpacity + 0.32)}
                  toneMapped={false}
                />
              </mesh>
            )}
            {spec.synapseRings >= 2 && (
              <mesh ref={ring2Ref} rotation={[-Math.PI * 0.32, Math.PI * 0.22, 0]}>
                <torusGeometry args={[0.89, 0.016, 14, 64]} />
                <meshBasicMaterial
                  color={spec.stage === 7 ? '#fde047' : '#e879f9'}
                  transparent
                  opacity={Math.min(1, spec.auraOpacity + 0.22)}
                  toneMapped={false}
                />
              </mesh>
            )}
            {spec.synapseRings >= 3 && (
              <mesh ref={ring3Ref} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.58, 0]}>
                <torusGeometry args={[0.45, 0.024, 14, 56]} />
                <meshBasicMaterial color="#fef08a" transparent opacity={0.92} toneMapped={false} />
              </mesh>
            )}
            {spec.synapseRings >= 4 && (
              <group ref={orbsRef}>
                {[0, 1, 2, 3, 4].map((i) => {
                  const a = (i / 5) * Math.PI * 2;
                  return (
                    <mesh key={i} position={[Math.cos(a) * 0.94, 0.25 + (i % 2) * 0.22, Math.sin(a) * 0.94]}>
                      <sphereGeometry args={[0.055, 16, 14]} />
                      <meshBasicMaterial color={i % 2 === 0 ? '#fef08a' : '#7dd3fc'} toneMapped={false} />
                    </mesh>
                  );
                })}
              </group>
            )}

            {/* Shimmering Golden Special Boost Force-Field Aura! */}
            {isSpecialActive && (
              <mesh ref={specialAuraRef}>
                <torusKnotGeometry args={[0.78, 0.032, 84, 12, 2, 3]} />
                <meshBasicMaterial color="#fef08a" transparent opacity={0.78} toneMapped={false} />
              </mesh>
            )}

            {/* Radiant Self-Glow Lighting Nearby Folds (Stages 4-7 & Special Boost) */}
            {(spec.stage >= 4 || isSpecialActive) && (
              <pointLight
                color={isSpecialActive ? '#fde047' : spec.stage === 7 ? '#fbbf24' : spec.stage === 6 ? '#38bdf8' : '#f472b6'}
                intensity={isSpecialActive ? 5.5 : 1.0 + (spec.stage - 3) * 0.85}
                distance={isSpecialActive ? 7.5 : 5.2}
              />
            )}
          </group>

          {/* === ARTICULATED RUNNING ARMS === */}
          {([-1, 1] as const).map((side) => (
            <group
              key={`arm-${side}`}
              ref={side === -1 ? leftArmRef : rightArmRef}
              position={[side * (0.28 + spec.scale * 0.26), brainCenterOffset - 0.14 * spec.scale, 0]}
            >
              <mesh position={[0, -0.14, 0]} castShadow>
                <capsuleGeometry args={[0.056, 0.22, 12, 18]} />
                <meshStandardMaterial color="#b48090" roughness={0.44} />
              </mesh>
              <mesh position={[0, -0.29, -0.02]} castShadow>
                <sphereGeometry args={[0.074, 18, 16]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.32} />
              </mesh>
            </group>
          ))}

          {/* === ARTICULATED RUNNING LEGS & DETAILED NIKE SNEAKERS === */}
          {([-1, 1] as const).map((side) => (
            <group
              key={`leg-${side}`}
              ref={side === -1 ? leftLegRef : rightLegRef}
              position={[side * (0.14 + spec.scale * 0.08), legLength, 0]}
            >
              <mesh position={[0, -legLength * 0.45, 0]} castShadow>
                <capsuleGeometry args={[0.068, legLength * 0.55, 12, 18]} />
                <meshStandardMaterial color="#9c6a7a" roughness={0.46} />
              </mesh>
              {/* High-Detail Nike Air Sneaker facing -Z forward! */}
              <group position={[0, -legLength + 0.062, -0.045]}>
                <NikeSneaker primaryColor={shoePrimary} accentColor={shoeAccent} />
              </group>
            </group>
          ))}
        </group>
      </group>

      {/* Grounded radial contact shadow flush on the floor */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0]} renderOrder={1}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>
    </>
  );
}
