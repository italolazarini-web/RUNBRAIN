import * as THREE from 'three';

export interface BrainStageSpec {
  stage: number;
  scale: number;
  segments: number;
  hemisphereGap: number;
  foldDepth: number;
  foldFrequency: number;
  secondaryFoldWeight: number;
  tertiaryFoldWeight: number;
  temporalBulge: number;
  frontalFullness: number;
  occipitalTaper: number;
  cerebellumScale: number;
  cerebellumFolds: number;
  brainstemScale: number;
  baseColor: THREE.Color;
  sulcusColor: THREE.Color;
  crestColor: THREE.Color;
  emissiveColor: THREE.Color;
  emissiveIntensity: number;
  roughness: number;
  clearcoat: number;
  auraOpacity: number;
  synapseRings: number;
}

export const BRAIN_STAGE_SPECS: BrainStageSpec[] = [
  // Stage 1: Tiny proto-brain — just a few little lobes (miolos), simple & matte
  {
    stage: 1,
    scale: 0.44,
    segments: 32,
    hemisphereGap: 0.04,
    foldDepth: 0.018,
    foldFrequency: 2.2,
    secondaryFoldWeight: 0.0,
    tertiaryFoldWeight: 0.0,
    temporalBulge: 0.05,
    frontalFullness: 0.04,
    occipitalTaper: 0.06,
    cerebellumScale: 0.0,
    cerebellumFolds: 0.0,
    brainstemScale: 0.35,
    baseColor: new THREE.Color('#d29faa'),
    sulcusColor: new THREE.Color('#9f6d7b'),
    crestColor: new THREE.Color('#e6c2cb'),
    emissiveColor: new THREE.Color('#000000'),
    emissiveIntensity: 0.0,
    roughness: 0.6,
    clearcoat: 0.08,
    auraOpacity: 0.0,
    synapseRings: 0,
  },
  // Stage 2: Clearly growing mass, defined hemispheres & emerging folds
  {
    stage: 2,
    scale: 0.7,
    segments: 44,
    hemisphereGap: 0.11,
    foldDepth: 0.052,
    foldFrequency: 3.5,
    secondaryFoldWeight: 0.32,
    tertiaryFoldWeight: 0.05,
    temporalBulge: 0.16,
    frontalFullness: 0.11,
    occipitalTaper: 0.12,
    cerebellumScale: 0.48,
    cerebellumFolds: 0.3,
    brainstemScale: 0.62,
    baseColor: new THREE.Color('#df89a0'),
    sulcusColor: new THREE.Color('#833b56'),
    crestColor: new THREE.Color('#f4bccb'),
    emissiveColor: new THREE.Color('#3b1838'),
    emissiveIntensity: 0.02,
    roughness: 0.48,
    clearcoat: 0.2,
    auraOpacity: 0.0,
    synapseRings: 0,
  },
  // Stage 3: ALREADY BIG! Full anatomical silhouette, rich folds & subtle healthy sheen
  {
    stage: 3,
    scale: 1.0,
    segments: 56,
    hemisphereGap: 0.17,
    foldDepth: 0.095,
    foldFrequency: 5.2,
    secondaryFoldWeight: 0.58,
    tertiaryFoldWeight: 0.2,
    temporalBulge: 0.25,
    frontalFullness: 0.19,
    occipitalTaper: 0.16,
    cerebellumScale: 0.85,
    cerebellumFolds: 0.7,
    brainstemScale: 0.85,
    baseColor: new THREE.Color('#e87298'),
    sulcusColor: new THREE.Color('#6b203f'),
    crestColor: new THREE.Color('#fcb9cd'),
    emissiveColor: new THREE.Color('#701a4a'),
    emissiveIntensity: 0.04,
    roughness: 0.38,
    clearcoat: 0.32,
    auraOpacity: 0.0,
    synapseRings: 0,
  },
  // Stage 4: Firm, large & detailed cortex with light clearcoat polish
  {
    stage: 4,
    scale: 1.06,
    segments: 64,
    hemisphereGap: 0.185,
    foldDepth: 0.112,
    foldFrequency: 6.1,
    secondaryFoldWeight: 0.72,
    tertiaryFoldWeight: 0.34,
    temporalBulge: 0.29,
    frontalFullness: 0.23,
    occipitalTaper: 0.19,
    cerebellumScale: 0.98,
    cerebellumFolds: 0.88,
    brainstemScale: 0.94,
    baseColor: new THREE.Color('#ef6394'),
    sulcusColor: new THREE.Color('#5c163a'),
    crestColor: new THREE.Color('#ffd0df'),
    emissiveColor: new THREE.Color('#86195a'),
    emissiveIntensity: 0.06,
    roughness: 0.32,
    clearcoat: 0.44,
    auraOpacity: 0.0,
    synapseRings: 0,
  },
  // Stage 5: Dense realistic cortex with refined glossy finish (no blinding glow)
  {
    stage: 5,
    scale: 1.12,
    segments: 72,
    hemisphereGap: 0.198,
    foldDepth: 0.128,
    foldFrequency: 6.9,
    secondaryFoldWeight: 0.86,
    tertiaryFoldWeight: 0.48,
    temporalBulge: 0.34,
    frontalFullness: 0.26,
    occipitalTaper: 0.21,
    cerebellumScale: 1.1,
    cerebellumFolds: 1.05,
    brainstemScale: 1.02,
    baseColor: new THREE.Color('#f4558f'),
    sulcusColor: new THREE.Color('#471033'),
    crestColor: new THREE.Color('#ffe0c2'),
    emissiveColor: new THREE.Color('#a21caf'),
    emissiveIntensity: 0.09,
    roughness: 0.28,
    clearcoat: 0.56,
    auraOpacity: 0.08,
    synapseRings: 0,
  },
  // Stage 6: Very developed brain with deep sulci & one delicate subtle ring
  {
    stage: 6,
    scale: 1.18,
    segments: 80,
    hemisphereGap: 0.208,
    foldDepth: 0.142,
    foldFrequency: 7.7,
    secondaryFoldWeight: 0.94,
    tertiaryFoldWeight: 0.62,
    temporalBulge: 0.38,
    frontalFullness: 0.29,
    occipitalTaper: 0.23,
    cerebellumScale: 1.18,
    cerebellumFolds: 1.18,
    brainstemScale: 1.08,
    baseColor: new THREE.Color('#fb6393'),
    sulcusColor: new THREE.Color('#3b0c2b'),
    crestColor: new THREE.Color('#fff0b3'),
    emissiveColor: new THREE.Color('#0284c7'),
    emissiveIntensity: 0.12,
    roughness: 0.24,
    clearcoat: 0.68,
    auraOpacity: 0.16,
    synapseRings: 1,
  },
  // Stage 7: Apex genius brain — maximum anatomical detail, polished & balanced sheen
  {
    stage: 7,
    scale: 1.24,
    segments: 88,
    hemisphereGap: 0.218,
    foldDepth: 0.158,
    foldFrequency: 8.5,
    secondaryFoldWeight: 1.0,
    tertiaryFoldWeight: 0.76,
    temporalBulge: 0.42,
    frontalFullness: 0.32,
    occipitalTaper: 0.25,
    cerebellumScale: 1.26,
    cerebellumFolds: 1.3,
    brainstemScale: 1.14,
    baseColor: new THREE.Color('#ff6e9c'),
    sulcusColor: new THREE.Color('#420d36'),
    crestColor: new THREE.Color('#fff5c2'),
    emissiveColor: new THREE.Color('#d97706'),
    emissiveIntensity: 0.16,
    roughness: 0.2,
    clearcoat: 0.8,
    auraOpacity: 0.22,
    synapseRings: 1,
  },
];

