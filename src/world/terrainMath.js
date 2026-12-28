import { CONFIG } from '../config.js';

/**
 * Bộ sinh số ngẫu nhiên tất định (Mulberry32) để mọi máy tạo cùng địa hình.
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

// Tập điểm hạt giống Voronoi (x, z, độ cao) phủ vùng đáy biển
const VORONOI_SITES = (() => {
  const rand = createPRNG(1337);
  const sites = [];
  const span = CONFIG.world.outerRadius * 1.1;
  for (let i = 0; i < 96; i++) {
    sites.push({
      x: (rand() * 2 - 1) * span,
      z: (rand() * 2 - 1) * span,
      h: (rand() * 2 - 1) * 1.6,
    });
  }
  return sites;
})();

/**
 * Tính độ cao dựa trên lưới vùng Voronoi:
 * Tìm 2 điểm hạt giống gần nhất (d1, d2) và nội suy mượt qua ranh giới vùng.
 */
function voronoiTerrainOffset(x, z) {
  let d1 = Infinity;
  let d2 = Infinity;
  let h1 = 0;
  let h2 = 0;

  for (let i = 0; i < VORONOI_SITES.length; i++) {
    const site = VORONOI_SITES[i];
    const dx = x - site.x;
    const dz = z - site.z;
    const d = Math.hypot(dx, dz);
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

  // Pha trộn mượt giữa 2 vùng Voronoi lân cận để tránh bậc thang sắc cạnh
  const edgeDist = Math.min(1.0, (d2 - d1) / 6.0);
  const t = 0.5 + 0.5 * edgeDist;
  return h2 * (1 - t) + h1 * t;
}

/**
 * Độ cao mặt đáy biển tại tọa độ (x, z).
 * Vùng tâm (r < innerRadius) gợn cát nhẹ theo Voronoi; vành ngoài nâng lên thành lòng chảo 360°.
 */
export function getTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  const { innerRadius, outerRadius } = CONFIG.world;

  // Giữ tâm gần camera bằng phẳng để không che tầm nhìn
  const centerFade = Math.min(1.0, r / 8.0);
  const dunes = voronoiTerrainOffset(x, z) * centerFade;

  // Độ dốc lòng chảo hướng tâm ở vùng ngoài
  const rimT = Math.max(0, (r - innerRadius) / (outerRadius - innerRadius));
  const basinRim = 18.0 * rimT * rimT;

  // Nhấp nhô vách đá ở rìa xa bằng gợn sóng lượng giác đơn giản
  const ridgeWave = Math.max(0, rimT) * (Math.sin(x * 0.14) * Math.cos(z * 0.14)) * 3.2;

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
