// Shared ColorQA-Verified Lighting Presets & Environmental Character Lighting (envLight)
// Usage:
//   import { LIGHT_PRESETS, ENV_LIGHTS, pulseLight, surgeLight } from './light_presets.js';
import { THREE, LT } from './engine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// 5 battle-tested scene lighting presets (4 bright >= 0.48 mean Y, 1 dark climax >= 22/255 black floor)
// Rule: 70-80% of episode scenes use bright presets; AT MOST 1 scene uses DARK_CLIMAX.
export const LIGHT_PRESETS = {
  // Warm cream daylight office / tactics room / cafe (mean Y ~ 0.50)
  WARM_OFFICE: (over = {}) => LT({
    az: 56, el: 44, sun: '#fff0cf', sunI: 1.48, sky: '#f2eadc', ground: '#9c866e',
    hemi: 1.38, fog: '#dfd4c2', fogNear: 18, fogFar: 58, skyTop: '#90b6d8', skyHor: '#e5dac7',
    sat: 0.95, vig: 0.12, lift: 0.035, ext: 18, ...over
  }),
  // Crisp bright modern stone-blue interior (dressing room, press room, corridor; mean Y ~ 0.52)
  MODERN_BRIGHT: (over = {}) => LT({
    az: 68, el: 50, sun: '#fff4e0', sunI: 1.44, sky: '#dce6f5', ground: '#8591a3',
    hemi: 1.38, fog: '#c8d3e3', fogNear: 18, fogFar: 58, skyTop: '#9fb3cf', skyHor: '#cfd9e8',
    sat: 0.95, vig: 0.11, lift: 0.032, ext: 18, ...over
  }),
  // Sunny outdoor training pitch / daytime stadium (mean Y ~ 0.55)
  SUNNY_PITCH: (over = {}) => LT({
    az: 62, el: 48, sun: '#fff1cc', sunI: 1.46, sky: '#cde4fa', ground: '#658d60',
    hemi: 1.34, fog: '#b8d2ea', fogNear: 22, fogFar: 68, skyTop: '#6da8dc', skyHor: '#b5d1eb',
    sat: 0.95, vig: 0.11, lift: 0.028, ext: 22, ...over
  }),
  // Golden triumph / record breakthrough / trophy stage (mean Y ~ 0.54)
  GOLD_TRIUMPH: (over = {}) => LT({
    az: 64, el: 46, sun: '#ffe399', sunI: 1.56, sky: '#f5ebd4', ground: '#8f7b58',
    hemi: 1.36, fog: '#e3d5b8', fogNear: 20, fogFar: 62, skyTop: '#c49d56', skyHor: '#ebd9b2',
    sat: 0.96, vig: 0.11, lift: 0.032, ext: 20, ...over
  }),
  // ONLY dark dramatic scene (max 1 per episode: villain reveal, shock, cold rain; mean Y ~ 0.30, p1 >= 22/255)
  DARK_CLIMAX: (over = {}) => LT({
    az: 74, el: 42, sun: '#b8d0ec', sunI: 0.88, sky: '#6f85a3', ground: '#3b4d46',
    hemi: 1.08, fog: '#34445c', fogNear: 18, fogFar: 62, skyTop: '#2a384e', skyHor: '#485b75',
    sat: 0.94, vig: 0.16, lift: 0.068, ext: 22, ...over
  })
};

// Matching 2.5D character environmental lighting (envLight) profiles for puppet25d.js
// Makes real directional environment light wrap & bounce onto 2.5D head, torso, and arms.
export const ENV_LIGHTS = {
  WARM_OFFICE: (ox = 0, bounceLights = []) => ({
    keyPos: V(ox - 2.4, 3.0, 1.2), keyCol: '#ffefc2', keyInt: 0.24,
    shadCol: '#4a2b3d', shadInt: 0.17,
    rimCol: '#ffe6a6', rimInt: 0.82,
    bounceLights
  }),
  MODERN_BRIGHT: (ox = 0, bounceLights = []) => ({
    keyPos: V(ox + 0.4, 3.6, 1.4), keyCol: '#f2f7ff', keyInt: 0.20,
    shadCol: '#2e3a54', shadInt: 0.16,
    rimCol: '#eef6ff', rimInt: 0.76,
    bounceLights
  }),
  SUNNY_PITCH: (ox = 0, bounceLights = []) => ({
    keyPos: V(ox + 2.2, 4.4, 1.6), keyCol: '#fff3c4', keyInt: 0.26,
    shadCol: '#2c423b', shadInt: 0.16,
    rimCol: '#fff2b8', rimInt: 0.88,
    bounceLights: [{ pos: V(ox, -0.6, 0.4), col: '#6ec472', int: 0.12 }, ...bounceLights]
  }),
  GOLD_TRIUMPH: (ox = 0, bounceLights = []) => ({
    keyPos: V(ox + 1.8, 3.8, 1.4), keyCol: '#ffe38c', keyInt: 0.28,
    shadCol: '#472c38', shadInt: 0.17,
    rimCol: '#ffd966', rimInt: 0.92,
    bounceLights
  }),
  DARK_CLIMAX: (ox = 0, bounceLights = []) => ({
    keyPos: V(ox, 5.2, -1.6), keyCol: '#a6d0ff', keyInt: 0.22,
    shadCol: '#1b2238', shadInt: 0.22,
    rimCol: '#9fd0ff', rimInt: 0.94,
    bounceLights
  })
};

// Dynamic lighting cue helpers ("Ánh sáng biết diễn")
export function pulseLight(t, tStart, freq = 12, lo = 0.2, hi = 1.6) {
  if (t < tStart) return lo;
  return lo + (hi - lo) * (0.5 + 0.5 * Math.sin((t - tStart) * freq));
}

export function surgeLight(t, tHit, base = 1.0, peak = 1.85, attack = 0.18, decay = 0.85) {
  const dt = t - tHit;
  if (dt <= 0) return base;
  if (dt < attack) return base + (peak - base) * (dt / attack);
  return base + (peak - base) * Math.exp(-(dt - attack) / Math.max(0.05, decay));
}
