import * as THREE from 'three';
import { getTerrainHeight } from '../world/terrainMath.js';

const _steer = new THREE.Vector3();
const _desired = new THREE.Vector3();
const _toObs = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();

/**
 * Sinh vị trí ngẫu nhiên đều trong thể tích cột nước 3D (mọi góc 360° & mọi độ cao).
 */
export function sampleWaterVolume({ minRadius, maxRadius, minHeightAboveFloor, maxAltitude }) {
  const u = Math.random();
  const r = Math.sqrt(minRadius * minRadius + u * (maxRadius * maxRadius - minRadius * minRadius));
  const theta = Math.random() * Math.PI * 2;
  const x = Math.cos(theta) * r;
  const z = Math.sin(theta) * r;

  const floorY = getTerrainHeight(x, z) + minHeightAboveFloor;
  const ceilingY = Math.max(floorY + 2.0, maxAltitude);
  const y = floorY + Math.random() * (ceilingY - floorY);

  return new THREE.Vector3(x, y, z);
}

/**
 * Vector hướng ngẫu nhiên đồng đều trên mặt cầu 3D (bơi về mọi hướng).
 */
export function randomDirection3D(verticalScale = 0.45) {
  const theta = Math.random() * Math.PI * 2;
  const vy = (Math.random() * 2 - 1) * verticalScale;
  return new THREE.Vector3(Math.cos(theta), vy, Math.sin(theta)).normalize();
}

export class SteeringAgent {
  constructor(opts) {
    this.bounds = {
      minRadius: opts.minRadius ?? 5,
      maxRadius: opts.maxRadius ?? 52,
      minHeightAboveFloor: opts.minHeightAboveFloor ?? 2.0,
      maxAltitude: opts.maxAltitude ?? 30.0,
    };

    this.speed = opts.speed ?? 3.5;
    this.turnRate = opts.turnRate ?? 1.8;
    this.wanderStrength = opts.wanderStrength ?? 0.9;
    this.verticalLimit = opts.verticalLimit ?? 0.42; // Hạn chế chúi đầu thẳng đứng 90°

    this.position = sampleWaterVolume(this.bounds);
    this.velocity = randomDirection3D(this.verticalLimit).multiplyScalar(this.speed);
    this.wanderDir = randomDirection3D(this.verticalLimit);
    this.wanderTimer = Math.random() * 3.0;
    this.quaternion = new THREE.Quaternion();

    this._syncInitialOrientation();
  }

  _syncInitialOrientation() {
    _dummy.position.copy(this.position);
    _targetPos.copy(this.position).add(this.velocity);
    _dummy.lookAt(_targetPos);
    this.quaternion.copy(_dummy.quaternion);
  }

  update(deltaTime, { directionBias, biasStrength = 0, obstacles = [], avoidCamera = false } = {}) {
    // 1. Cập nhật hướng lượn ngẫu nhiên 3D theo chu kỳ mượt
    this.wanderTimer -= deltaTime;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = 1.5 + Math.random() * 3.2;
      this.wanderDir.copy(randomDirection3D(this.verticalLimit));
    }

    _steer.copy(this.wanderDir).multiplyScalar(this.wanderStrength);

    // 2. Cộng hướng ưu tiên (nếu người dùng muốn điều chỉnh luồng di cư)
    if (directionBias && biasStrength > 0 && directionBias.lengthSq() > 0.0001) {
      _desired.copy(directionBias).normalize().multiplyScalar(biasStrength);
      _steer.add(_desired);
    }

    // 3. Lực giữ sinh vật trong lòng chảo 360° (bán kính ngoài)
    const r = Math.hypot(this.position.x, this.position.z);
    if (r > this.bounds.maxRadius) {
      const pull = (r - this.bounds.maxRadius) * 0.45 + 1.2;
      _steer.x -= (this.position.x / r) * pull;
      _steer.z -= (this.position.z / r) * pull;
    }

    // Né vùng sát camera cố định (0, 2.5, 0) để không đâm vào ống kính
    if (avoidCamera && r < this.bounds.minRadius && this.position.y < 6.5) {
      const push = (this.bounds.minRadius - r) * 0.8 + 1.0;
      const nx = r > 0.01 ? this.position.x / r : 1;
      const nz = r > 0.01 ? this.position.z / r : 0;
      _steer.x += nx * push;
      _steer.z += nz * push;
    }

    // 4. Né đáy biển và giới hạn trần mặt nước
    const floorY = getTerrainHeight(this.position.x, this.position.z) + this.bounds.minHeightAboveFloor;
    if (this.position.y < floorY) {
      _steer.y += (floorY - this.position.y) * 1.4 + 1.5;
    } else if (this.position.y > this.bounds.maxAltitude) {
      _steer.y -= (this.position.y - this.bounds.maxAltitude) * 1.1 + 1.0;
    }

    // 5. Né vật cản kiến trúc (lâu đài dưới đáy biển)
    for (const obs of obstacles) {
      _toObs.subVectors(this.position, obs.center);
      const dist = _toObs.length();
      if (dist < obs.radius && dist > 0.001) {
        const push = ((obs.radius - dist) / obs.radius) * 4.5 + 1.2;
        _steer.addScaledVector(_toObs.divideScalar(dist), push);
      }
    }

    // Tích phân vận tốc và chuẩn hóa về tốc độ bơi đặc trưng
    this.velocity.addScaledVector(_steer, deltaTime * this.turnRate);
    const maxVy = this.speed * this.verticalLimit;
    this.velocity.y = THREE.MathUtils.clamp(this.velocity.y, -maxVy, maxVy);

    if (this.velocity.lengthSq() > 0.0001) {
      this.velocity.normalize().multiplyScalar(this.speed);
    }

    this.position.addScaledVector(this.velocity, deltaTime);

    // Chặn cứng lần cuối để không bao giờ xuyên xuống dưới mặt cát
    const hardFloor = getTerrainHeight(this.position.x, this.position.z) + 0.9;
    if (this.position.y < hardFloor) this.position.y = hardFloor;

    // 6. Xoay mượt hướng đầu (+Z) về phía vận tốc bằng Quaternion Slerp
    _dummy.position.copy(this.position);
    _targetPos.copy(this.position).add(this.velocity);
    _dummy.lookAt(_targetPos);
    this.quaternion.slerp(_dummy.quaternion, Math.min(1, deltaTime * (this.turnRate * 2.2)));
  }
}