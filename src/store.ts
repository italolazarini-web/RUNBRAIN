import { create } from 'zustand';

// Stage 1: small few miolos -> Stage 2: growing -> Stage 3: already big -> Stage 4..7: brighter & smarter!
export const STAGE_THRESHOLDS = [0, 18, 40, 70, 108, 152, 204] as const;
export const MAX_STAGE = 7;
export const MAX_LIVES = 5;
export const STARTING_LIVES = 3;
export const LIFE_COST = 20;
export const STARTING_SCORE = 8; // Starts very small at Stage 1 (just a few miolos, small legs & all)
export const BASE_SPEED = 12.2; // Gentle start; takes much longer to get fast
export const MAX_SPEED = 36;
export const SPECIAL_SPEED_BONUS = 14;
export const SPECIAL_DURATION = 6.5; // seconds
export const CRASH_DURATION = 1.65; // Real-time slow-motion crash duration before Game Over

export type FeedbackTone = 'positive' | 'negative' | 'coin' | 'stage' | 'life' | 'hit' | 'special';

export interface FeedbackMessage {
  id: number;
  text: string;
  tone: FeedbackTone;
}

export function computeBrainStage(score: number): number {
  let stage = 1;
  for (let i = 1; i < STAGE_THRESHOLDS.length; i++) {
    if (score >= STAGE_THRESHOLDS[i]) {
      stage = i + 1;
    }
  }
  return Math.min(MAX_STAGE, Math.max(1, stage));
}

export function getStageRange(stage: number): { min: number; max: number } {
  const min = STAGE_THRESHOLDS[Math.max(0, stage - 1)];
  const max = stage >= MAX_STAGE ? min + 60 : STAGE_THRESHOLDS[stage];
  return { min, max };
}

export const STAGE_LABELS = [
  'Primeiros Miolos',
  'Mente em Crescimento',
  'Cérebro Grande',
  'Mente Firme',
  'Mente Ágil',
  'Inteligência Pura',
  'Gênio Criativo',
] as const;

let feedbackIdCounter = 0;

