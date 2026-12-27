import * as THREE from 'three';
import { getTerrainHeight } from '../world/terrainMath.js';

export class JellyfishGroup {
  constructor(count = 8) {
    this.group = new THREE.Group();
    this.jellies = [];

    const bellGeo = new THREE.SphereGeometry(0.65, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const coreGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const tentacleGeo = new THREE.CylinderGeometry(0.015, 0.005, 1.8, 5, 6);
    tentacleGeo.translate(0, -0.9, 0);

    const palette = [0x00f0ff, 0xc084fc, 0x38bdf8, 0x2dd4bf];

    for (let i = 0; i < count; i++) {
      const hex = palette[i % palette.length];
      const root = new THREE.Group();

      const bellMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 1.55,
        transparent: true,
        opacity: 0.58,
        roughness: 0.2,
        side: THREE.DoubleSide,
      });
      const bell = new THREE.Mesh(bellGeo, bellMat);
      root.add(bell);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 2.8,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 0.1;
      root.add(core);

      const tentacles = [];
      for (let t = 0; t < 6; t++) {
        const a = (t / 6) * Math.PI * 2;
        const tentacle = new THREE.Mesh(tentacleGeo, bellMat);
        tentacle.position.set(Math.cos(a) * 0.25, 0.05, Math.sin(a) * 0.25);
        root.add(tentacle);
        tentacles.push(tentacle);
      }

      const angle = (i / count) * Math.PI * 2 + 0.4;
      const radius = 10 + (i % 3) * 5.5;
      const baseX = Math.cos(angle) * radius;
      const baseZ = Math.sin(angle) * radius;
      const minY = getTerrainHeight(baseX, baseZ) + 2.8;
      const baseY = minY + 1.5 + (i % 4) * 1.4;

      const scale = 0.75 + (i % 3) * 0.32;
      root.scale.setScalar(scale);
      root.position.set(baseX, baseY, baseZ);
      this.group.add(root);

      this.jellies.push({
        root,
        bell,
        tentacles,
        angle,
        radius,
        baseY,
        phase: i * 1.35,
        speed: 0.04 + (i % 3) * 0.015,
      });
    }
  }

  update(elapsedTime) {
    for (const j of this.jellies) {
      const a = j.angle + elapsedTime * j.speed;
      const x = Math.cos(a) * j.radius;
      const z = Math.sin(a) * j.radius;
      const pulse = Math.sin(elapsedTime * 2.1 + j.phase);

      // Co bóp tán dù và nhấp nhô lên xuống
      j.bell.scale.set(1.0 + pulse * 0.14, 1.0 - pulse * 0.16, 1.0 + pulse * 0.14);
      const y = Math.max(getTerrainHeight(x, z) + 2.5, j.baseY + Math.sin(elapsedTime * 0.7 + j.phase) * 1.2);
      j.root.position.set(x, y, z);

      for (let t = 0; t < j.tentacles.length; t++) {
        j.tentacles[t].rotation.x = Math.sin(elapsedTime * 2.4 + j.phase + t) * 0.25;
        j.tentacles[t].rotation.z = Math.cos(elapsedTime * 2.0 + j.phase + t) * 0.25;
      }
    }
  }
}
