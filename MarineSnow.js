import * as THREE from 'three';

/**
 * Tạo texture 2D trên Canvas cho tuyết biển (chấm mềm) hoặc bong bóng (viền sáng rỗng tâm).
 */
function createParticleTexture(isBubble) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  if (isBubble) {
    grad.addColorStop(0.0, 'rgba(191, 245, 255, 0.0)');
    grad.addColorStop(0.45, 'rgba(191, 245, 255, 0.18)');
    grad.addColorStop(0.76, 'rgba(191, 245, 255, 0.85)');
    grad.addColorStop(1.0, 'rgba(191, 245, 255, 0.0)');
  } else {
    grad.addColorStop(0.0, 'rgba(115, 217, 255, 0.9)');
    grad.addColorStop(0.5, 'rgba(115, 217, 255, 0.35)');
    grad.addColorStop(1.0, 'rgba(115, 217, 255, 0.0)');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Nội suy đường cong Bezier bậc 3 trên CPU cho từng tọa độ (x, y, z).
 */
function evalCubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const b0 = u * u * u;
  const b1 = 3 * u * u * t;
  const b2 = 3 * u * t * t;
  const b3 = t * t * t;
  return b0 * p0 + b1 * p1 + b2 * p2 + b3 * p3;
}

function createParticleGroup(count, isBubble, size, opacity) {
  const positions = new Float32Array(count * 3);
  const particles = [];

  for (let i = 0; i < count; i++) {
    const x0 = (Math.random() - 0.5) * 56.0;
    const z0 = (Math.random() - 0.5) * 56.0;
    const yStart = isBubble ? -2.0 : 24.0;
    const yEnd = isBubble ? 24.0 : -2.0;

    // 4 điểm điều khiển Bezier bậc 3 tạo quỹ đạo lượn nhẹ
    const swayX = (Math.random() - 0.5) * 4.5;
    const swayZ = (Math.random() - 0.5) * 4.5;
    const p = {
      t: Math.random(),
      speed: isBubble ? 0.035 + Math.random() * 0.035 : 0.008 + Math.random() * 0.012,
      px: [x0, x0 + swayX, x0 - swayX, x0 + (Math.random() - 0.5) * 2.0],
      py: [yStart, yStart + (yEnd - yStart) * 0.33, yStart + (yEnd - yStart) * 0.66, yEnd],
      pz: [z0, z0 + swayZ, z0 - swayZ, z0 + (Math.random() - 0.5) * 2.0],
    };
    particles.push(p);

    positions[i * 3] = evalCubicBezier(p.px[0], p.px[1], p.px[2], p.px[3], p.t);
    positions[i * 3 + 1] = evalCubicBezier(p.py[0], p.py[1], p.py[2], p.py[3], p.t);
    positions[i * 3 + 2] = evalCubicBezier(p.pz[0], p.pz[1], p.pz[2], p.pz[3], p.t);
  }

  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  geo.setAttribute('position', posAttr);

  const mat = new THREE.PointsMaterial({
    size,
    map: createParticleTexture(isBubble),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return { points, posAttr, particles };
}

export class MarineSnow {
  constructor(count = 1100) {
    this.group = new THREE.Group();
    this.lastTime = 0;

    const bubbleCount = Math.floor(count * 0.2);
    const snowCount = count - bubbleCount;

    this.snowGroup = createParticleGroup(snowCount, false, 0.24, 0.6);
    this.bubbleGroup = createParticleGroup(bubbleCount, true, 0.42, 0.78);

    this.group.add(this.snowGroup.points);
    this.group.add(this.bubbleGroup.points);
  }

  _updateGroup(groupData, dt) {
    const { posAttr, particles } = groupData;
    const arr = posAttr.array;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.t = (p.t + dt * p.speed) % 1.0;

      arr[i * 3] = evalCubicBezier(p.px[0], p.px[1], p.px[2], p.px[3], p.t);
      arr[i * 3 + 1] = evalCubicBezier(p.py[0], p.py[1], p.py[2], p.py[3], p.t);
      arr[i * 3 + 2] = evalCubicBezier(p.pz[0], p.pz[1], p.pz[2], p.pz[3], p.t);
    }

    posAttr.needsUpdate = true;
  }

  update(elapsedTime) {
    const dt = Math.min(0.05, Math.max(0, elapsedTime - this.lastTime));
    this.lastTime = elapsedTime;

    this._updateGroup(this.snowGroup, dt);
    this._updateGroup(this.bubbleGroup, dt);
  }
}