function loadBestScore(): number {
  try {
    const val = window.localStorage.getItem('crivos_run_best_score');
    return val ? Math.max(0, parseInt(val, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    window.localStorage.setItem('crivos_run_best_score', String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

interface GameState {
  isPlaying: boolean;
  isGameOver: boolean;
  isPaused: boolean;
  isCrashing: boolean;
  crashTimer: number; // Real unscaled seconds elapsed in slow-mo crash
  crashReason: string;
  timeScale: number; // 1.0 normally, ~0.18 in slow-mo crash
  shrinkPenalty: number; // 0..0.48 — shrinks the entire brain character on mistakes!
  score: number; // CRIVOS
  bestScore: number;
  lives: number;
  maxLives: number;
  coins: number; // Criativos
  totalCoinsCollected: number;
  lifeCost: number;
  speed: number;
  baseSpeed: number;
  distance: number;
  stage: number; // 1..7
  highestStage: number;
  muted: boolean;

  // Special ("Especial" Fever Boost) state
  specialCharge: number; // 0..100
  isSpecialActive: boolean;
  specialTimeLeft: number; // seconds
  specialActivatedCount: number;
  cleanStreak: number; // seconds without mistake

  feedback: FeedbackMessage | null;
  stageEvent: { id: number; stage: number; label: string } | null;
  hitFlash: number;
  respawnCount: number;
  message: string | null;

  startGame: () => void;
  triggerCrash: (reason: string) => void;
  advanceCrash: (rawDelta: number) => void;
  endGame: () => void;
  togglePause: () => void;
  toggleMute: () => void;
  addScore: (amount: number, label?: string, tone?: FeedbackTone) => void;
  addCoin: (value?: number) => void;
  addSpecialCharge: (amount: number) => void;
  smashObstacle: (label?: string) => void;
  buyLife: () => boolean;
  loseLife: (reason?: string) => void;
  updateDistance: (delta: number) => void;
  increaseSpeed: (amount?: number) => void;
  clearFeedback: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  isPlaying: false,
  isGameOver: false,
  isPaused: false,
  isCrashing: false,
  crashTimer: 0,
  crashReason: '',
  timeScale: 1,
  shrinkPenalty: 0,
  score: STARTING_SCORE,
  bestScore: typeof window !== 'undefined' ? loadBestScore() : 0,
  lives: STARTING_LIVES,
  maxLives: MAX_LIVES,
  coins: 0,
  totalCoinsCollected: 0,
  lifeCost: LIFE_COST,
  speed: BASE_SPEED,
  baseSpeed: BASE_SPEED,
  distance: 0,
  stage: 1,
  highestStage: 1,
  muted: false,

  specialCharge: 0,
  isSpecialActive: false,
  specialTimeLeft: 0,
  specialActivatedCount: 0,
  cleanStreak: 0,

  feedback: null,
  stageEvent: null,
  hitFlash: 0,
  respawnCount: 0,
  message: null,

  startGame: () =>
    set({
      isPlaying: true,
      isGameOver: false,
      isPaused: false,
      isCrashing: false,
      crashTimer: 0,
      crashReason: '',
      timeScale: 1,
      shrinkPenalty: 0,
      score: STARTING_SCORE,
      lives: STARTING_LIVES,
      coins: 0,
      totalCoinsCollected: 0,
      speed: BASE_SPEED,
      baseSpeed: BASE_SPEED,
      distance: 0,
      stage: 1,
      highestStage: 1,
      specialCharge: 0,
      isSpecialActive: false,
      specialTimeLeft: 0,
      specialActivatedCount: 0,
      cleanStreak: 0,
      feedback: null,
      stageEvent: null,
      hitFlash: 0,
      respawnCount: 0,
      message: null,
    }),

  triggerCrash: (reason) => {
    const s = get();
    if (s.isCrashing || s.isGameOver) return;
    const nextBest = Math.max(s.bestScore, s.score);
    if (nextBest > s.bestScore) saveBestScore(nextBest);
    set({
      isCrashing: true,
      crashTimer: 0,
      crashReason: reason,
      timeScale: 0.16,
      lives: 0,
      isSpecialActive: false,
      specialTimeLeft: 0,
      specialCharge: 0,
      cleanStreak: 0,
      hitFlash: s.hitFlash + 1,
      bestScore: nextBest,
      feedback: { id: ++feedbackIdCounter, text: reason, tone: 'hit' },
      message: reason,
    });
  },

  advanceCrash: (rawDelta) => {
    const s = get();
    if (!s.isCrashing || s.isGameOver) return;
    const nextTimer = s.crashTimer + rawDelta;
    if (nextTimer >= CRASH_DURATION) {
      get().endGame();
    } else {
      set({ crashTimer: nextTimer });
    }
  },

  endGame: () => {
    const { score, bestScore } = get();
    const nextBest = Math.max(bestScore, score);
    if (nextBest > bestScore) saveBestScore(nextBest);
    set({
      isPlaying: false,
      isGameOver: true,
      isPaused: false,
      isCrashing: false,
      crashTimer: 0,
      timeScale: 1,
      isSpecialActive: false,
      specialTimeLeft: 0,
      bestScore: nextBest,
    });
  },

  togglePause: () => {
    const { isPlaying, isGameOver, isPaused } = get();
    if (!isPlaying || isGameOver) return;
    set({ isPaused: !isPaused });
  },

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  addSpecialCharge: (amount) => {
    const s = get();
    if (!s.isPlaying || s.isGameOver || s.isSpecialActive) return;
    const nextCharge = Math.min(100, s.specialCharge + amount);
    if (nextCharge >= 100) {
      set({
        specialCharge: 100,
        isSpecialActive: true,
        specialTimeLeft: SPECIAL_DURATION,
        specialActivatedCount: s.specialActivatedCount + 1,
        speed: Math.min(58, s.baseSpeed + SPECIAL_SPEED_BONUS),
        feedback: {
          id: ++feedbackIdCounter,
          text: 'ESPECIAL ATIVADO!',
          tone: 'special',
        },
        message: 'ESPECIAL ATIVADO!',
      });
    } else {
      set({ specialCharge: nextCharge });
    }
  },

  smashObstacle: (label = 'Quebrou! +20 CRIVOS') => {
    const { score, stage, highestStage, bestScore } = get();
    const newScore = score + 20;
    const newStage = computeBrainStage(newScore);
    const nextHighest = Math.max(highestStage, newStage);
    const nextBest = Math.max(bestScore, newScore);
    if (nextBest > bestScore) saveBestScore(nextBest);

    const nextStageEvent =
      newStage > stage
        ? { id: ++feedbackIdCounter, stage: newStage, label: STAGE_LABELS[newStage - 1] }
        : get().stageEvent;

    set({
      score: newScore,
      stage: newStage,
      highestStage: nextHighest,
      bestScore: nextBest,
      stageEvent: nextStageEvent,
      feedback: { id: ++feedbackIdCounter, text: label, tone: 'special' },
      message: label,
    });
  },

  addScore: (amount, label, tone) => {
    const {
      score,
      lives,
      stage,
      highestStage,
      bestScore,
      hitFlash,
      respawnCount,
      isSpecialActive,
      specialCharge,
      shrinkPenalty,
      isCrashing,
    } = get();

    if (isCrashing) return;

    // During Special, negative items are smashed with glitter & bonus points!
    if (amount < 0 && isSpecialActive) {
      get().smashObstacle('Purpurina! +20 CRIVOS');
      return;
    }

    // During Special, positive items award double points!
    const effectiveAmount = amount > 0 && isSpecialActive ? amount * 2 : amount;

    let newScore = Math.max(0, score + effectiveAmount);
    let newLives = lives;
    let newHitFlash = hitFlash;
    let newRespawn = respawnCount;
    let newCharge = specialCharge;
    let newStreak = get().cleanStreak;
    let newShrink = shrinkPenalty;
    let resolvedTone: FeedbackTone = tone ?? (effectiveAmount >= 0 ? 'positive' : 'negative');
    let text =
      amount > 0 && isSpecialActive && label
        ? `${label.replace(`+${amount}`, `+${effectiveAmount}`)}`
        : label ?? (effectiveAmount >= 0 ? `+${effectiveAmount} CRIVOS` : `${effectiveAmount} CRIVOS`);

    if (effectiveAmount > 0) {
      // Positive habits help the brain recover its full size!
      newShrink = Math.max(0, shrinkPenalty - 0.08);
      if (!isSpecialActive) {
        newCharge = Math.min(100, specialCharge + 14);
      }
    } else if (effectiveAmount < 0 && !isSpecialActive) {
      // Mistakes visibly shrink the brain, reset clean streak, and drain special charge!
      newStreak = 0;
      newCharge = Math.max(0, specialCharge - 30);
      newShrink = Math.min(0.46, shrinkPenalty + 0.11);
      text = `${text} · Encolheu!`;
    }

    if (newScore <= 0) {
      newLives -= 1;
      newHitFlash += 1;
      newRespawn += 1;
      newStreak = 0;
      newCharge = 0;
      if (newLives <= 0) {
        set({
          score: 0,
          stage: 1,
          shrinkPenalty: 0.46,
          respawnCount: newRespawn,
        });
        get().triggerCrash('Energia zerada!');
        return;
      }
      newScore = STARTING_SCORE;
      newShrink = Math.min(0.46, shrinkPenalty + 0.16);
      resolvedTone = 'hit';
      text = 'Encolheu demais! -1 Vida';
    }

    const newStage = computeBrainStage(newScore);
    const nextHighest = Math.max(highestStage, newStage);
    const nextBest = Math.max(bestScore, newScore);
    if (nextBest > bestScore) saveBestScore(nextBest);

    const nextStageEvent =
      newStage > stage
        ? { id: ++feedbackIdCounter, stage: newStage, label: STAGE_LABELS[newStage - 1] }
        : get().stageEvent;

    const triggeredSpecial = !isSpecialActive && newCharge >= 100;

    set({
      score: newScore,
      lives: newLives,
      stage: newStage,
      highestStage: nextHighest,
      bestScore: nextBest,
      hitFlash: newHitFlash,
      respawnCount: newRespawn,
      specialCharge: newCharge,
      cleanStreak: newStreak,
      shrinkPenalty: triggeredSpecial ? 0 : newShrink,
      isSpecialActive: triggeredSpecial ? true : isSpecialActive,
      specialTimeLeft: triggeredSpecial ? SPECIAL_DURATION : get().specialTimeLeft,
      specialActivatedCount: triggeredSpecial
        ? get().specialActivatedCount + 1
        : get().specialActivatedCount,
      speed: triggeredSpecial ? Math.min(48, get().baseSpeed + SPECIAL_SPEED_BONUS) : get().speed,
      stageEvent: nextStageEvent,
      feedback: {
        id: ++feedbackIdCounter,
        text: triggeredSpecial ? 'ESPECIAL ATIVADO!' : text,
        tone: triggeredSpecial ? 'special' : resolvedTone,
      },
      message: triggeredSpecial ? 'ESPECIAL ATIVADO!' : text,
    });
  },

  addCoin: (value = 1) => {
    const {
      coins,
      totalCoinsCollected,
      score,
      stage,
      highestStage,
      bestScore,
      isSpecialActive,
      specialCharge,
      isCrashing,
    } = get();
    if (isCrashing) return;
    const newCoins = coins + value;
    const newTotal = totalCoinsCollected + value;
    const bonusCrivos = isSpecialActive ? 12 : 5;
    const newScore = score + bonusCrivos;
    const newStage = computeBrainStage(newScore);
    const nextHighest = Math.max(highestStage, newStage);
    const nextBest = Math.max(bestScore, newScore);
    if (nextBest > bestScore) saveBestScore(nextBest);

    const newCharge = isSpecialActive ? specialCharge : Math.min(100, specialCharge + 5);
    const triggeredSpecial = !isSpecialActive && newCharge >= 100;

    const nextStageEvent =
      newStage > stage
        ? { id: ++feedbackIdCounter, stage: newStage, label: STAGE_LABELS[newStage - 1] }
        : get().stageEvent;

    const text = triggeredSpecial
      ? 'ESPECIAL ATIVADO!'
      : `+${value} ${value === 1 ? 'Criativo' : 'Criativos'} · +${bonusCrivos} CRIVOS`;
    set({
      coins: newCoins,
      totalCoinsCollected: newTotal,
      score: newScore,
      stage: newStage,
      highestStage: nextHighest,
      bestScore: nextBest,
      specialCharge: newCharge,
      isSpecialActive: triggeredSpecial ? true : isSpecialActive,
      specialTimeLeft: triggeredSpecial ? SPECIAL_DURATION : get().specialTimeLeft,
      specialActivatedCount: triggeredSpecial
        ? get().specialActivatedCount + 1
        : get().specialActivatedCount,
      speed: triggeredSpecial ? Math.min(48, get().baseSpeed + SPECIAL_SPEED_BONUS) : get().speed,
      stageEvent: nextStageEvent,
      feedback: {
        id: ++feedbackIdCounter,
        text,
        tone: triggeredSpecial ? 'special' : 'coin',
      },
      message: text,
    });
  },

  buyLife: () => {
    const { coins, lives, maxLives, lifeCost, isPlaying, isGameOver, isCrashing } = get();
    if (!isPlaying || isGameOver || isCrashing) return false;
    if (coins < lifeCost || lives >= maxLives) return false;

    const text = '+1 Vida extra!';
    set({
      coins: coins - lifeCost,
      lives: lives + 1,
      shrinkPenalty: Math.max(0, get().shrinkPenalty - 0.16),
      feedback: { id: ++feedbackIdCounter, text, tone: 'life' },
      message: text,
    });
    return true;
  },

  loseLife: (reason = 'Impacto! -1 Vida') => {
    const { lives, score, hitFlash, respawnCount, isSpecialActive, isCrashing, shrinkPenalty } = get();
    if (isCrashing) return;
    // Completely immune while Special is active!
    if (isSpecialActive) {
      get().smashObstacle('Quebrou! +20 CRIVOS');
      return;
    }

    const newLives = lives - 1;
    const reducedScore = Math.max(STARTING_SCORE, Math.floor(score * 0.7));
    const newStage = computeBrainStage(reducedScore);

    if (newLives <= 0) {
      set({
        score: reducedScore,
        stage: newStage,
        respawnCount: respawnCount + 1,
      });
      get().triggerCrash(reason);
    } else {
      set({
        lives: newLives,
        score: reducedScore,
        stage: newStage,
        shrinkPenalty: Math.min(0.46, shrinkPenalty + 0.16), // Visibly shrinks before dying!
        specialCharge: 0, // Mistake resets Special buildup!
        cleanStreak: 0,
        hitFlash: hitFlash + 1,
        respawnCount: respawnCount + 1,
        feedback: { id: ++feedbackIdCounter, text: `${reason} · Encolheu!`, tone: 'hit' },
        message: reason,
      });
    }
  },

  updateDistance: (delta) =>
    set((state) => {
      if (state.isCrashing) return {};
      const nextDist = state.distance + delta * state.speed;
      // Much slower, gentler speed ramp so it takes significantly longer to get fast!
      const baseSpeed = Math.min(MAX_SPEED, BASE_SPEED + Math.sqrt(nextDist) * 0.24);

      if (state.isSpecialActive) {
        const nextLeft = Math.max(0, state.specialTimeLeft - delta);
        const active = nextLeft > 0;
        const speedBoost = active ? SPECIAL_SPEED_BONUS : 0;
        return {
          distance: nextDist,
          baseSpeed,
          speed: Math.min(48, baseSpeed + speedBoost),
          specialTimeLeft: nextLeft,
          isSpecialActive: active,
          specialCharge: active ? (nextLeft / SPECIAL_DURATION) * 100 : 0,
        };
      }

      // Passive buildup during clean running without mistakes (~16 seconds pure running, faster with pickups!)
      const nextStreak = state.cleanStreak + delta;
      const nextCharge = Math.min(100, state.specialCharge + delta * 6.4);
      if (nextCharge >= 100) {
        return {
          distance: nextDist,
          baseSpeed,
          speed: Math.min(48, baseSpeed + SPECIAL_SPEED_BONUS),
          cleanStreak: nextStreak,
          specialCharge: 100,
          shrinkPenalty: 0,
          isSpecialActive: true,
          specialTimeLeft: SPECIAL_DURATION,
          specialActivatedCount: state.specialActivatedCount + 1,
          feedback: {
            id: ++feedbackIdCounter,
            text: 'ESPECIAL ATIVADO!',
            tone: 'special',
          },
          message: 'ESPECIAL ATIVADO!',
        };
      }

      return {
        distance: nextDist,
        baseSpeed,
        speed: baseSpeed,
        cleanStreak: nextStreak,
        specialCharge: nextCharge,
      };
    }),

  increaseSpeed: (amount = 0.5) =>
    set((state) => ({
      baseSpeed: Math.min(state.baseSpeed + amount, MAX_SPEED),
      speed: Math.min(state.speed + amount, MAX_SPEED + (state.isSpecialActive ? SPECIAL_SPEED_BONUS : 0)),
    })),

  clearFeedback: () => set({ feedback: null, message: null }),
}));
