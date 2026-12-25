import * as THREE from 'three';

function createSharkBodyGeo() {
  const geo = new THREE.SphereGeometry(0.48, 20, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nz = z / 0.48; // [-1, 1]
    // Mũi nhọn khí động học phía +Z, thuôn dài mạnh về phía đuôi -Z
    const taper = nz > 0 ? 1.0 - Math.pow(nz, 1.8) * 0.55 : 1.0 - Math.pow(-nz, 1.25) * 0.78;
    x *= 0.85 * taper;
    y *= 0.92 * taper;
    z *= 3.2;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSharkDorsalGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0.45, 0);
  shape.quadraticCurveTo(0.05, 0.85, -0.45, 0.95);
  shape.quadraticCurveTo(-0.22, 0.35, -0.42, 0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function createSharkPectoralGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25);
  shape.quadraticCurveTo(0.55, 0.05, 1.15, -0.45);
  shape.quadraticCurveTo(0.45, -0.35, 0, -0.35);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 8);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createSharkTailFinGeo() {
  // Đuôi cá mập đặc trưng: thùy trên dài hơn thùy dưới
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(-0.35, 0.55, -0.95, 1.05);
  shape.quadraticCurveTo(-0.55, 0.25, -0.38, 0.0);
  shape.quadraticCurveTo(-0.52, -0.25, -0.78, -0.68);
  shape.quadraticCurveTo(-0.28, -0.32, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Cá Mập Biển Sâu (không phát sáng gắt, thân xám xanh thép & bụng sáng)
 */
export class SharkGroup {
  constructor(swimLanes, count = 3) {
    this.swimLanes = swimLanes;
    this.group = new THREE.Group();
    this.targets = [];

    const bodyGeo = createSharkBodyGeo();
    const dorsalGeo = createSharkDorsalGeo();
    const pecGeo = createSharkPectoralGeo();
    const tailFinGeo = createSharkTailFinGeo();
    const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);

    for (let i = 0; i < count; i++) {
      const root = new THREE.Group();

      const backMat = new THREE.MeshStandardMaterial({
        color: 0x2c485e,
        roughness: 0.38,
        metalness: 0.28,
        emissive: new THREE.Color(0x071522),
        emissiveIntensity: 0.25,
      });

      const bellyMat = new THREE.MeshStandardMaterial({
        color: 0x9cb8c9,
        roughness: 0.45,
        metalness: 0.12,
        emissive: new THREE.Color(0x132a3a),
        emissiveIntensity: 0.2,
      });

      const finMat = new THREE.MeshStandardMaterial({
        color: 0x223b4f,
        roughness: 0.4,
        metalness: 0.25,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(0x06131f),
        emissiveIntensity: 0.22,
      });

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x050a10 });

      const body = new THREE.Mesh(bodyGeo, backMat);
      root.add(body);

      // Bụng sáng countershading
      const belly = new THREE.Mesh(bodyGeo, bellyMat);
      belly.scale.set(0.86, 0.55, 0.88);
      belly.position.set(0, -0.18, 0.05);
      root.add(belly);

      // Vây lưng nhọn cao
      const dorsal = new THREE.Mesh(dorsalGeo, finMat);
      dorsal.position.set(0, 0.34, 0.10);
      root.add(dorsal);

      // Vây ngực rộng
      const pecL = new THREE.Mesh(pecGeo, finMat);
      pecL.position.set(0.28, -0.14, 0.38);
      pecL.rotation.z = -0.22;
      root.add(pecL);

      const pecR = new THREE.Mesh(pecGeo, finMat);
      pecR.scale.x = -1;
      pecR.position.set(-0.28, -0.14, 0.38);
      pecR.rotation.z = 0.22;
      root.add(pecR);

      // Đôi mắt sát mũi
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(side * 0.22, 0.07, 1.05);
        root.add(eye);
      }

      // Đuôi 2 khúc vẫy ngang mạnh mẽ
      const tailPivot1 = new THREE.Group();
      tailPivot1.position.set(0, 0.0, -1.20);
      const peduncle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.85, 10), backMat);
      peduncle.rotation.x = Math.PI / 2;
      peduncle.position.z = -0.40;
      tailPivot1.add(peduncle);
      root.add(tailPivot1);

      const tailPivot2 = new THREE.Group();
      tailPivot2.position.set(0, 0.0, -0.78);
      const tailFin = new THREE.Mesh(tailFinGeo, finMat);
      tailPivot2.add(tailFin);
      tailPivot1.add(tailPivot2);

      const scale = 1.25 + (i % 2) * 0.2;
      root.scale.setScalar(scale);
      this.group.add(root);

      const laneIndex = (i * 2 + 1) % 6;
      const halfL = swimLanes.halfLength;

      this.targets.push({
        id: `shark_${i}`,
        name: 'Deep-Sea Shark',
        isBoss: false,
        root,
        tailPivot1,
        tailPivot2,
        flashMaterials: [backMat, bellyMat, finMat],
        baseEmissives: [0.25, 0.2, 0.22],
        glowColor: 0x38bdf8,
        laneIndex,
        s: -halfL + i * 28,
        speed: 4.5 + i * 0.45,
        radialOffset: 2.2, // Tuần tra phía ngoài nhẹ của làn
        baseY: 6.2 + (i % 2) * 2.2,
        phase: i * 2.1,
        scale,
        hitRadius: 2.3,
        hitboxOffsetsZ: [1.1, 0.0, -1.4],
        hitboxRadii: [1.0, 1.25, 1.1],
        maxHp: 3,
        hp: 3,
        points: 100,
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

  _evalPos(sObj, s, t, outVec) {
    const waveY = Math.sin(t * 0.7 + sObj.phase) * 0.75;
    const swayR = Math.sin(t * 0.5 + sObj.phase) * 0.6;
    return this.swimLanes.samplePosition(sObj.laneIndex, s, sObj.radialOffset + swayR, sObj.baseY, waveY, outVec);
  }

  update(elapsedTime, delta) {
    const halfL = this.swimLanes.halfLength;
    for (const sh of this.targets) {
      if (!sh.alive) {
        sh.respawnTimer -= delta;
        if (sh.respawnTimer <= 0) {
          sh.alive = true;
          sh.hp = sh.maxHp;
          sh.s = -halfL - 3.0;
          sh.laneIndex = (sh.laneIndex + 1) % 6;
          sh.root.visible = true;
        }
        continue;
      }

      sh.s += sh.speed * delta;
      if (sh.s > halfL) {
        sh.s = -halfL;
        sh.laneIndex = (sh.laneIndex + 2) % 6;
      }

      this._evalPos(sh, sh.s, elapsedTime, sh.root.position);
      this._evalPos(sh, sh.s + 0.7, elapsedTime + 0.1, sh.nextPos);
      sh.root.lookAt(sh.nextPos);

      // Chuyển động vẫy đuôi ngang đặc trưng của cá mập
      const w = elapsedTime * 5.2 + sh.phase;
      sh.tailPivot1.rotation.y = Math.sin(w) * 0.24;
      sh.tailPivot2.rotation.y = Math.sin(w - 0.8) * 0.36;

      if (sh.hitFlash > 0) {
        sh.hitFlash = Math.max(0, sh.hitFlash - delta * 4.5);
        sh.flashMaterials.forEach((m, idx) => {
          m.emissiveIntensity = sh.baseEmissives[idx] + sh.hitFlash * 3.2;
        });
      }
    }
  }
}