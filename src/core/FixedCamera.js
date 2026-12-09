import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class FixedCamera {
  constructor(domElement) {
    this.domElement = domElement;
    this.enabled = true;

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.1,
      CONFIG.world.farPlane
    );
    this.camera.position.set(...CONFIG.world.cameraPos);
    // Thứ tự YXZ: xoay ngang (Yaw) quanh trục Y thế giới trước, rồi mới ngẩng/cúi (Pitch)
    this.camera.rotation.order = 'YXZ';

    this.yaw = 0;
    this.pitch = -0.05;
    this.maxPitch = THREE.MathUtils.degToRad(80);
    this.sensitivity = 0.0028;

    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.keys = new Set();
    this.raycaster = new THREE.Raycaster();

    this._bindEvents();
    this._applyRotation();
  }

  _bindEvents() {
    this.domElement.addEventListener('pointerdown', (e) => {
      if (!this.enabled || document.pointerLockElement === this.domElement) return;
      this.isDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      if (document.pointerLockElement === this.domElement) {
        this.yaw -= e.movementX * this.sensitivity;
        this.pitch -= e.movementY * this.sensitivity;
      } else if (this.isDragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.yaw += dx * this.sensitivity;
        this.pitch += dy * this.sensitivity;
      } else {
        return;
      }
      this.pitch = THREE.MathUtils.clamp(this.pitch, -this.maxPitch, this.maxPitch);
      this._applyRotation();
    });

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  requestPointerLock() {
    this.domElement.requestPointerLock?.();
  }

  _applyRotation() {
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(deltaTime) {
    if (!this.enabled) return;

    const rotSpeed = 1.4 * deltaTime;
    let moved = false;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) { this.yaw += rotSpeed; moved = true; }
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) { this.yaw -= rotSpeed; moved = true; }
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) { this.pitch += rotSpeed; moved = true; }
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) { this.pitch -= rotSpeed; moved = true; }

    if (moved) {
      this.pitch = THREE.MathUtils.clamp(this.pitch, -this.maxPitch, this.maxPitch);
      this._applyRotation();
    }
  }

  onResize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  // Sẵn sàng cho Giai đoạn 6: chuyển tọa độ màn hình chuẩn hóa [-1, 1] thành tia bắn cá
  getAimRay(ndcX = 0, ndcY = 0) {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    return this.raycaster.ray;
  }

  getAnglesDeg() {
    const yawDeg = ((THREE.MathUtils.radToDeg(this.yaw) % 360) + 360) % 360;
    const pitchDeg = THREE.MathUtils.radToDeg(this.pitch);
    return { yawDeg: Math.round(yawDeg), pitchDeg: Math.round(pitchDeg) };
  }
}