import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Player } from './Player';
import { Environment } from './Environment';
import { ObstacleManager } from './ObstacleManager';
import { clearParticleQueue, ParticleSystem } from './particles';
import { FlyingCameos } from './FlyingCameos';
import { useGameStore, BASE_SPEED } from './store';
import { createInitialPlayerState } from './types';
import { getTrackBendOffset, resetTrackBend, trackBend, updateTrackBend } from './trackCurve';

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

  // Clear particle queue & reset track curve on new game start
  useEffect(() => {
    if (isPlaying) {
      clearParticleQueue();
      resetTrackBend();
    }
  }, [isPlaying]);

  // Subtle camera shake trigger on obstacle/life hit
  useEffect(() => {
    if (hitFlash > lastHitFlashRef.current) {
      shakeTimerRef.current = 0.34;
    }
    lastHitFlashRef.current = hitFlash;
  }, [hitFlash]);

  useFrame((state, rawDelta) => {
    const rawClamped = Math.min(rawDelta, 0.05);
    const game = useGameStore.getState();
    const delta = rawClamped * game.timeScale;

    if (game.isPlaying && !game.isGameOver && !game.isPaused) {
      if (game.isCrashing) {
        game.advanceCrash(rawClamped);
      } else {
        game.updateDistance(delta);
        updateTrackBend(game.distance, delta, true);
      }
    } else if (!game.isPlaying) {
      updateTrackBend(0, rawClamped, false);
    }

    const perspCam = camera as THREE.PerspectiveCamera;

    if (!game.isPlaying || game.isGameOver) {
      // Hero showcase camera framing the animated brain inside the sunlit grand library
      const t = state.clock.elapsedTime;
      const targetX = Math.sin(t * 0.35) * 1.05;
      const targetY = 1.95 + Math.sin(t * 0.5) * 0.12;
      perspCam.position.x = THREE.MathUtils.damp(perspCam.position.x, targetX, 3.2, rawClamped);
      perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, targetY, 3.2, rawClamped);
      perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, 5.2, 3.2, rawClamped);
      perspCam.rotation.z = THREE.MathUtils.damp(perspCam.rotation.z, 0, 4, rawClamped);
      lookTargetRef.current.set(0, 1.0, -2.5);
      perspCam.lookAt(lookTargetRef.current);
      if (Math.abs(perspCam.fov - 56) > 0.05) {
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, 56, 4, rawClamped);
        perspCam.updateProjectionMatrix();
      }
      return;
    }

    const p = playerStateRef.current;

    // Dramatic slow-motion crash zoom-in camera framing the splat!
    if (game.isCrashing) {
      const k = Math.min(1, game.crashTimer / 0.8);
      const ease = 1 - Math.pow(1 - k, 3);
      let shakeX = 0;
      let shakeY = 0;
      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current = Math.max(0, shakeTimerRef.current - rawClamped);
        const amp = shakeTimerRef.current * 1.4;
        shakeX = (Math.random() - 0.5) * amp;
        shakeY = (Math.random() - 0.5) * amp;
      }

      perspCam.position.x = THREE.MathUtils.damp(perspCam.position.x, p.x + 1.25 * ease, 4.5, rawClamped) + shakeX;
      perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, Math.max(1.45, 3.4 - 1.75 * ease), 4.5, rawClamped) + shakeY;
      perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, 6.9 - 2.6 * ease, 4.5, rawClamped);
      lookTargetRef.current.x = THREE.MathUtils.damp(lookTargetRef.current.x, p.x, 6, rawClamped);
      lookTargetRef.current.y = THREE.MathUtils.damp(lookTargetRef.current.y, 0.35, 6, rawClamped);
      lookTargetRef.current.z = THREE.MathUtils.damp(lookTargetRef.current.z, -0.4, 6, rawClamped);
      perspCam.lookAt(lookTargetRef.current);
      if (Math.abs(perspCam.fov - 46) > 0.05) {
        perspCam.fov = THREE.MathUtils.damp(perspCam.fov, 46, 3.5, rawClamped);
        perspCam.updateProjectionMatrix();
      }
      return;
    }

    // Active third-person endless-runner chase camera (follows curves & slopes gently while keeping lanes crystal clear!)
    const lookAheadBend = getTrackBendOffset(-16);
    const desiredX = p.x * 0.56 - lookAheadBend.dx * 0.14;
    const desiredY = 3.5 + p.y * 0.28 - lookAheadBend.dy * 0.12;
    const desiredZ = 6.9;

    let shakeX = 0;
    let shakeY = 0;
    if (shakeTimerRef.current > 0) {
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - rawClamped);
      const amp = shakeTimerRef.current * 0.9;
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }

    perspCam.position.x = THREE.MathUtils.damp(perspCam.position.x, desiredX, 8.0, rawClamped) + shakeX;
    perspCam.position.y = THREE.MathUtils.damp(perspCam.position.y, desiredY, 7.2, rawClamped) + shakeY;
    perspCam.position.z = THREE.MathUtils.damp(perspCam.position.z, desiredZ, 7.5, rawClamped);

    // Subtle dynamic FOV kick as speed ramps up (+ extra rush during Special Boost!)
    const targetFov = 58 + Math.max(0, (game.speed - BASE_SPEED) * 0.36) + (game.isSpecialActive ? 6 : 0);
    if (Math.abs(perspCam.fov - targetFov) > 0.05) {
      perspCam.fov = THREE.MathUtils.damp(perspCam.fov, targetFov, 5, rawClamped);
      perspCam.updateProjectionMatrix();
    }

    lookTargetRef.current.x = THREE.MathUtils.damp(lookTargetRef.current.x, p.x * 0.38 + lookAheadBend.dx * 0.72, 6.5, rawClamped);
    lookTargetRef.current.y = THREE.MathUtils.damp(lookTargetRef.current.y, 1.32 + p.y * 0.16 + lookAheadBend.dy * 0.68, 6.0, rawClamped);
    lookTargetRef.current.z = -14;
    perspCam.lookAt(lookTargetRef.current);
    // Subtle Dutch-angle banking feeling the turn!
    perspCam.rotation.z += -trackBend.curveX * 14;
  });

  return (
    <>
      {/* === BRIGHT, BALANCED WARM/COOL CINEMATIC LIGHTING RIG === */}
      {/* Warm/cool hemisphere fill so shadows stay rich and readable (never pitch black!) */}
      <hemisphereLight args={['#fff4dc', '#3d2c42', 1.18]} />
      <ambientLight intensity={0.4} color="#f5e6d3" />

      {/* Main Key Light positioned high & forward-right casting crisp soft shadows */}
      <directionalLight
        position={[9, 18, 14]}
        intensity={2.35}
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
      <directionalLight position={[-6, 11, 22]} intensity={1.18} color="#dbeafe" />

      {/* Cool Rear Rim Light separating character silhouette & brain folds from bookshelves */}
      <directionalLight position={[0, 8, -28]} intensity={1.0} color="#f0abfc" />

      {/* Track corridor forward lamps illuminating distant obstacles ahead */}
      <pointLight position={[0, 5.2, -16]} intensity={20} distance={34} decay={2} color="#fde68a" />
      <pointLight position={[0, 5.6, -38]} intensity={26} distance={40} decay={2} color="#fef08a" />
      <pointLight position={[0, 5.8, -60]} intensity={22} distance={42} decay={2} color="#f5d0fe" />

      {/* Grand Library Environment + Detailed PBR Curving Floor */}
      <Environment />

      {/* Iconic Interactive Flying Cameos swooping close around the brain! */}
      <FlyingCameos playerStateRef={playerStateRef} />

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
