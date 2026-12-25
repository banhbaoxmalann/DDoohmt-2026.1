import * as THREE from 'three';

function createWingInnerGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.55);
  shape.lineTo(0.85, 0.28);
  shape.lineTo(0.85, -0.35);
  shape.lineTo(0, -0.52);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 6);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createWingOuterGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.28);
  shape.quadraticCurveTo(0.65, 0.10, 1.15, -0.18);
  shape.quadraticCurveTo(0.55, -0.35, 0, -0.35);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 8);
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * Cá Đuối Manta (Manta Ray): lượn cánh 2 khớp uyển chuyển dọc theo 6 làn đường
 */
export class MantaRayGroup {
  constructor(swimLanes, count = 4) {
    this.swimLanes = swimLanes;
    this.group = new THREE.Group();
    this.targets = [];

    const bodyGeo = new THREE.SphereGeometry(0.45, 16, 12);
    bodyGeo.scale(1.15, 0.26, 1.85);

    const innerWingGeo = createWingInnerGeo();
    const outerWingGeo = createWingOuterGeo();
    const hornGeo = new THREE.ConeGeometry(0.06, 0.36, 6);
    hornGeo.rotateX(Math.PI / 2);

    const tailGeo = new THREE.CylinderGeometry(0.035, 0.006, 2.2, 6);
    tailGeo.rotateX(Math.PI / 2);
    tailGeo.translate(0, 0, -1.1);

    for (let i = 0; i < count; i++) {
      const root = new THREE.Group();

      const topMat = new THREE.MeshStandardMaterial({
        color: 0x163452,
        roughness: 0.34,
        metalness: 0.28,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x06192c),
        emissiveIntensity: 0.28,
      });

      const accentMat = new THREE.MeshStandardMaterial({
        color: 0x7ec4d8,
        roughness: 0.4,
        metalness: 0.15,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x13384a),
        emissiveIntensity: 0.24,
      });

      const body = new THREE.Mesh(bodyGeo, topMat);
      root.add(body);

      const belly = new THREE.Mesh(bodyGeo, accentMat);
      belly.scale.set(0.88, 0.65, 0.88);
      belly.position.y = -0.05;
      root.add(belly);

      // Hai sừng miệng đặc trưng của cá đuối Manta
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(hornGeo, topMat);
        horn.position.set(side * 0.24, -0.02, 0.85);
        horn.rotation.y = side * -0.18;
        root.add(horn);
      }

      // Đôi cánh 2 khớp (cánh trong + đầu cánh) vỗ lượn sóng mềm mại
      const wings = [];
      for (const side of [-1, 1]) {
        const innerPivot = new THREE.Group();
        innerPivot.position.set(side * 0.34, 0, 0.08);
        const innerMesh = new THREE.Mesh(innerWingGeo, topMat);
        if (side < 0) innerMesh.scale.x = -1;
        innerPivot.add(innerMesh);

        const outerPivot = new THREE.Group();
        outerPivot.position.set(side * 0.84, 0, 0);
        const outerMesh = new THREE.Mesh(outerWingGeo, topMat);
        if (side < 0) outerMesh.scale.x = -1;
        outerPivot.add(outerMesh);

        innerPivot.add(outerPivot);
        root.add(innerPivot);
        wings.push({ side, innerPivot, outerPivot });
      }

      // Đuôi roi dài mảnh
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, -0.01, -0.75);
      const tail = new THREE.Mesh(tailGeo, topMat);
      tailPivot.add(tail);
      root.add(tailPivot);

      const scale = 1.1 + (i % 2) * 0.22;
      root.scale.setScalar(scale);
      this.group.add(root);

      const laneIndex = (i * 2) % 6;
      const halfL = swimLanes.halfLength;

      this.targets.push({
        id: `manta_${i}`,
        name: 'Manta Ray',
        isBoss: false,
        root,
        wings,
        tailPivot,
        flashMaterials: [topMat, accentMat],
        baseEmissives: [0.28, 0.24],
        glowColor: 0x38bdf8,
        laneIndex,
        s: -halfL + i * 22 + 8,
        speed: 3.4 + (i % 3) * 0.4,
        radialOffset: -0.6 + (i % 2) * 2.0,
        baseY: 7.4 + (i % 3) * 1.6,
        phase: i * 1.85,
        scale,
        hitRadius: 1.9 * scale,
        maxHp: 2,
        hp: 2,
        points: 60,
        alive: true,
        respawnTimer: 0,
        hitFlash: 0,
        nextPos: new THREE.Vector3(),
      });
    }
  }

  getTargets() {
    return this.targets;
  }

  _evalPos(m, s, t, outVec) {
    const waveY = Math.sin(t * 1.0 + m.phase) * 0.95;
    return this.swimLanes.samplePosition(m.laneIndex, s, m.radialOffset, m.baseY, waveY, outVec);
  }

  update(elapsedTime, delta) {
    const halfL = this.swimLanes.halfLength;
    for (const m of this.targets) {
      if (!m.alive) {
        m.respawnTimer -= delta;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.s = -halfL - 3.0;
          m.laneIndex = (m.laneIndex + 1) % 6;
          m.root.visible = true;
        }
        continue;
      }

      m.s += m.speed * delta;
      if (m.s > halfL) {
        m.s = -halfL;
        m.laneIndex = (m.laneIndex + 1) % 6;
      }

      this._evalPos(m, m.s, elapsedTime, m.root.position);
      this._evalPos(m, m.s + 0.6, elapsedTime + 0.1, m.nextPos);
      m.root.lookAt(m.nextPos);

      // Lượn cánh sóng đôi (cánh ngoài trễ pha so với cánh trong)
      const w = elapsedTime * 2.7 + m.phase;
      for (const wg of m.wings) {
        wg.innerPivot.rotation.z = Math.sin(w) * 0.32 * wg.side;
        wg.outerPivot.rotation.z = Math.sin(w - 0.85) * 0.42 * wg.side;
      }
      m.tailPivot.rotation.x = Math.sin(w - 1.2) * 0.14;

      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - delta * 4.5);
        m.flashMaterials.forEach((mat, idx) => {
          mat.emissiveIntensity = m.baseEmissives[idx] + m.hitFlash * 3.0;
        });
      }
    }
  }
}