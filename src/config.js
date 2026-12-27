export const CONFIG = {
  world: {
    cameraPos: [0, 2.6, 0],
    safeRadius: 4.8,
    visionRadius: 20.0,     // Radius of the "vision circle" intersected by the 6 swim lanes
    innerRadius: 34.0,
    outerRadius: 76.0,
    skyRadius: 96.0,
    farPlane: 125.0,
  },
  lanes: {
    count: 6,               // 6 straight swim lanes surrounding the vision circle
    halfLength: 48.0,       // Spawn in fog (-48) -> swim across vision circle -> fade into fog (+48)
    baseTangentDist: 17.0,  // Perpendicular distance from camera to each swim lane
  },
  weapon: {
    bulletSpeed: 46.0,      // Physical projectile speed underwater
    fireCooldown: 0.16,     // Cooldown between shots (seconds)
    maxBulletDist: 70.0,
    comboWindow: 3.0,       // Time window to maintain combo streak (seconds)
  },
  colors: {
    abyssalBottom: 0x01060f,
    horizonNavy: 0x031426,
    zenithCyan: 0x0c4a66,
    fogColor: 0x031426,
    fogDensity: 0.022,
    // Beer-Lambert attenuation coefficients (Red absorbs fastest -> Green -> Blue)
    beerLambertSigma: [0.052, 0.025, 0.016],
    bioPalette: [0x00f0ff, 0x2979ff, 0xa855f7, 0x10f5cc],
  },
  bloom: {
    threshold: 0.68,
    strength: 0.62,
    radius: 0.42,
  },
  castle: {
    x: 0,
    z: -28,
    rotationY: 0.25,
    scale: 0.85,
  },
};