/**
 * Domain-warped ridged gyri/sulci wave field.
 * Returns a value in [-1, 1] where valleys (sulci) are sharp and crests (gyri) are rounded!
 */
function corticalFoldField(x: number, y: number, z: number, freq: number, w2: number, w3: number): number {
  // Smooth organic domain warp so folds wind like real cerebral gyri instead of grid stripes
  const wx = x + 0.28 * Math.sin(y * freq * 0.62 + z * freq * 0.48);
  const wy = y + 0.28 * Math.cos(z * freq * 0.58 - x * freq * 0.44);
  const wz = z + 0.28 * Math.sin(x * freq * 0.52 + y * freq * 0.56);

  // Primary sinuous gyri waves
  const n1 = Math.sin(wx * freq + Math.cos(wy * freq * 0.82) * 1.45) *
             Math.cos(wz * freq * 0.92 + Math.sin(wx * freq * 0.74) * 1.25);

  // Secondary oblique folds (higher stages add denser winding convolutions)
  let n2 = 0;
  if (w2 > 0) {
    const u = (wx + wz) * 0.707;
    const v = (wy - wx) * 0.707;
    n2 = Math.sin(u * freq * 1.65 + Math.sin(v * freq * 1.4) * 1.3) *
         Math.cos(v * freq * 1.55 - Math.cos(wz * freq * 1.35) * 1.1);
  }

  // Tertiary micro-convolutions for Stages 3-7
  let n3 = 0;
  if (w3 > 0) {
    n3 = Math.sin(wx * freq * 2.5 + wy * freq * 2.1) *
         Math.cos(wz * freq * 2.4 - wx * freq * 1.8);
  }

  const combined = (n1 + n2 * w2 * 0.58 + n3 * w3 * 0.34) / (1 + w2 * 0.58 + w3 * 0.34);

  // Convert to sharp sulci creases and broad puffy gyri ridges (abs ridged curve inverted)
  const ridge = 1.0 - Math.abs(combined);
  // Broaden crests slightly and sharpen valleys
  return Math.pow(Math.max(0, ridge), 0.72) * 2.0 - 1.0;
}

