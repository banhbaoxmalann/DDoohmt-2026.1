import { CONFIG } from '../config.js';

/**
 * Deterministic PRNG (Mulberry32) so terrain and ReefBuilder layout match across runs.
 */
export function createPRNG(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Voronoi seed sites (x, z, height) distributed across the seabed
const VORONOI_SITES = (() => {
  const rand = createPRNG(1337);
  const sites = [];
  const span = CONFIG.world.outerRadius * 1.1;
  for (let i = 0; i < 96; i++) {
    sites.push({
      x: (rand() * 2 - 1) * span,
      z: (rand() * 2 - 1) * span,
      h: (rand() * 2 - 1) * 1.35,
    });
  }
  return sites;
})();

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothStep(edge0, edge1, value) {
  const t = clamp01((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Voronoi cell height interpolation:
 * Finds the 2 nearest Voronoi sites (d1, d2) and smoothly blends across cell borders.
 */
function voronoiTerrainOffset(x, z) {
  let d1 = Infinity;
  let d2 = Infinity;
  let h1 = 0;
  let h2 = 0;

  for (let i = 0; i < VORONOI_SITES.length; i++) {
    const site = VORONOI_SITES[i];
    const d = Math.hypot(x - site.x, z - site.z);
    if (d < d1) {
      d2 = d1;
      h2 = h1;
      d1 = d;
      h1 = site.h;
    } else if (d < d2) {
      d2 = d;
      h2 = site.h;
    }
  }

  const edgeT = smoothStep(0, 8.0, d2 - d1);
  const blend = 0.5 + 0.5 * edgeT;
  return h2 * (1 - blend) + h1 * blend;
}

/**
 * Gentle directional sand ripples using basic sine waves.
 */
function getSandRipples(x, z) {
  const angle = 0.48;
  const coord = x * Math.cos(angle) + z * Math.sin(angle);
  return Math.sin(coord * 0.65) * 0.12 + Math.sin(coord * 1.3) * 0.035;
}

/**
 * Seabed height at (x, z) using basic Voronoi regions, sine ripples, and a smooth basin rim.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const { innerRadius, outerRadius } = CONFIG.world;

  // Keep the starting camera area relatively flat
  const centerFade = smoothStep(3, 11, r);
  const dunes = (voronoiTerrainOffset(x, z) + getSandRipples(x, z)) * centerFade;

  // Smooth outer basin rim
  const rimT = clamp01((r - innerRadius) / (outerRadius - innerRadius));
  const smoothRim = smoothStep(0, 1, rimT);
  const basinRim = 9.0 * smoothRim * smoothRim;
  const ridgeWave = smoothRim * Math.sin(x * 0.14) * Math.cos(z * 0.14) * 2.2;

  return dunes + basinRim + ridgeWave;
}

/**
 * Approximate terrain normal via central finite differences.
 */
export function getTerrainNormal(x, z, eps = 0.25) {
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const length = Math.hypot(nx, ny, nz) || 1;

  return [nx / length, ny / length, nz / length];
}
