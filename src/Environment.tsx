import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from './store';
import { getTrackBendOffset, getTrackTangentPitch, getTrackTangentYaw } from './trackCurve';
import {
  createBokehGlowTexture,
  createBookshelfTexture,
  createMahoganyTexture,
  createTrackTextures,
} from './textures';

const BAY_LENGTH = 10;
const BAY_COUNT = 10;
const TOTAL_CORRIDOR = BAY_LENGTH * BAY_COUNT; // 100m loop
const DUST_COUNT = 95;
const BOOK_3D_PER_SIDE = 9;

const TRACK_LENGTH = 110;
const TRACK_SEGS_Z = 36;
const CURB_LEN_SEGS = 36;

const _dummy = new THREE.Object3D();

/**
 * Helper to bend a BoxGeometry or PlaneGeometry along the shared quadratic curve & slope.
 * Stores original vertex positions once on userData so bending is fast and drift-free!
 */
function bendGeometryInWorldSpace(geo: THREE.BufferGeometry, worldOffsetX: number, worldOffsetY: number, worldCenterZ: number) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let orig = geo.userData.origPositions as Float32Array | undefined;
  if (!orig) {
    orig = new Float32Array(pos.array as Float32Array);
    geo.userData.origPositions = orig;
  }

  for (let i = 0; i < pos.count; i++) {
    const ox = orig[i * 3];
    const oy = orig[i * 3 + 1];
    const oz = orig[i * 3 + 2];
    const wz = oz + worldCenterZ;
    const { dx, dy } = getTrackBendOffset(wz);
    pos.setXYZ(i, ox + dx, oy + dy, oz);
  }
  pos.needsUpdate = true;
  // Suppress unused param lint
  void worldOffsetX;
  void worldOffsetY;
}