/**
 * Generates one anatomical brain hemisphere (side = -1 left, +1 right) for a given stage.
 */
function buildHemisphereGeometry(spec: BrainStageSpec, side: -1 | 1): THREE.BufferGeometry {
  const segs = spec.segments;
  const geo = new THREE.SphereGeometry(0.46, segs, Math.floor(segs * 0.85));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const len = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / len;
    const ny = y / len;
    const nz = z / len;

    // 1. Base elongated cerebral ellipsoid proportions
    x *= 0.82;
    y *= 0.92;
    z *= 1.24;

    // Flatten medial wall facing the longitudinal fissure
    const isMedial = nx * side < 0;
    if (isMedial) {
      x *= 0.42;
    }

    // 2. Anatomical lobe sculpting (progressively clearer with stage)
    // Frontal lobe (front is -Z when facing away from chase cam, +Z faces camera — our brain faces -Z forward!)
    // Actually player runs towards -Z (track moves towards +Z), so front of brain is -Z!
    if (nz < 0) {
      const f = Math.pow(-nz, 1.3);
      y += f * spec.frontalFullness * 0.14;
      x += side * f * spec.frontalFullness * 0.08;
    } else {
      // Occipital lobe tapers slightly posteriorly and overhangs cerebellum
      const o = Math.pow(nz, 1.4);
      x *= 1.0 - o * spec.occipitalTaper * 0.3;
      if (ny < -0.15) {
        y += o * (-ny) * 0.16; // carve underside space for cerebellum
      }
    }

    // Temporal lobe protrusion along lower-outer sides
    const temporalMask =
      Math.exp(-Math.pow(ny + 0.36, 2) / 0.11) *
      Math.exp(-Math.pow(nz - 0.05, 2) / 0.28) *
      Math.max(0, nx * side);
    x += side * temporalMask * spec.temporalBulge * 0.22;
    y -= temporalMask * spec.temporalBulge * 0.08;

    // Slight flattening at underside base
    if (ny < -0.42) {
      y *= 0.78;
    }

    // 3. Apply REAL 3D cortical gyri/sulci folding!
    const rawFold = corticalFoldField(
      nx * side * 0.95 + (side === 1 ? 0.42 : 0.42), // near-symmetric with subtle organic variation
      ny,
      nz,
      spec.foldFrequency,
      spec.secondaryFoldWeight,
      spec.tertiaryFoldWeight
    );

    // Slightly shallower folds on medial wall
    const foldMask = isMedial ? 0.35 : 1.0;
    // Slight Sylvian fissure depression carving out temporal lobe from Stage 3+
    const sylvianMask =
      spec.stage >= 3
        ? Math.exp(-Math.pow(ny + 0.14 + nz * 0.18, 2) / 0.012) *
          Math.exp(-Math.pow(nz + 0.08, 2) / 0.18) *
          Math.max(0, nx * side)
        : 0;
    const displacement = rawFold * spec.foldDepth * foldMask - sylvianMask * 0.065 * ((spec.stage - 2) / 5);

    x += nx * displacement;
    y += ny * displacement;
    z += nz * displacement;

    // Shift left/right hemisphere away from longitudinal fissure
    x += side * spec.hemisphereGap;

    pos.setXYZ(i, x, y, z);

    // 4. Vertex color ambient occlusion: dark deep sulci, bright radiant gyri crests
    const t = THREE.MathUtils.clamp((rawFold + 1) * 0.5 - sylvianMask * 0.65, 0, 1);
    if (t < 0.48) {
      tmpColor.lerpColors(spec.sulcusColor, spec.baseColor, t / 0.48);
    } else {
      tmpColor.lerpColors(spec.baseColor, spec.crestColor, (t - 0.48) / 0.52);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the finely ribbed cerebellum sitting under the occipital lobes (+Z side).
 */
function buildCerebellumGeometry(spec: BrainStageSpec): THREE.BufferGeometry {
  const segs = Math.max(16, Math.floor(spec.segments * 0.55));
  const geo = new THREE.SphereGeometry(0.24, segs, segs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    x *= 1.38;
    y *= 0.72;
    z *= 0.85;

    // Two subtle cerebellum lobes
    const indent = Math.exp(-Math.pow(x / 0.08, 2)) * 0.03;
    z -= indent;

    // Fine horizontal folia ridges
    const folia = Math.sin(y * 55 + x * 4) * 0.018 * spec.cerebellumFolds;
    z += folia * Math.sign(z || 1);
    y += folia * 0.35;

    pos.setXYZ(i, x, y, z);

    const t = THREE.MathUtils.clamp(0.5 + folia * 16, 0, 1);
    tmpColor.lerpColors(spec.sulcusColor, spec.baseColor, t * 0.85 + 0.1);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export interface BuiltBrainStage {
  spec: BrainStageSpec;
  leftHemisphere: THREE.BufferGeometry;
  rightHemisphere: THREE.BufferGeometry;
  cerebellum: THREE.BufferGeometry;
  dispose: () => void;
}

let cachedStages: BuiltBrainStage[] | null = null;

/**
 * Generates and caches all 7 distinct anatomical brain geometries once.
 * Zero geometry rebuild overhead during stage evolution transitions!
 */
export function getBrainStages(): BuiltBrainStage[] {
  if (cachedStages) return cachedStages;
  cachedStages = BRAIN_STAGE_SPECS.map((spec) => {
    const leftHemisphere = buildHemisphereGeometry(spec, -1);
    const rightHemisphere = buildHemisphereGeometry(spec, 1);
    const cerebellum = buildCerebellumGeometry(spec);
    return {
      spec,
      leftHemisphere,
      rightHemisphere,
      cerebellum,
      dispose: () => {
        leftHemisphere.dispose();
        rightHemisphere.dispose();
        cerebellum.dispose();
      },
    };
  });
  return cachedStages;
}
