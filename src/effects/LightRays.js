import * as THREE from 'three';

/**
 * Vẽ đoạn thẳng bằng thuật toán Bresenham vào mảng alpha 2D,
 * kết hợp làm mềm ngang (smooth falloff) để các tia sáng hòa quyện tự nhiên.
 */
function drawSoftBresenhamRay(alphaBuf, width, height, x0, y0, x1, y1, strength, spreadRadius) {
  let dx = Math.abs(x1 - x0);
  let dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    if (y0 >= 0 && y0 < height) {
      for (let ox = -spreadRadius; ox <= spreadRadius; ox++) {
        const px = (x0 + ox + width) % width;
        const t = Math.abs(ox) / spreadRadius;
        // Hàm suy giảm mượt bậc 4 (1 - t^2)^2 giúp các tia giao thoa êm
        const falloff = (1 - t * t) * (1 - t * t);
        const idx = y0 * width + px;
        alphaBuf[idx] += strength * falloff;
      }
    }
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/**
 * Làm mờ ngang (Box Blur) nhiều lượt trên CPU để 8 tia Bresenham hòa trộn thành dải sáng mịn.
 */
function blurHorizontal(alphaBuf, width, height, passes = 3) {
  const temp = new Float32Array(width * height);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let k = -2; k <= 2; k++) {
          const nx = (x + k + width) % width;
          sum += alphaBuf[row + nx];
        }
        temp[row + x] = sum / 5;
      }
    }
    alphaBuf.set(temp);
  }
}

/**
 * Tạo texture tia sáng dưới nước mượt mà trên CPU.
 */
function createLightRayTexture() {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  const data = img.data;

  // Nền sáng nhẹ liên tục để hình trụ trông như một khối ánh sáng mềm
  const alphaBuf = new Float32Array(width * height).fill(28);

  // Vẽ 8 tia sáng bằng Bresenham với độ loang rộng để hòa quyện vào nhau
  const streaks = [16, 48, 80, 112, 144, 176, 208, 240];
  for (let s = 0; s < streaks.length; s++) {
    const xStart = streaks[s];
    const xEnd = xStart + (s % 2 === 0 ? 10 : -10);
    const strength = s % 2 === 0 ? 48 : 34;
    drawSoftBresenhamRay(alphaBuf, width, height, xStart, 0, xEnd, height - 1, strength, 18);
  }

  // Trộn đều các tia bằng Box Blur ngang trên CPU
  blurHorizontal(alphaBuf, width, height, 4);

  // Áp dụng gradient dọc mượt từ mặt nước (trên) xuống đáy (dưới)
  for (let y = 0; y < height; y++) {
    const v = y / (height - 1); // 0 = đỉnh trên, 1 = đáy dưới
    const fadeTop = Math.min(1, v / 0.12);
    const fadeBottom = Math.pow(Math.max(0, 1 - v), 1.6);
    const verticalGrad = fadeTop * fadeBottom;

    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const pIdx = idx * 4;
      data[pIdx] = 255;
      data[pIdx + 1] = 255;
      data[pIdx + 2] = 255;
      data[pIdx + 3] = Math.min(255, Math.round(alphaBuf[idx] * verticalGrad));
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

export class LightRays {
  constructor(count = 7) {
    this.group = new THREE.Group();
    this.rayItems = [];

    const geo = new THREE.CylinderGeometry(1.1, 5.2, 42, 20, 1, true);
    const texture = createLightRayTexture();

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        map: texture,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

      const angle = (i / count) * Math.PI * 2 + 0.3;
      const radius = 14 + (i % 3) * 7;
      const ray = new THREE.Mesh(geo, mat);
      ray.position.set(Math.cos(angle) * radius, 17, Math.sin(angle) * radius);
      ray.rotation.z = 0.16;
      ray.rotation.x = -0.08;
      this.group.add(ray);

      this.rayItems.push({
        mesh: ray,
        mat,
        phase: i * 1.7,
        baseRotY: ray.rotation.y,
      });
    }
  }

  update(elapsedTime) {
    for (const item of this.rayItems) {
      const shimmer = 0.72 + 0.28 * Math.sin(elapsedTime * 0.55 + item.phase);
      item.mat.opacity = 0.35 * shimmer;
      item.mesh.rotation.y = item.baseRotY + Math.sin(elapsedTime * 0.18 + item.phase) * 0.08;
    }
  }
}
