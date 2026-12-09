import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { JellyfishGroup } from './Jellyfish.js';
import { FishFlock } from './FishFlock.js';
import { MegaFauna } from './MegaFauna.js';

export class MarineLife {
  constructor(obstacles = []) {
    this.group = new THREE.Group();
    this.obstacles = obstacles;

    const w = CONFIG.wildlife;
    this.directionBias = new THREE.Vector3(...w.directionBias);
    this.biasStrength = w.biasStrength;
    this.avoidCamera = true;

    this.jellyfish = new JellyfishGroup(w.jellyfishCount);
    this.fishFlock = new FishFlock(w.fishCount);
    this.megaFauna = new MegaFauna(w);

    this.group.add(this.jellyfish.group);
    this.group.add(this.fishFlock.group);
    this.group.add(this.megaFauna.group);
  }

  setDensity({ fish, sharks, whales }) {
    if (fish !== undefined) this.fishFlock.setCount(fish);
    if (sharks !== undefined || whales !== undefined) {
      this.megaFauna.setCounts(
        sharks ?? this.megaFauna.sharks.length,
        whales ?? this.megaFauna.whales.length
      );
    }
  }

  // Đặt hướng bơi ưu tiên theo góc phương vị (độ) và độ mạnh (0 = bơi hoàn toàn tự do mọi hướng)
  setFlowDirection(headingDeg, strength, verticalTilt = 0) {
    const rad = THREE.MathUtils.degToRad(headingDeg);
    this.directionBias.set(Math.sin(rad), verticalTilt, Math.cos(rad));
    this.biasStrength = strength;
  }

  update(elapsedTime, deltaTime) {
    const steerCtx = {
      directionBias: this.directionBias,
      biasStrength: this.biasStrength,
      obstacles: this.obstacles,
      avoidCamera: this.avoidCamera,
    };
    this.jellyfish.update(elapsedTime, deltaTime);
    this.fishFlock.update(elapsedTime, deltaTime, steerCtx);
    this.megaFauna.update(elapsedTime, deltaTime, steerCtx);
  }
}