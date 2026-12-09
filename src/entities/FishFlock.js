import * as THREE from 'three';
import { SteeringAgent } from './SteeringAgent.js';

export class FishFlock {
  constructor(count = 45) {
    this.group = new THREE.Group();
    this.fishes = [];

    this.bodyGeo = new THREE.ConeGeometry(0.14, 0.62, 8);
    // Xoay chóp đầu về trục +Z theo quy ước
    this.bodyGeo.rotateX(Math.PI / 2);

    this.tailGeo = new THREE.ConeGeometry(0.12, 0.28, 4);
    this.tailGeo.rotateX(-Math.PI / 2);
    this.tailGeo.translate(0, 0, -0.34);

    this.stripeGeo = new THREE.BoxGeometry(0.16, 0.04, 0.36);

    this.bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0b2c44,
      roughness: 0.35,
      metalness: 0.25,
    });
    this.glowMats = [0x00f0ff, 0x38bdf8, 0x34d399, 0xa855f7].map(
      (hex) =>
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: new THREE.Color(hex),
          emissiveIntensity: 2.2,
        })
    );

    this.setCount(count);
  }

  setCount(targetCount) {
    while (this.fishes.length > targetCount) {
      const removed = this.fishes.pop();
      this.group.remove(removed.root);
    }
    while (this.fishes.length < targetCount) {
      const i = this.fishes.length;
      const fishRoot = new THREE.Group();

      const body = new THREE.Mesh(this.bodyGeo, this.bodyMat);
      body.scale.set(0.65, 1.0, 1.0);
      fishRoot.add(body);

      const glowMat = this.glowMats[i % this.glowMats.length];
      fishRoot.add(new THREE.Mesh(this.stripeGeo, glowMat));

      const tail = new THREE.Mesh(this.tailGeo, glowMat);
      tail.scale.set(0.35, 1.1, 1.0);
      fishRoot.add(tail);

      fishRoot.scale.setScalar(0.75 + Math.random() * 0.55);

      // Spawn trải đều khắp thể tích cột nước 3D (từ sát đáy 1.5m lên tầng cao 30m)
      const agent = new SteeringAgent({
        minRadius: 5.0,
        maxRadius: 56.0,
        minHeightAboveFloor: 1.5,
        maxAltitude: 30.0,
        speed: 3.0 + Math.random() * 2.2,
        turnRate: 2.1,
        wanderStrength: 1.15,
        verticalLimit: 0.55,
      });

      fishRoot.position.copy(agent.position);
      fishRoot.quaternion.copy(agent.quaternion);
      this.group.add(fishRoot);

      this.fishes.push({
        root: fishRoot,
        tail,
        agent,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(elapsedTime, deltaTime, steerCtx) {
    for (const f of this.fishes) {
      f.agent.update(deltaTime, steerCtx);
      f.root.position.copy(f.agent.position);
      f.root.quaternion.copy(f.agent.quaternion);
      f.tail.rotation.y = Math.sin(elapsedTime * 11.5 + f.phase) * 0.42;
    }
  }
}