export const CONFIG = {
  world: {
    cameraPos: [0, 2.5, 0],
    safeRadius: 4.5,
    visionRadius: 20.0,
    innerRadius: 32.0,
    outerRadius: 74.0,
    skyRadius: 95.0,
    farPlane: 120.0,
  },
  lanes: {
    count: 6,
    halfLength: 48.0,
    baseTangentDist: 17.0,
  },
  colors: {
    abyssalBottom: 0x01060f,
    horizonNavy: 0x031426,
    zenithCyan: 0x0c4a66,
    fogColor: 0x031426,
    fogDensity: 0.024,
    // Hệ số suy giảm Beer-Lambert (Đỏ mất nhanh nhất -> Lục -> Lam)
    beerLambertSigma: [0.055, 0.026, 0.017],
    bioPalette: [0x00f0ff, 0x2979ff, 0xa855f7, 0x10f5cc],
  },
  bloom: {
    threshold: 1.0,
    strength: 0.85,
    radius: 0.45,
  },
  castle: {
    x: 0,
    z: -24,
    rotationY: 0.18,
    scale: 1.0,
  },
  wildlife: {
    fishCount: 45,
    sharkCount: 5,
    whaleCount: 2,
    jellyfishCount: 10,
    // Vector hướng bơi ưu tiên (0, 0, 0 = bơi tự do mọi hướng 360°)
    directionBias: [0, 0, 0],
    biasStrength: 0.0,
  },
};