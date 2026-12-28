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