export function Environment() {
  const { gl } = useThree();
  const maxAniso = useMemo(() => Math.min(16, gl.capabilities.getMaxAnisotropy()), [gl]);

  const trackTextures = useMemo(() => createTrackTextures(maxAniso), [maxAniso]);
  const woodTextures = useMemo(() => createMahoganyTexture(maxAniso), [maxAniso]);
  const nearShelfTex = useMemo(() => createBookshelfTexture(1.5, 101, maxAniso), [maxAniso]);
  const midShelfTex = useMemo(() => createBookshelfTexture(5.5, 207, maxAniso), [maxAniso]);
  const farBlurShelfTex = useMemo(() => createBookshelfTexture(11, 319, maxAniso), [maxAniso]);
  const bokehTex = useMemo(() => createBokehGlowTexture(), []);

  // Subdivided geometries that smoothly bend into right/left turns and up/down hills!
  const trackGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(7.8, TRACK_LENGTH, 2, TRACK_SEGS_Z);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const subFloorGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(34, 120, 2, 28);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);

  const curbGeo = useMemo(() => new THREE.BoxGeometry(0.48, 0.34, TRACK_LENGTH, 1, 1, CURB_LEN_SEGS), []);
  const brassRailGeo = useMemo(() => new THREE.BoxGeometry(0.14, 0.045, TRACK_LENGTH, 1, 1, CURB_LEN_SEGS), []);
  const ledStripGeo = useMemo(() => new THREE.BoxGeometry(0.03, 0.04, TRACK_LENGTH, 1, 1, CURB_LEN_SEGS), []);

  useEffect(() => {
    return () => {
      trackTextures.dispose();
      woodTextures.dispose();
      nearShelfTex.dispose();
      midShelfTex.dispose();
      farBlurShelfTex.dispose();
      bokehTex.dispose();
      trackGeo.dispose();
      subFloorGeo.dispose();
      curbGeo.dispose();
      brassRailGeo.dispose();
      ledStripGeo.dispose();
    };
  }, [trackTextures, woodTextures, nearShelfTex, midShelfTex, farBlurShelfTex, bokehTex, trackGeo, subFloorGeo, curbGeo, brassRailGeo, ledStripGeo]);

  const bayRefs = useRef<(THREE.Group | null)[]>([]);
  const bayZRef = useRef<number[]>(Array.from({ length: BAY_COUNT }, (_, i) => 15 - i * BAY_LENGTH));
  const rotundaRef = useRef<THREE.Group>(null);
  const leftFarRef = useRef<THREE.Mesh>(null);
  const rightFarRef = useRef<THREE.Mesh>(null);
  const scrollOffsetRef = useRef(0);
  const dustRef = useRef<THREE.InstancedMesh>(null);

  // Precomputed floating dust motes / golden knowledge particles
  const dustData = useMemo(() => {
    return Array.from({ length: DUST_COUNT }, (_, i) => {
      const fx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      return {
        x: fx * 11.4 - 5.7,
        y: 0.7 + ((i * 0.37) % 1) * 6.5,
        z: -((i * 1.13) % 85) + 10,
        phase: i * 0.73,
        speedMult: 0.75 + ((i * 0.19) % 0.65),
        scale: 0.045 + ((i * 0.07) % 0.065),
      };
    });
  }, []);

  // Precomputed 3D protruding books along shelf panels for rich parallax relief
  const book3DOffsets = useMemo(() => {
    const arr: { y: number; z: number; h: number; w: number; d: number; color: string }[] = [];
    const palette = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#4c1d95', '#9a3412', '#155e75', '#854d0e'];
    for (let i = 0; i < BOOK_3D_PER_SIDE; i++) {
      const shelfIdx = i % 3;
      arr.push({
        y: 1.55 + shelfIdx * 2.15,
        z: -3.2 + i * 0.8,
        h: 0.65 + (i % 3) * 0.12,
        w: 0.14 + (i % 2) * 0.05,
        d: 0.34,
        color: palette[i % palette.length],
      });
    }
    return arr;
  }, []);

  // Background distant out-of-focus bokeh orbs (depth-of-field ambiance)
  const bokehOrbs = useMemo(
    () => [
      { pos: [-11.5, 4.2, -52], scale: 7.5, color: '#fbbf24', opacity: 0.24 },
      { pos: [12.0, 5.4, -58], scale: 8.5, color: '#f59e0b', opacity: 0.22 },
      { pos: [-6.5, 7.6, -64], scale: 9.0, color: '#e9d5ff', opacity: 0.16 },
      { pos: [7.2, 6.8, -66], scale: 9.5, color: '#fde68a', opacity: 0.18 },
      { pos: [0, 5.2, -74], scale: 14.0, color: '#f59e0b', opacity: 0.16 },
      { pos: [-15, 2.8, -44], scale: 6.5, color: '#fcd34d', opacity: 0.18 },
      { pos: [15.5, 3.1, -46], scale: 6.8, color: '#f472b6', opacity: 0.13 },
    ],
    []
  );

  // Subtle decorative library geometry (shared across bays)
  const pillarGeo = useMemo(() => new THREE.BoxGeometry(0.68, 9.2, 0.72), []);
  const dustGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const dustMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: bokehTex,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [bokehTex]
  );

  useEffect(() => {
    return () => {
      pillarGeo.dispose();
      dustGeo.dispose();
      dustMat.dispose();
    };
  }, [pillarGeo, dustGeo, dustMat]);

  useFrame((state, rawDelta) => {
    const rawClamped = Math.min(rawDelta, 0.05);
    const { isPlaying, isGameOver, isPaused, speed, timeScale } = useGameStore.getState();
    const delta = rawClamped * timeScale;
    const activeSpeed = isPlaying && !isGameOver && !isPaused ? speed : isGameOver ? 0 : 2.8;

    // 1. Dynamically bend track floor, sub-floor & curbs along current curve/slope!
    bendGeometryInWorldSpace(trackGeo, 0, 0, -40);
    bendGeometryInWorldSpace(subFloorGeo, 0, -0.22, -40);
    bendGeometryInWorldSpace(curbGeo, 0, 0.14, -40);
    bendGeometryInWorldSpace(brassRailGeo, 0, 0.325, -40);
    bendGeometryInWorldSpace(ledStripGeo, 0, 0.12, -40);

    // 2. Scroll floor PBR texture seamlessly in world space
    const uvDelta = (activeSpeed * delta) / (TRACK_LENGTH / 16);
    scrollOffsetRef.current = (scrollOffsetRef.current + uvDelta) % 1;
    trackTextures.map.offset.y = scrollOffsetRef.current;
    trackTextures.bumpMap.offset.y = scrollOffsetRef.current;
    trackTextures.roughnessMap.offset.y = scrollOffsetRef.current;

    // 3. Scroll library corridor bays seamlessly & curve/tilt them to match the track!
    for (let i = 0; i < BAY_COUNT; i++) {
      const bay = bayRefs.current[i];
      if (!bay) continue;
      let bz = bayZRef.current[i] + activeSpeed * delta;
      if (bz > 18) {
        bz -= TOTAL_CORRIDOR;
      }
      bayZRef.current[i] = bz;
      const { dx, dy } = getTrackBendOffset(bz);
      bay.position.set(dx, dy, bz);
      bay.rotation.set(getTrackTangentPitch(bz), getTrackTangentYaw(bz), 0);
    }

    // 4. Keep distant rotunda backdrop anchored to the curve horizon
    if (rotundaRef.current) {
      const { dx, dy } = getTrackBendOffset(-86);
      rotundaRef.current.position.set(dx * 0.78, 4.8 + dy * 0.65, -86);
    }
    if (leftFarRef.current) {
      const { dx, dy } = getTrackBendOffset(-62);
      leftFarRef.current.position.set(-12.5 + dx * 0.85, 4.8 + dy * 0.7, -62);
    }
    if (rightFarRef.current) {
      const { dx, dy } = getTrackBendOffset(-62);
      rightFarRef.current.position.set(12.5 + dx * 0.85, 4.8 + dy * 0.7, -62);
    }

    // 5. Update drifting golden knowledge dust motes along the curved corridor
    const dustMesh = dustRef.current;
    if (dustMesh) {
      const t = state.clock.elapsedTime;
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = dustData[i];
        d.z += activeSpeed * delta * d.speedMult;
        if (d.z > 14) {
          d.z = -78 - Math.random() * 8;
        }
        const { dx, dy } = getTrackBendOffset(d.z);
        const bobY = d.y + dy + Math.sin(t * 1.4 + d.phase) * 0.25;
        const bobX = d.x + dx + Math.cos(t * 0.9 + d.phase) * 0.14;
        _dummy.position.set(bobX, bobY, d.z);
        _dummy.rotation.set(0, 0, t * 0.2 + d.phase);
        _dummy.scale.setScalar(d.scale);
        _dummy.updateMatrix();
        dustMesh.setMatrixAt(i, _dummy.matrix);
      }
      dustMesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Warm-plum atmospheric horizon color & depth fog (far enough for crisp forward obstacle visibility!) */}
      <color attach="background" args={['#241a2b']} />
      <fog attach="fog" args={['#241a2b', 30, 96]} />

      {/* =================== ULTRA-DETAILED CURVING RUNNER FLOOR =================== */}
      <mesh geometry={trackGeo} position={[0, 0, -40]} receiveShadow>
        <meshStandardMaterial
          map={trackTextures.map}
          bumpMap={trackTextures.bumpMap}
          bumpScale={0.055}
          roughnessMap={trackTextures.roughnessMap}
          roughness={0.85}
          metalness={0.18}
          envMapIntensity={1.1}
        />
      </mesh>

      {/* Outer dark walnut library hall sub-floor extending past the raised track */}
      <mesh geometry={subFloorGeo} position={[0, -0.22, -40]} receiveShadow>
        <meshStandardMaterial color="#1b120e" roughness={0.78} metalness={0.1} />
      </mesh>

      {/* Raised continuous curving mahogany-and-brass track curbs flanking the playable corridor */}
      {[-3.95, 3.95].map((cx, idx) => (
        <group key={idx} position={[cx, 0, -40]}>
          <mesh geometry={curbGeo} position={[0, 0.14, 0]} receiveShadow castShadow>
            <meshStandardMaterial map={woodTextures.map} bumpMap={woodTextures.bumpMap} bumpScale={0.02} roughness={0.48} metalness={0.15} />
          </mesh>
          {/* Gleaming brass top rail */}
          <mesh geometry={brassRailGeo} position={[0, 0.325, 0]}>
            <meshStandardMaterial color="#d4af37" roughness={0.24} metalness={0.9} />
          </mesh>
          {/* Subtle inner warm runway LED strip along curb edge for crisp track boundaries */}
          <mesh geometry={ledStripGeo} position={[idx === 0 ? 0.25 : -0.25, 0.12, 0]}>
            <meshBasicMaterial color="#fcd34d" transparent opacity={0.55} />
          </mesh>
        </group>
      ))}

      {/* =================== ENDLESS GRAND LIBRARY BAYS =================== */}
      {Array.from({ length: BAY_COUNT }, (_, i) => {
        const initialZ = 15 - i * BAY_LENGTH;
        const hasGlobe = i % 3 === 0;
        const hasBookStack = i % 2 === 1;
        return (
          <group
            key={i}
            ref={(el) => {
              bayRefs.current[i] = el;
            }}
            position={[0, 0, initialZ]}
          >
            {/* Left & Right towering bookshelves */}
            {([-1, 1] as const).map((side) => {
              const xWall = side * 7.2;
              return (
                <group key={side}>
                  {/* Main recessed bookshelf wall panel (softly blurred texture for shallow-DOF feel) */}
                  <mesh
                    position={[xWall, 4.4, 0]}
                    rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
                  >
                    <planeGeometry args={[BAY_LENGTH, 8.8]} />
                    <meshStandardMaterial
                      map={i % 2 === 0 ? nearShelfTex : midShelfTex}
                      roughness={0.78}
                      metalness={0.05}
                    />
                  </mesh>

                  {/* Lower mahogany wainscot dado base */}
                  <mesh position={[xWall - side * 0.25, 0.45, 0]}>
                    <boxGeometry args={[0.55, 1.0, BAY_LENGTH]} />
                    <meshStandardMaterial map={woodTextures.map} roughness={0.52} metalness={0.12} />
                  </mesh>

                  {/* Upper carved crown molding */}
                  <mesh position={[xWall - side * 0.45, 8.85, 0]}>
                    <boxGeometry args={[0.95, 0.55, BAY_LENGTH]} />
                    <meshStandardMaterial map={woodTextures.map} roughness={0.48} metalness={0.15} />
                  </mesh>

                  {/* Vertical wooden pilaster column framing each bay */}
                  <mesh
                    geometry={pillarGeo}
                    position={[side * 6.55, 4.5, -BAY_LENGTH * 0.5]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial map={woodTextures.map} bumpMap={woodTextures.bumpMap} bumpScale={0.025} roughness={0.45} metalness={0.12} />
                  </mesh>

                  {/* Brass pilaster capital ring */}
                  <mesh position={[side * 6.52, 8.35, -BAY_LENGTH * 0.5]}>
                    <boxGeometry args={[0.84, 0.24, 0.88]} />
                    <meshStandardMaterial color="#d4af37" roughness={0.25} metalness={0.88} />
                  </mesh>

                  {/* Mid-height brass gallery rail */}
                  <mesh position={[side * 6.45, 4.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.045, 0.045, BAY_LENGTH, 8]} />
                    <meshStandardMaterial color="#c9a24b" roughness={0.28} metalness={0.88} />
                  </mesh>

                  {/* Warm glowing brass wall sconce lamp (no expensive extra pointLight per bay — crisp emissive + halo!) */}
                  <group position={[side * 6.08, 3.65, -BAY_LENGTH * 0.5]}>
                    <mesh>
                      <boxGeometry args={[0.28, 0.14, 0.24]} />
                      <meshStandardMaterial color="#b4832b" roughness={0.26} metalness={0.9} />
                    </mesh>
                    <mesh position={[-side * 0.12, 0.2, 0]}>
                      <cylinderGeometry args={[0.14, 0.09, 0.28, 12]} />
                      <meshStandardMaterial
                        color="#fef3c7"
                        emissive="#fbbf24"
                        emissiveIntensity={2.0}
                        toneMapped={false}
                      />
                    </mesh>
                    <sprite position={[-side * 0.18, 0.22, 0]} scale={[2.6, 2.6, 1]}>
                      <spriteMaterial
                        map={bokehTex}
                        color="#fde68a"
                        transparent
                        opacity={0.34}
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                      />
                    </sprite>
                  </group>

                  {/* Low track-edge brass guide lantern posts for crisp forward rhythm */}
                  <group position={[side * 4.18, 0.35, -2.5]}>
                    <mesh position={[0, 0.32, 0]}>
                      <cylinderGeometry args={[0.045, 0.065, 0.64, 8]} />
                      <meshStandardMaterial color="#3f2818" roughness={0.4} metalness={0.55} />
                    </mesh>
                    <mesh position={[0, 0.68, 0]}>
                      <octahedronGeometry args={[0.1, 0]} />
                      <meshBasicMaterial color="#fde68a" toneMapped={false} />
                    </mesh>
                  </group>

                  {/* Protruding 3D shelf books for parallax realism */}
                  {book3DOffsets.map((b, bi) => (
                    <mesh
                      key={bi}
                      position={[side * 6.85, b.y, b.z]}
                      rotation={[bi % 5 === 0 ? 0.08 : 0, 0, 0]}
                    >
                      <boxGeometry args={[b.d, b.h, b.w]} />
                      <meshStandardMaterial color={b.color} roughness={0.68} />
                    </mesh>
                  ))}

                  {/* Decorative library globe pedestal (outside playable lanes!) */}
                  {hasGlobe && side === -1 && (
                    <group position={[-5.15, 0, 0]}>
                      <mesh position={[0, 0.55, 0]} castShadow>
                        <cylinderGeometry args={[0.32, 0.38, 1.1, 28]} />
                        <meshStandardMaterial color="#3f2616" roughness={0.5} />
                      </mesh>
                      <mesh position={[0, 1.48, 0]}>
                        <sphereGeometry args={[0.38, 32, 26]} />
                        <meshStandardMaterial color="#2f6f8f" roughness={0.42} metalness={0.18} />
                      </mesh>
                      <mesh position={[0, 1.48, 0]} rotation={[0.4, 0, 0.35]}>
                        <torusGeometry args={[0.44, 0.028, 16, 48]} />
                        <meshStandardMaterial color="#d4af37" roughness={0.22} metalness={0.92} />
                      </mesh>
                    </group>
                  )}

                  {/* Decorative stack of giant leather knowledge tomes */}
                  {hasBookStack && side === 1 && (
                    <group position={[5.2, 0, 1.2]}>
                      <mesh position={[0, 0.14, 0]} rotation={[0, 0.2, 0]} castShadow>
                        <boxGeometry args={[0.92, 0.28, 0.68]} />
                        <meshStandardMaterial color="#7f1d1d" roughness={0.6} />
                      </mesh>
                      <mesh position={[0.04, 0.38, -0.04]} rotation={[0, -0.35, 0]} castShadow>
                        <boxGeometry args={[0.78, 0.2, 0.58]} />
                        <meshStandardMaterial color="#1e3a8a" roughness={0.55} />
                      </mesh>
                      <mesh position={[-0.02, 0.56, 0.02]} rotation={[0, 0.12, 0]} castShadow>
                        <boxGeometry args={[0.62, 0.16, 0.46]} />
                        <meshStandardMaterial color="#14532d" roughness={0.58} />
                      </mesh>
                    </group>
                  )}
                </group>
              );
            })}

            {/* Overhead vaulted mahogany library arch framing the corridor */}
            <mesh position={[0, 9.0, -BAY_LENGTH * 0.5]} rotation={[0, 0, 0]}>
              <torusGeometry args={[6.95, 0.36, 16, 48, Math.PI]} />
              <meshStandardMaterial map={woodTextures.map} roughness={0.5} metalness={0.18} />
            </mesh>
            {/* Thin ceiling beam ribs */}
            <mesh position={[0, 9.8, 0]}>
              <boxGeometry args={[14.8, 0.35, 0.4]} />
              <meshStandardMaterial color="#2a1911" roughness={0.6} />
            </mesh>

            {/* Subtle volumetric warm skylight sunbeams on alternating bays */}
            {i % 2 === 0 && (
              <mesh position={[1.4, 5.2, -BAY_LENGTH * 0.5]} rotation={[0, 0, -0.32]}>
                <planeGeometry args={[2.6, 12.5]} />
                <meshBasicMaterial
                  color="#fde68a"
                  transparent
                  opacity={0.045}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* =================== DISTANT BLURRED DEPTH-OF-FIELD ROTUNDA =================== */}
      {/* Multi-layered heavily blurred bookshelf backdrop creating lush cinematic bokeh */}
      <group ref={rotundaRef} position={[0, 4.8, -86]}>
        {/* Center blurred library dome wall */}
        <mesh position={[0, 0.8, 0]}>
          <planeGeometry args={[46, 22]} />
          <meshBasicMaterial map={farBlurShelfTex} color="#bca8b6" />
        </mesh>
        {/* Soft warm glow rising from the distant reading rotunda arch */}
        <sprite position={[0, -0.5, 2]} scale={[28, 16, 1]}>
          <spriteMaterial
            map={bokehTex}
            color="#f59e0b"
            transparent
            opacity={0.22}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      </group>

      {/* Secondary blurred side bookcase silhouettes for layered bokeh parallax */}
      <mesh ref={leftFarRef} position={[-12.5, 4.8, -62]} rotation={[0, 0.35, 0]}>
        <planeGeometry args={[22, 16]} />
        <meshBasicMaterial map={farBlurShelfTex} color="#8f7d91" transparent opacity={0.78} />
      </mesh>
      <mesh ref={rightFarRef} position={[12.5, 4.8, -62]} rotation={[0, -0.35, 0]}>
        <planeGeometry args={[22, 16]} />
        <meshBasicMaterial map={farBlurShelfTex} color="#8f7d91" transparent opacity={0.78} />
      </mesh>

      {/* Floating out-of-focus warm golden bokeh orbs in deep background */}
      {bokehOrbs.map((orb, idx) => (
        <sprite key={idx} position={orb.pos as [number, number, number]} scale={[orb.scale, orb.scale, 1]}>
          <spriteMaterial
            map={bokehTex}
            color={orb.color}
            transparent
            opacity={orb.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}

      {/* =================== FLOATING GOLDEN KNOWLEDGE DUST MOTES =================== */}
      <instancedMesh ref={dustRef} args={[dustGeo, dustMat, DUST_COUNT]} frustumCulled={false} />
    </group>
  );
}
