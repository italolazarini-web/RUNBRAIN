import React, { useEffect, useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import {
  Brain,
  Heart,
  Clock,
  BookOpen,
  Droplet,
  Dumbbell,
  Pizza,
  Candy,
  Tv,
  Timer,
  Coins,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Plus,
} from 'lucide-react';
import {
  useGameStore,
  MAX_STAGE,
  STAGE_LABELS,
  STAGE_THRESHOLDS,
  getStageRange,
} from './store';
import { Game } from './Game';
import { useTouchControls } from './useTouchControls';
import { soundEngine } from './audio';

export default function App() {
  const {
    isPlaying,
    isGameOver,
    isPaused,
    score,
    bestScore,
    lives,
    maxLives,
    coins,
    totalCoinsCollected,
    lifeCost,
    distance,
    stage,
    highestStage,
    muted,
    isCrashing,
    hitFlash,
    specialCharge,
    isSpecialActive,
    specialTimeLeft,
    feedback,
    stageEvent,
    startGame,
    togglePause,
    toggleMute,
    buyLife,
  } = useGameStore();

  const [visibleFeedback, setVisibleFeedback] = useState(feedback);
  const [visibleStageEvent, setVisibleStageEvent] = useState(stageEvent);
  const [webglLost, setWebglLost] = useState(false);

  useTouchControls();

  // Keep sound engine mute state synced
  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  // Global utility shortcuts: P/Esc pause, M mute, B buy extra life
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const state = useGameStore.getState();
      if (e.key === 'm' || e.key === 'M') {
        state.toggleMute();
        return;
      }
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && state.isPlaying && !state.isGameOver) {
        state.togglePause();
        return;
      }
      if ((e.key === 'b' || e.key === 'B') && state.isPlaying && !state.isGameOver) {
        const bought = state.buyLife();
        if (bought) soundEngine.playBuyLife();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Play game over chord when transitioning to game over
  useEffect(() => {
    if (isGameOver) {
      soundEngine.playGameOver();
    }
  }, [isGameOver]);

  // Pickup toast lifecycle
  useEffect(() => {
    if (!feedback) return;
    setVisibleFeedback(feedback);
    const t = setTimeout(() => {
      setVisibleFeedback((curr) => (curr?.id === feedback.id ? null : curr));
    }, 1150);
    return () => clearTimeout(t);
  }, [feedback]);

  // Stage evolution banner lifecycle
  useEffect(() => {
    if (!stageEvent) return;
    setVisibleStageEvent(stageEvent);
    const t = setTimeout(() => {
      setVisibleStageEvent((curr) => (curr?.id === stageEvent.id ? null : curr));
    }, 2050);
    return () => clearTimeout(t);
  }, [stageEvent]);

  const handleStart = () => {
    soundEngine.unlock();
    startGame();
  };

  const handleBuyLife = () => {
    soundEngine.unlock();
    const ok = buyLife();
    if (ok) soundEngine.playBuyLife();
  };

  const canBuyLife = coins >= lifeCost && lives < maxLives;
  const maxTrackScore = STAGE_THRESHOLDS[MAX_STAGE - 1] + 55;
  const overallEnergyPct = Math.min(100, Math.max(2, (score / maxTrackScore) * 100));
  const stageRange = getStageRange(stage);
  const stagePct = Math.min(
    100,
    Math.max(0, ((score - stageRange.min) / Math.max(1, stageRange.max - stageRange.min)) * 100)
  );

  return (
    <div className="w-full h-screen bg-[#140f19] overflow-hidden relative font-sans text-white">
      {/* Full-viewport 3D WebGL Canvas */}
      <div className="absolute inset-0">
        {webglLost ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#1c1424] text-center p-6">
            <Brain className="w-16 h-16 text-amber-400 mb-4" />
            <h2 className="font-display text-2xl font-bold mb-2">Contexto 3D interrompido</h2>
            <p className="text-stone-300 text-sm mb-4">Recarregue a página para restaurar o jogo.</p>
          </div>
        ) : (
          <Canvas
            shadows="soft"
            dpr={[1, 2]}
            camera={{ position: [0, 2.2, 5.6], fov: 56, near: 0.1, far: 140 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setWebglLost(true);
              });
              gl.domElement.addEventListener('webglcontextrestored', () => {
                setWebglLost(false);
              });
            }}
          >
            <Suspense fallback={null}>
              <Game />
            </Suspense>
          </Canvas>
        )}
      </div>

      {/* === ACTIVE GAMEPLAY HUD (Translucent dark rgba surfaces — zero backdrop-blur over WebGL) === */}
      {isPlaying && !isGameOver && (
        <>
          {/* Dramatic crimson impact tint during slow-motion crash finale */}
          {isCrashing && (
            <div
              key={`crash-${hitFlash}`}
              className="absolute inset-0 pointer-events-none z-10 bg-[radial-gradient(circle_at_center,rgba(225,29,72,0.06)_30%,rgba(190,18,60,0.48)_100%)]"
            />
          )}

          {/* Top Bar */}
          <div className="absolute top-0 left-0 w-full p-4 sm:p-5 flex justify-between items-start gap-4 pointer-events-none z-20">
            {/* Top-Left: Lives (up to 5) + Coins + Extra Life Exchange */}
            <div className="flex flex-col items-start gap-2.5">
              <div className="flex items-center gap-1.5 bg-[#16101c]/82 border border-amber-200/18 rounded-xl px-3 py-2">
                {Array.from({ length: maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-150 ${
                      i < lives
                        ? 'text-rose-500 fill-rose-500 scale-100'
                        : 'text-stone-600/70 scale-90'
                    }`}
                  />
                ))}
                <span className="ml-1.5 text-xs font-semibold text-stone-300 tabular-nums">
                  {lives}/{maxLives}
                </span>
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                <div className="flex items-center gap-1.5 bg-[#16101c]/82 border border-amber-400/25 rounded-xl px-3 py-1.5">
                  <Coins className="w-4 h-4 text-amber-400" />
                  <span className="text-sm sm:text-base font-bold text-amber-200 tabular-nums">
                    {coins}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleBuyLife}
                  disabled={!canBuyLife}
                  title={`Trocar ${lifeCost} criativos por +1 vida (atalho B)`}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    canBuyLife
                      ? 'bg-amber-400 text-[#1c1305] hover:bg-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                      : 'bg-[#16101c]/70 text-stone-400 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {lives >= maxLives ? 'Vidas máx.' : `Vida (${lifeCost})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Top-Right: CRIVOS Score, Stage & Audio/Pause */}
            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2.5 bg-[#16101c]/82 border border-pink-300/22 rounded-xl px-3.5 py-2">
                  <Brain className="w-5 h-5 sm:w-6 sm:h-6 text-pink-400" />
                  <div className="flex flex-col items-end leading-none">
                    <span className="text-xl sm:text-2xl font-extrabold text-white tabular-nums tracking-tight">
                      {score}
                    </span>
                    <span className="text-[11px] font-medium text-amber-200/80 tracking-wide">
                      CRIVOS
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pointer-events-auto">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Ativar som' : 'Silenciar'}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#16101c]/82 border border-white/12 text-stone-200 hover:text-white hover:bg-[#241a2e] transition-colors cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label={isPaused ? 'Retomar' : 'Pausar'}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#16101c]/82 border border-white/12 text-stone-200 hover:text-white hover:bg-[#241a2e] transition-colors cursor-pointer"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-200 bg-[#16101c]/75 rounded-lg px-2.5 py-1 border border-white/10">
                <span className="font-semibold text-amber-300">
                  Estágio {stage}/{MAX_STAGE}
                </span>
                <span aria-hidden="true" className="text-stone-500">·</span>
                <span className="text-stone-300">{STAGE_LABELS[stage - 1]}</span>
                <span aria-hidden="true" className="text-stone-500">·</span>
                <span className="tabular-nums text-stone-300">{Math.floor(distance)} m</span>
              </div>
            </div>
          </div>

          {/* Center Pickup Feedback Toast */}
          {visibleFeedback && (
            <div
              key={visibleFeedback.id}
              className="absolute top-[22%] left-1/2 pointer-events-none z-30 animate-pickup-toast"
            >
              <span
                className={`text-xl sm:text-2xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] whitespace-nowrap ${
                  visibleFeedback.tone === 'special'
                    ? 'text-yellow-300'
                    : visibleFeedback.tone === 'coin'
                    ? 'text-amber-300'
                    : visibleFeedback.tone === 'life'
                    ? 'text-rose-300'
                    : visibleFeedback.tone === 'positive'
                    ? 'text-emerald-300'
                    : 'text-rose-400'
                }`}
              >
                {visibleFeedback.text}
              </span>
            </div>
          )}

          {/* Stage Evolution Banner */}
          {visibleStageEvent && (
            <div
              key={visibleStageEvent.id}
              className="absolute top-[30%] left-1/2 pointer-events-none z-30 animate-stage-banner"
            >
              <div className="bg-[#1b1224]/92 border border-amber-300/45 rounded-2xl px-6 py-2.5 text-center shadow-[0_12px_36px_rgba(0,0,0,0.5)]">
                <div className="text-xs font-semibold text-amber-300 tracking-wide">
                  Evolução Neural
                </div>
                <div className="font-display text-xl sm:text-2xl font-bold text-white whitespace-nowrap">
                  Estágio {visibleStageEvent.stage}: {visibleStageEvent.label}
                </div>
              </div>
            </div>
          )}

          {/* Bottom Especial + Energy & 7-Stage Evolution Bars */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[88%] max-w-lg pointer-events-none z-20 space-y-2">
            {/* Special Boost Charge / Active Timer Bar */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-semibold mb-1 px-1">
                <span className={isSpecialActive ? 'text-yellow-300' : 'text-sky-200'}>
                  {isSpecialActive ? 'ESPECIAL ATIVO · Quebra tudo!' : 'Especial (corra sem errar)'}
                </span>
                <span className="tabular-nums text-yellow-200">
                  {isSpecialActive ? `${specialTimeLeft.toFixed(1)}s` : `${Math.round(specialCharge)}%`}
                </span>
              </div>
              <div className="relative w-full h-2 bg-[#16101c]/88 rounded-full overflow-hidden border border-yellow-300/25">
                <div
                  className={`h-full transition-[width] duration-150 ease-out ${
                    isSpecialActive
                      ? 'bg-gradient-to-r from-yellow-300 via-pink-400 to-sky-300'
                      : 'bg-gradient-to-r from-sky-400 to-amber-300'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, specialCharge))}%` }}
                />
              </div>
            </div>

            {/* Creative Energy 7-Stage Bar */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-stone-200 mb-1 px-1">
                <span>Energia Criativa</span>
                <span className="tabular-nums text-amber-200">
                  {stage >= MAX_STAGE ? 'Estágio Máximo' : `${Math.round(stagePct)}% para o estágio ${stage + 1}`}
                </span>
              </div>
              <div className="relative w-full h-2.5 bg-[#16101c]/88 rounded-full overflow-hidden border border-amber-200/22">
                <div
                  className="h-full bg-gradient-to-r from-pink-500 via-fuchsia-400 to-amber-300 transition-[width] duration-200 ease-out"
                  style={{ width: `${overallEnergyPct}%` }}
                />
                {/* 7 Stage Divider Ticks */}
                {STAGE_THRESHOLDS.slice(1).map((th, idx) => (
                  <div
                    key={idx}
                    className="absolute top-0 bottom-0 w-px bg-white/35"
                    style={{ left: `${(th / maxTrackScore) * 100}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* === PAUSE OVERLAY === */}
      {isPlaying && isPaused && !isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#120d17]/78 z-40 p-6">
          <div className="bg-[#1b1422] border border-amber-200/22 rounded-2xl p-7 max-w-sm w-full text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white mb-2">Pausado</h2>
            <p className="text-sm text-stone-300 mb-6 tabular-nums">
              {score} CRIVOS · Estágio {stage}/{MAX_STAGE} · {coins} {coins === 1 ? 'criativo' : 'criativos'}
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#1b1205] font-bold text-sm transition-colors cursor-pointer"
              >
                Continuar correndo
              </button>
              <button
                type="button"
                onClick={handleBuyLife}
                disabled={!canBuyLife}
                className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  canBuyLife
                    ? 'bg-rose-500/20 text-rose-200 border border-rose-400/40 hover:bg-rose-500/30'
                    : 'bg-white/5 text-stone-500 border border-white/10 cursor-not-allowed'
                }`}
              >
                {lives >= maxLives
                  ? 'Vidas no máximo'
                  : `Trocar ${lifeCost} criativos por +1 Vida`}
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="w-full py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:text-white transition-colors cursor-pointer"
              >
                Reiniciar corrida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === START SCREEN (Live 3D Library & Brain Showcase Visible Behind!) === */}
      {!isPlaying && !isGameOver && (
        <div className="absolute inset-0 z-40 flex flex-col justify-between p-5 sm:p-8 pointer-events-none">
          {/* Subtle top/bottom vignette scrims leaving central 3D brain hero clear */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#16101c]/82 via-[#16101c]/18 to-[#16101c]/90 pointer-events-none" />

          {/* Header */}
          <div className="relative z-10 flex flex-col items-center text-center pt-1 sm:pt-3">
            <h1 className="font-display text-5xl sm:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
              Corrida criativa
            </h1>
            <p className="text-sm sm:text-base text-amber-100/90 max-w-md mt-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              Hábitos saudáveis expandem sua mente por 7 estágios. Desvie dos obstáculos, colete criativos e mantenha seus CRIVOS altos.
            </p>
          </div>

          {/* Bottom Dock Action Area */}
          <div className="relative z-10 flex flex-col items-center gap-4 pb-1 sm:pb-3 pointer-events-auto">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-3xl text-xs bg-[#17111e]/88 border border-amber-200/18 rounded-2xl p-4">
              <div className="space-y-1.5">
                <div className="font-bold text-emerald-300 mb-1">Bons hábitos (+CRIVOS)</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-stone-200">
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-teal-300" /> Sono</span>
                  <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5 text-blue-300" /> Livro</span>
                  <span className="inline-flex items-center gap-1"><Droplet className="w-3.5 h-3.5 text-sky-300" /> Água</span>
                  <span className="inline-flex items-center gap-1"><Dumbbell className="w-3.5 h-3.5 text-orange-300" /> Proteína</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-rose-300 mb-1">Maus hábitos (-CRIVOS)</div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-stone-200">
                  <span className="inline-flex items-center gap-1"><Pizza className="w-3.5 h-3.5 text-amber-400" /> Junk Food</span>
                  <span className="inline-flex items-center gap-1"><Candy className="w-3.5 h-3.5 text-pink-400" /> Doces</span>
                  <span className="inline-flex items-center gap-1"><Tv className="w-3.5 h-3.5 text-red-400" /> TV</span>
                  <span className="inline-flex items-center gap-1"><Timer className="w-3.5 h-3.5 text-red-300" /> Timer</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-amber-300 mb-1">Criativos e comandos</div>
                <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-stone-200">
                  <span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-amber-400" /> {lifeCost} = +1 Vida</span>
                  <span>↑ Pular · ↓ Abaixar · ←/→ Desviar</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleStart}
                className="px-10 py-4 bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-yellow-200 text-[#1c1305] font-extrabold rounded-full text-lg sm:text-xl transition-transform hover:scale-[1.03] active:scale-[0.98] shadow-[0_8px_30px_rgba(251,191,36,0.45)] cursor-pointer whitespace-nowrap"
              >
                COMEÇAR A CORRER
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar'}
                className="w-12 h-12 flex items-center justify-center rounded-full bg-[#17111e]/88 border border-amber-200/20 text-stone-200 hover:text-white cursor-pointer"
              >
                {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>

            {bestScore > 0 && (
              <div className="text-xs text-stone-300 tabular-nums">
                Recorde: {bestScore} CRIVOS
              </div>
            )}
          </div>
        </div>
      )}

      {/* === GAME OVER SCREEN (Preserves exact copy & CTA link!) === */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#120c18]/88 z-50 p-6 text-center">
          <h1 className="font-display text-5xl sm:text-7xl font-extrabold text-rose-500 mb-3 tracking-tight drop-shadow-[0_4px_24px_rgba(244,63,94,0.4)]">
            GAME OVER
          </h1>
          <p className="text-white text-xl sm:text-2xl mb-8 font-medium">
            Sua criatividade precisa ser salva.
          </p>

          {/* Compact Run Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-9 w-full max-w-lg bg-[#1c1424] border border-white/10 rounded-2xl p-4">
            <div>
              <div className="text-xs text-stone-400">Recorde</div>
              <div className="text-xl font-extrabold text-amber-300 tabular-nums">{bestScore}</div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Estágio máx.</div>
              <div className="text-xl font-extrabold text-pink-300 tabular-nums">{highestStage}/{MAX_STAGE}</div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Criativos</div>
              <div className="text-xl font-extrabold text-yellow-300 tabular-nums">{totalCoinsCollected}</div>
            </div>
            <div>
              <div className="text-xs text-stone-400">Distância</div>
              <div className="text-xl font-extrabold text-white tabular-nums">{Math.floor(distance)} m</div>
            </div>
          </div>

          <a
            href="https://www.italolazarini.com/sercriativo"
            target="_blank"
            rel="noopener noreferrer"
            className="px-8 py-4 bg-gradient-to-r from-amber-400 to-pink-500 hover:from-amber-300 hover:to-pink-400 text-[#1c1108] font-extrabold rounded-full text-lg transition-transform hover:scale-[1.03] shadow-[0_10px_30px_rgba(236,72,153,0.4)] mb-5 cursor-pointer whitespace-nowrap"
          >
            Salvar minha criatividade
          </a>

          <button
            type="button"
            onClick={handleStart}
            className="text-stone-300 hover:text-white underline underline-offset-4 text-sm transition-colors cursor-pointer"
          >
            Jogar novamente
          </button>
        </div>
      )}
    </div>
  );
}
