export const LANE_WIDTH = 2.15;

export interface PlayerPhysicsState {
  x: number;
  y: number; // Feet height above floor (0 = grounded)
  z: number; // Always 0 during run
  lane: number; // -1, 0, 1
  isJumping: boolean;
  isSliding: boolean;
  minY: number;
  maxY: number;
  halfW: number;
  halfD: number;
  invulnTimer: number;
}

export function createInitialPlayerState(): PlayerPhysicsState {
  return {
    x: 0,
    y: 0,
    z: 0,
    lane: 0,
    isJumping: false,
    isSliding: false,
    minY: 0,
    maxY: 1.45,
    halfW: 0.42,
    halfD: 0.44,
    invulnTimer: 0,
  };
}
