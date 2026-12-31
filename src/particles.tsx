import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from './store';

export interface ParticleBurstEvent {
  x: number;
  y: number;
  z: number;
  color: string;
  count: number;
  speed: number;
  size: number;
  glitter?: boolean;
}

const MAX_PARTICLES = 360;
const GLITTER_PALETTE = [
  '#fef08a', // Gold
  '#fde047', // Bright Gold
  '#f472b6', // Hot Pink
  '#38bdf8', // Sky Cyan
  '#e879f9', // Neon Violet
  '#34d399', // Emerald
  '#ffffff', // White Sparkle
];

interface ParticleSlot {
  active: boolean;
  glitter: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  scale: number;
  color: THREE.Color;
}

const pendingBursts: ParticleBurstEvent[] = [];

export function emitParticleBurst(event: ParticleBurstEvent) {
  if (pendingBursts.length > 24) pendingBursts.shift();
  pendingBursts.push(event);
}

/**
 * Emits shimmering multicolored purpurina glitter flakes that flutter & twinkle slowly in the air!
 */
export function emitGlitterBurst(x: number, y: number, z: number, count = 34) {
  emitParticleBurst({
    x,
    y,
    z,
    color: '#fef08a',
    count,
    speed: 6.4,
    size: 1.35,
    glitter: true,
  });
}

export function clearParticleQueue() {
  pendingBursts.length = 0;
}

const _dummy = new THREE.Object3D();

export function ParticleSystem() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const slots = useMemo<ParticleSlot[]>(() => {
    return Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      glitter: false,
      life: 0,
      maxLife: 0.6,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spinX: 0,
      spinY: 0,
      spinZ: 0,
      scale: 0,
      color: new THREE.Color('#ffffff'),
    }));
  }, []);
  const cursor = useRef(0);

  // Thin diamond glitter flake geometry catches twinkling rotations beautifully!
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.11, 0), []);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        toneMapped: false,
      }),
    []
  );

  useFrame((state, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const game = useGameStore.getState();
    const delta = Math.min(rawDelta, 0.05) * game.timeScale;
    const now = state.clock.elapsedTime;

    while (pendingBursts.length > 0) {
      const burst = pendingBursts.shift()!;
      const isGlitter = Boolean(burst.glitter);
      const baseColor = new THREE.Color(burst.color);

      for (let i = 0; i < burst.count; i++) {
        const idx = cursor.current;
        const slot = slots[idx];
        cursor.current = (cursor.current + 1) % MAX_PARTICLES;

        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * (isGlitter ? 0.92 : 0.72);
        const spd = burst.speed * (0.35 + Math.random() * 0.95);

        slot.active = true;
        slot.glitter = isGlitter;
        slot.life = 0;
        slot.maxLife = isGlitter ? 1.05 + Math.random() * 0.85 : 0.42 + Math.random() * 0.36;
        slot.x = burst.x + (Math.random() - 0.5) * (isGlitter ? 0.75 : 0.22);
        slot.y = burst.y + (Math.random() - 0.5) * (isGlitter ? 0.75 : 0.22);
        slot.z = burst.z + (Math.random() - 0.5) * (isGlitter ? 0.55 : 0.22);
        slot.vx = Math.cos(theta) * Math.sin(phi) * spd;
        slot.vy = Math.abs(Math.cos(phi)) * spd * (isGlitter ? 0.95 : 1.15) + (isGlitter ? 2.2 : 1.4);
        slot.vz = Math.sin(theta) * Math.sin(phi) * spd * (isGlitter ? 0.65 : 1.0);
        slot.spinX = (Math.random() - 0.5) * 18;
        slot.spinY = (Math.random() - 0.5) * 18;
        slot.spinZ = (Math.random() - 0.5) * 18;
        slot.scale = burst.size * (0.55 + Math.random() * 0.85);

        if (isGlitter) {
          slot.color.set(GLITTER_PALETTE[Math.floor(Math.random() * GLITTER_PALETTE.length)]);
        } else {
          slot.color.copy(baseColor);
        }
        mesh.setColorAt(idx, slot.color);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = slots[i];
      if (!s.active) {
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      s.life += delta;
      if (s.life >= s.maxLife) {
        s.active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      if (s.glitter) {
        // Soft fluttering air drag & gentle floating fall like real purpurina!
        s.vx *= 1 - delta * 1.9;
        s.vz *= 1 - delta * 1.6;
        s.vy -= 4.2 * delta;
        s.x += (s.vx + Math.sin(now * 6 + i) * 0.6) * delta;
        s.y += s.vy * delta;
        s.z += s.vz * delta;
      } else {
        s.vy -= 14 * delta;
        s.x += s.vx * delta;
        s.y += s.vy * delta;
        s.z += s.vz * delta;
      }

      const lifeRatio = 1 - s.life / s.maxLife;
      const twinkle = s.glitter ? 0.45 + 0.55 * Math.abs(Math.sin(now * 22 + i * 1.7)) : 1;
      const sc = s.scale * lifeRatio * twinkle;

      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(s.life * s.spinX, s.life * s.spinY, s.life * s.spinZ);
      if (s.glitter) {
        _dummy.scale.set(Math.max(0.001, sc * 1.25), Math.max(0.001, sc * 0.28), Math.max(0.001, sc));
      } else {
        _dummy.scale.setScalar(Math.max(0.001, sc));
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={meshRef} args={[geo, mat, MAX_PARTICLES]} frustumCulled={false} />;
}
