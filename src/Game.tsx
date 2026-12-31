import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Player } from './Player';
import { Environment } from './Environment';
import { ObstacleManager } from './ObstacleManager';
import { clearParticleQueue, ParticleSystem } from './particles';
import { FlyingCameos } from './FlyingCameos';
import { useGameStore } from './store';
import { createInitialPlayerState } from './types';

export function Game() {
  const isPlaying = useGameStore((s) => s.isPlaying);
  const isGameOver = useGameStore((s) => s.isGameOver);
  const hitFlash = useGameStore((s) => s.hitFlash);

  const playerStateRef = useRef(createInitialPlayerState());
  const shakeTimerRef = useRef(0);
  const lastHitFlashRef = useRef(0);
  const lookTargetRef = useRef(new THREE.Vector3(0, 1.4, -12));

  const { gl, scene, camera } = useThree();

  // Mandatory zero-dependency studio PMREM reflection environment for gold, glass, brass & brain clearcoat
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();
    return () => {
      envRT.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  // Clear particle queue on new game start
  useEffect(() => {
    if (isPlaying) {
      clearParticleQueue();
    }
  }, [isPlaying]);

  // Subtle camera shake trigger on obstacle/life hit
  useEffect(() => {
    if (hitFlash > lastHitFlashRef.current) {
      shakeTimerRef.current = 0.28;
    }
    lastHitFlashRef.current = hitFlash;
  }, [hitFlash]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const game = useGameStore.getState();

    if (game.isPlaying && !game.isGameOver && !game.isPaused) {
      game.updateDistance(delta);
    }

    const perspCam = camera as THREE.PerspectiveCamera;

    if (!game.isPlaying || game.isGameOver) {
      // Hero showcase camera framing the animated brain inside the sunlit grand library
      const t = state.clock.elapsedTime;
      const targetX = Math.sin(t * 0.35) * 1.15;
      const targetY = 2.05 + Math.sin(t * 0.5) * 0.14;
      perspCam.position.x = THREE.MathUtils.damp(perspCam.position.x, targetX, 3.2, delta);
      perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, targetY, 3.2, delta);
      perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, 5.4, 3.2, delta);
      lookTargetRef.current.set(0, 1.05, -2.5);
      perspCam.lookAt(lookTargetRef.current);
      if (Math.abs(perspCam.fov - 56) > 0.05) {
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, 56, 4, delta);
        perspCam.updateProjectionMatrix();
      }
      return;
    }

    // Active third-person endless-runner chase camera (Temple Run / Subway Surfers readability!)
    const p = playerStateRef.current;
    const desiredX = p.x * 0.56;
    const desiredY = 3.55 + p.y * 0.28;
    const desiredZ = 6.9;

    let shakeX = 0;
    let shakeY = 0;
    if (shakeTimerRef.current > 0) {
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - delta);
      const amp = shakeTimerRef.current * 0.9;
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }

    perspCam.position.x = THREE.MathUtils.damp(perspCam.position.x, desiredX, 8.5, delta) + shakeX;
    perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, desiredY, 7.5, delta) + shakeY;
    perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, desiredZ, 7.5, delta);

    // Subtle dynamic FOV kick as speed ramps up (+ extra rush during Special Boost!)
    const targetFov = 58 + Math.max(0, (game.speed - 18) * 0.36) + (game.isSpecialActive ? 6 : 0);
    if (Math.abs(perspCam.fov - targetFov) > 0.05) {
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 5, delta);
      perspCam.updateProjectionMatrix();
    }

    lookTargetRef.current.x = THREE.MathUtils.damp(lookTargetRef.current.x, p.x * 0.38, 10, delta);
    lookTargetRef.current.y = THREE.MathUtils.damp(lookTargetRef.current.y, 1.35 + p.y * 0.16, 8, delta);
    lookTargetRef.current.z = -14;
    perspCam.lookAt(lookTargetRef.current);
  });

  return (
    <>
      {/* === BRIGHT, BALANCED WARM/COOL CINEMATIC LIGHTING RIG === */}
      {/* Warm/cool hemisphere fill so shadows stay rich and readable (never pitch black!) */}
      <hemisphereLight args={['#fff4dc', '#3d2c42', 1.15]} />
      <ambientLight intensity={0.38} color="#f5e6d3" />

      {/* Main Key Light positioned high & forward-right casting crisp soft shadows */}
      <directionalLight
        position={[9, 18, 14]}
        intensity={2.4}
        color="#fff2d6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={72}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={16}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />

      {/* Strong Forward Visibility Fill Light illuminating upcoming obstacles & floor detail clearly! */}
      <directionalLight position={[-6, 11, 22]} intensity={1.15} color="#dbeafe" />

      {/* Cool Rear Rim Light separating character silhouette & brain folds from bookshelves */}
      <directionalLight position={[0, 8, -28]} intensity={1.05} color="#f0abfc" />

      {/* Track corridor forward lamps illuminating distant obstacles ahead */}
      <pointLight position={[0, 5.2, -16]} intensity={22} distance={34} decay={2} color="#fde68a" />
      <pointLight position={[0, 5.6, -38]} intensity={28} distance={40} decay={2} color="#fef08a" />
      <pointLight position={[0, 5.8, -60]} intensity={24} distance={42} decay={2} color="#f5d0fe" />

      {/* Grand Library Environment + Detailed PBR Floor */}
      <Environment />

      {/* Iconic Flying Cameos soaring across the upper library corridor */}
      <FlyingCameos />

      {/* Hero Character: preview jog on Start/GameOver, full playable runner during gameplay */}
      {isPlaying && !isGameOver ? (
        <>
          <Player playerStateRef={playerStateRef} />
          <ObstacleManager playerStateRef={playerStateRef} />
        </>
      ) : (
        <Player playerStateRef={playerStateRef} previewMode />
      )}

      {/* Pooled 3D Particle Bursts */}
      <ParticleSystem />
    </>
  );
}
