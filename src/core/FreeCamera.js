import * as THREE from 'three';
import { CONFIG } from '../config.js';

export class FreeCamera {
  constructor(domElement) {
    this.domElement = domElement;
    this.enabled = false;

    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.2,
      260
    );
    this.camera.rotation.order = 'YXZ';

    this.yaw = 0;
    this.pitch = -0.62;
    this.maxPitch = THREE.MathUtils.degToRad(88);
    this.sensitivity = 0.003;
    this.moveSpeed = 20;

    this.isDragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.keys = new Set();

    this._fwd = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);

    this.resetOverview();
    this._bindEvents();
  }

  // Góc nhìn bao quát toàn bộ lòng chảo, lâu đài và tầng nước trên cao
  resetOverview() {
    this.camera.position.set(0, 44, 58);
    this.yaw = 0;
    this.pitch = -0.62;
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

    this.domElement.addEventListener('wheel', (e) => {
      if (!this.enabled) return;
      this.camera.getWorldDirection(this._fwd);
      this.camera.position.addScaledVector(this._fwd, -e.deltaY * 0.025);
    }, { passive: true });

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  _applyRotation() {
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(deltaTime) {
    if (!this.enabled) return;

    const boost = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.4 : 1.0;
    const step = this.moveSpeed * boost * deltaTime;

    this.camera.getWorldDirection(this._fwd);
    this._right.crossVectors(this._fwd, this._up).normalize();

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) this.camera.position.addScaledVector(this._fwd, step);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) this.camera.position.addScaledVector(this._fwd, -step);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) this.camera.position.addScaledVector(this._right, step);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) this.camera.position.addScaledVector(this._right, -step);
    if (this.keys.has('KeyE') || this.keys.has('Space')) this.camera.position.y += step;
    if (this.keys.has('KeyQ') || this.keys.has('ControlLeft')) this.camera.position.y -= step;

    // Giữ camera trong phạm vi hợp lý quanh bản đồ
    const maxR = CONFIG.world.outerRadius + 25;
    const r = Math.hypot(this.camera.position.x, this.camera.position.z);
    if (r > maxR) {
      this.camera.position.x *= maxR / r;
      this.camera.position.z *= maxR / r;
    }
    this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, 1.5, 85);
  }

  onResize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  getAnglesDeg() {
    const yawDeg = ((THREE.MathUtils.radToDeg(this.yaw) % 360) + 360) % 360;
    const pitchDeg = THREE.MathUtils.radToDeg(this.pitch);
    return { yawDeg: Math.round(yawDeg), pitchDeg: Math.round(pitchDeg) };
  }
}