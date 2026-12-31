// Shared procedural track curvature & slope state.
// At z = 0 (where the player runs), offset is ALWAYS (0, 0) so controls and collisions stay identical!

export type TrackSegmentName = 'straight' | 'right' | 'left' | 'up' | 'down';

export interface TrackBendState {
  curveX: number; // Quadratic horizontal bend coeff (dx = curveX * z * z)
  slopeY: number; // Quadratic vertical slope coeff (dy = slopeY * z * z)
  segment: TrackSegmentName;
  segmentLabel: string;
}

export const trackBend: TrackBendState = {
  curveX: 0,
  slopeY: 0,
  segment: 'straight',
  segmentLabel: '',
};

interface SegmentDef {
  length: number;
  targetCurve: number;
  targetSlope: number;
  segment: TrackSegmentName;
  label: string;
}

// Clear, memorable progression requested by the player:
// straight -> right turn -> left turn -> climb up -> go down -> repeat
const TRACK_CYCLE: SegmentDef[] = [
  { length: 65, targetCurve: 0, targetSlope: 0, segment: 'straight', label: '' },
  { length: 105, targetCurve: 0.0029, targetSlope: 0, segment: 'right', label: 'Curva à direita' },
  { length: 105, targetCurve: -0.0029, targetSlope: 0, segment: 'left', label: 'Curva à esquerda' },
  { length: 95, targetCurve: 0, targetSlope: 0.0024, segment: 'up', label: 'Subida' },
  { length: 95, targetCurve: 0, targetSlope: -0.0021, segment: 'down', label: 'Descida' },
];

const CYCLE_LENGTH = TRACK_CYCLE.reduce((acc, s) => acc + s.length, 0);

function smoothStep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Updates the shared global trackBend smoothly based on run distance and delta.
 */
export function updateTrackBend(distance: number, delta: number, isActive: boolean): void {
  if (!isActive) {
    const k = Math.min(1, delta * 1.8);
    trackBend.curveX += (0 - trackBend.curveX) * k;
    trackBend.slopeY += (0 - trackBend.slopeY) * k;
    trackBend.segment = 'straight';
    trackBend.segmentLabel = '';
    return;
  }

  // First 65m stays completely straight while player gets comfortable, then cycles cleanly
  const d = distance % CYCLE_LENGTH;
  let acc = 0;
  let seg = TRACK_CYCLE[0];
  let prevSeg = TRACK_CYCLE[TRACK_CYCLE.length - 1];
  let localDist = d;

  for (let i = 0; i < TRACK_CYCLE.length; i++) {
    const candidate = TRACK_CYCLE[i];
    if (d < acc + candidate.length) {
      seg = candidate;
      prevSeg = TRACK_CYCLE[(i - 1 + TRACK_CYCLE.length) % TRACK_CYCLE.length];
      localDist = d - acc;
      break;
    }
    acc += candidate.length;
  }

  // Blend cleanly over the first 28 meters of each segment
  const blend = smoothStep(localDist / 28);
  const desiredCurve = prevSeg.targetCurve + (seg.targetCurve - prevSeg.targetCurve) * blend;
  const desiredSlope = prevSeg.targetSlope + (seg.targetSlope - prevSeg.targetSlope) * blend;

  const dampRate = Math.min(1, delta * 2.2);
  trackBend.curveX += (desiredCurve - trackBend.curveX) * dampRate;
  trackBend.slopeY += (desiredSlope - trackBend.slopeY) * dampRate;
  trackBend.segment = seg.segment;
  trackBend.segmentLabel = seg.label;
}

export function resetTrackBend(): void {
  trackBend.curveX = 0;
  trackBend.slopeY = 0;
  trackBend.segment = 'straight';
  trackBend.segmentLabel = '';
}

/**
 * Computes visual (dx, dy) world offset for any entity at depth z.
 * Only bends ahead of the player (z < 0); behind player stays clamped smoothly near 0.
 */
export function getTrackBendOffset(z: number): { dx: number; dy: number } {
  const bz = z < 0 ? z : 0;
  const zz = bz * bz;
  return {
    dx: trackBend.curveX * zz,
    dy: trackBend.slopeY * zz,
  };
}

/**
 * Approximate tangent yaw angle (around Y) for rotating roadside arches/obstacles to follow the curve.
 */
export function getTrackTangentYaw(z: number): number {
  const bz = z < 0 ? z : 0;
  const dxdz = 2 * trackBend.curveX * bz;
  return -Math.atan(dxdz);
}

/**
 * Approximate tangent pitch angle (around X) for tilting objects to follow uphill/downhill slopes.
 */
export function getTrackTangentPitch(z: number): number {
  const bz = z < 0 ? z : 0;
  const dydz = 2 * trackBend.slopeY * bz;
  return Math.atan(dydz);
}
