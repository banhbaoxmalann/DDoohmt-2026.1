import * as THREE from 'three';

/**
 * Loài phát sáng #1: Sứa phát quang sinh học trôi dọc theo 6 làn đường quanh vòng tầm nhìn
 */
export class JellyfishGroup {
  constructor(swimLanes, count = 9) {
    this.swimLanes = swimLanes;
    this.group = new THREE.Group();
    this.targets = [];

    const bellGeo = new THREE.SphereGeometry(0.68, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const rimGeo = new THREE.TorusGeometry(0.64, 0.045, 8, 24);
    rimGeo.rotateX(Math.PI / 2);
    const coreGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const tentacleGeo = new THREE.CylinderGeometry(0.018, 0.004, 2.0, 5, 8);
    tentacleGeo.translate(0, -1.0, 0);

    const palette = [
      { hex: 0x00f0ff, bellEI: 1.55, coreEI: 2.10 }, // Electric Cyan
      { hex: 0xc084fc, bellEI: 2.65, coreEI: 3.15 }, // Bioluminescent Purple
      { hex: 0x38bdf8, bellEI: 2.15, coreEI: 2.60 }, // Sky Neon
      { hex: 0x2dd4bf, bellEI: 1.90, coreEI: 2.40 }, // Seafoam Teal
    ];

    for (let i = 0; i < count; i++) {
      const p = palette[i % palette.length];
      const hex = p.hex;
      const root = new THREE.Group();

      const bellMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: p.bellEI, // Balanced luminance per color for strong Bloom glow
        transparent: true,
        opacity: 0.65,
        roughness: 0.18,
        side: THREE.DoubleSide,
      });
      const bell = new THREE.Mesh(bellGeo, bellMat);
      root.add(bell);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(hex),
        emissiveIntensity: p.coreEI,
      });
      const rim = new THREE.Mesh(rimGeo, coreMat);
      rim.position.y = -0.18;
      bell.add(rim);

      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.y = 0.12;
      root.add(core);

      const tentacles = [];
      for (let t = 0; t < 8; t++) {
        const a = (t / 8) * Math.PI * 2;
        const r = t % 2 === 0 ? 0.34 : 0.18;
        const tentacle = new THREE.Mesh(tentacleGeo, bellMat);
        tentacle.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r);
        root.add(tentacle);
        tentacles.push(tentacle);
      }

      const scale = 0.85 + (i % 3) * 0.25;
      root.scale.setScalar(scale);
      this.group.add(root);

      const laneIndex = i % 6;
      const halfL = swimLanes.halfLength;

      this.targets.push({
        id: `jelly_${i}`,
        name: 'Glowing Jellyfish',
        isBoss: false,
        root,
        bell,
        tentacles,
        flashMaterials: [bellMat, coreMat],
        baseEmissives: [p.bellEI, p.coreEI],
        glowColor: hex,
        laneIndex,
        s: -halfL + ((i * 19) % (halfL * 2)),
        speed: 1.45 + (i % 3) * 0.35,
        radialOffset: ((i % 3) - 1) * 2.2,
        baseY: 5.5 + (i % 4) * 1.4,
        phase: i * 1.35,
        scale,
        hitRadius: 1.05 * scale,
        maxHp: 1,
        hp: 1,
        points: 30,
        alive: true,
        respawnTimer: 0,
        hitFlash: 0,
      });
    }
  }

  getTargets() {
    return this.targets;
  }

  update(elapsedTime, delta) {
    const halfL = this.swimLanes.halfLength;
    for (const j of this.targets) {
      if (!j.alive) {
        j.respawnTimer -= delta;
        if (j.respawnTimer <= 0) {
          j.alive = true;
          j.hp = j.maxHp;
          j.s = -halfL - Math.random() * 5.0;
          j.laneIndex = (j.laneIndex + 2) % 6;
          j.root.visible = true;
        }
        continue;
      }

      j.s += j.speed * delta;
      if (j.s > halfL) j.s = -halfL;

      const pulse = Math.sin(elapsedTime * 2.2 + j.phase);
      j.bell.scale.set(1.0 + pulse * 0.14, 1.0 - pulse * 0.16, 1.0 + pulse * 0.14);

      const waveY = Math.sin(elapsedTime * 0.85 + j.phase) * 1.1;
      this.swimLanes.samplePosition(j.laneIndex, j.s, j.radialOffset, j.baseY, waveY, j.root.position);

      for (let t = 0; t < j.tentacles.length; t++) {
        j.tentacles[t].rotation.x = Math.sin(elapsedTime * 2.5 + j.phase + t) * 0.28;
        j.tentacles[t].rotation.z = Math.cos(elapsedTime * 2.0 + j.phase + t) * 0.28;
      }

      if (j.hitFlash > 0) {
        j.hitFlash = Math.max(0, j.hitFlash - delta * 5.0);
        j.flashMaterials.forEach((m, idx) => {
          m.emissiveIntensity = j.baseEmissives[idx] + j.hitFlash * 4.5;
        });
      }
    }
  }
}