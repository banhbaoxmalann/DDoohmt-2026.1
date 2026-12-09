import { CONFIG } from '../config.js';

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  // Nội suy Quintic mượt (đạo hàm liên tục bậc 2)
  const ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const uz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4) {
  let value = 0;
  let amplitude = 1.0;
  let frequency = 0.045;
  for (let i = 0; i < octaves; i++) {
    value += (valueNoise2D(x * frequency, z * frequency) * 2.0 - 1.0) * amplitude;
    frequency *= 2.05;
    amplitude *= 0.48;
  }
  return value;
}

/**
 * Độ cao mặt đáy biển tại tọa độ (x, z).
 * Vùng tâm (r < innerRadius) gợn cát nhẹ; vành ngoài nâng lên thành lòng chảo 360°.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const { innerRadius, outerRadius } = CONFIG.world;

  // Giữ tâm gần camera bằng phẳng để không che tầm nhìn
  const centerFade = Math.min(1.0, r / 8.0);
  const dunes = fbm2D(x, z, 4) * 1.45 * centerFade;

  // Độ dốc lòng chảo hướng tâm ở vùng ngoài
  const rimT = Math.max(0, (r - innerRadius) / (outerRadius - innerRadius));
  const basinRim = 18.0 * rimT * rimT;

  // Gợn nhấp nhô vách đá lớn ở rìa xa để phá vỡ đường chân trời phẳng
  const ridgeWave = Math.max(0, rimT) * fbm2D(x * 0.45 + 19.0, z * 0.45 - 7.0, 3) * 5.0;

  return dunes + basinRim + ridgeWave;
}

/**
 * Xấp xỉ vector pháp tuyến địa hình bằng sai phân hữu hạn trung tâm.
 */
export function getTerrainNormal(x, z, eps = 0.25) {
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1.0;
  return [nx / len, ny / len, nz / len];
}
