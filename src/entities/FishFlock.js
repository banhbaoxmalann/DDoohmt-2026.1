import * as THREE from 'three';

/**
 * Tạo hình học thân cá thuôn mượt (streamlined teardrop ellipsoid) hướng đầu về +Z, đuôi về -Z
 */
function createSculptedFishBodyGeo() {
  const geo = new THREE.SphereGeometry(0.32, 18, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Kéo dài theo trục Z, làm dẹt hai bên hông (X), thon nhọn về phía đuôi (-Z)
    const nz = z / 0.32; // [-1, 1]
    const tailTaper = nz < 0 ? 1.0 - Math.pow(-nz, 1.4) * 0.72 : 1.0 - Math.pow(nz, 2.2) * 0.38;
    x *= 0.42 * tailTaper;
    y *= 0.88 * tailTaper;
    z *= 2.15;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Vây đuôi chẻ hình lưỡi liềm mềm mại
function createForkedTailGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(-0.18, 0.28, -0.42, 0.38);
  shape.quadraticCurveTo(-0.28, 0.08, -0.20, 0.0);
  shape.quadraticCurveTo(-0.28, -0.08, -0.42, -0.38);
  shape.quadraticCurveTo(-0.18, -0.28, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 8);
  // Xoay -90° quanh Y: x âm (-0.42) chuyển thành z âm (-0.42, hướng đuôi về sau)
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// Vây lưng uốn lượn
function createDorsalFinGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0.22, 0.0);
  shape.quadraticCurveTo(0.02, 0.28, -0.30, 0.22);
  shape.quadraticCurveTo(-0.22, 0.06, -0.32, 0.0);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 8);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

// Vây ngực hai bên (mở rộng ra +X để khi xoay quanh Y vây hướng ra ngoài & xuôi về sau)
function createPectoralFinGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.14, 0.08, 0.28, -0.02);
  shape.quadraticCurveTo(0.16, -0.14, 0, -0.06);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 6);
}

/**
 * Loài phát sáng #2: Đàn cá Neon phát quang sinh học bơi theo 6 làn đường quanh vòng tầm nhìn
 */
export class FishFlock {
  constructor(swimLanes, count = 24) {
    this.swimLanes = swimLanes;
    this.group = new THREE.Group();
    this.targets = [];

    const bodyGeo = createSculptedFishBodyGeo();
    const tailGeo = createForkedTailGeo();
    const dorsalGeo = createDorsalFinGeo();
    const pecGeo = createPectoralFinGeo();
    const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
    const pupilGeo = new THREE.SphereGeometry(0.024, 6, 6);

    const stripeGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.03, 0.48),
        new THREE.Vector3(0, 0.05, 0.10),
        new THREE.Vector3(0, 0.02, -0.35),
        new THREE.Vector3(0, 0.0, -0.58),
      ]),
      14,
      0.026,
      6,
      false
    );

    const glowPalette = [
      { body: 0x0b3a5e, glow: 0x00f0ff, bodyEI: 0.55, finEI: 1.55 }, // Electric Cyan
      { body: 0x123663, glow: 0x38bdf8, bodyEI: 0.72, finEI: 2.15 }, // Sky Neon
      { body: 0x0c474f, glow: 0x10f5cc, bodyEI: 0.55, finEI: 1.55 }, // Bioluminescent Aqua
      { body: 0x2c1d63, glow: 0x818cf8, bodyEI: 0.90, finEI: 2.85 }, // Deep Indigo Glow
    ];

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe2f8ff, roughness: 0.2 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x020617 });

    for (let i = 0; i < count; i++) {
      const pal = glowPalette[i % glowPalette.length];
      const root = new THREE.Group();

      const bodyMat = new THREE.MeshStandardMaterial({
        color: pal.body,
        emissive: new THREE.Color(pal.glow),
        emissiveIntensity: pal.bodyEI,
        roughness: 0.25,
        metalness: 0.25,
      });

      const glowFinMat = new THREE.MeshStandardMaterial({
        color: pal.glow,
        emissive: new THREE.Color(pal.glow),
        emissiveIntensity: pal.finEI, // Balanced per color so every neon fish glows crisply
        transparent: true,
        opacity: 0.85,
        roughness: 0.18,
        side: THREE.DoubleSide,
      });

      const body = new THREE.Mesh(bodyGeo, bodyMat);
      root.add(body);

      // Hai dải sọc phát quang dọc hai bên thân cá
      const leftStripe = new THREE.Mesh(stripeGeo, glowFinMat);
      leftStripe.position.x = 0.115;
      root.add(leftStripe);

      const rightStripe = new THREE.Mesh(stripeGeo, glowFinMat);
      rightStripe.position.x = -0.115;
      root.add(rightStripe);

      // Vây lưng phát quang
      const dorsal = new THREE.Mesh(dorsalGeo, glowFinMat);
      dorsal.position.set(0, 0.19, 0.02);
      root.add(dorsal);

      // Vây đuôi chẻ phát quang (xoay quanh gốc đuôi)
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.58);
      const tailMesh = new THREE.Mesh(tailGeo, glowFinMat);
      tailPivot.add(tailMesh);
      root.add(tailPivot);

      // Vây ngực hai bên vỗ nhịp nhàng
      const leftFin = new THREE.Mesh(pecGeo, glowFinMat);
      leftFin.position.set(0.11, -0.06, 0.16);
      leftFin.rotation.set(0.25, 0.55, -0.2);
      root.add(leftFin);

      const rightFin = new THREE.Mesh(pecGeo, glowFinMat);
      rightFin.position.set(-0.11, -0.06, 0.16);
      rightFin.scale.x = -1;
      rightFin.rotation.set(0.25, -0.55, 0.2);
      root.add(rightFin);

      // Đôi mắt
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
        eye.position.set(side * 0.095, 0.07, 0.44);
        root.add(eye);
        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.position.set(side * 0.115, 0.075, 0.465);
        root.add(pupil);
      }

      const scale = 0.85 + (i % 4) * 0.18;
      root.scale.setScalar(scale);
      this.group.add(root);

      const laneIndex = i % 6; // Chia đều thành 6 đàn nhỏ trên 6 đường
      const memberInLane = Math.floor(i / 6);
      const halfL = swimLanes.halfLength;

      this.targets.push({
        id: `neon_fish_${i}`,
        name: 'Glowing Fish',
        isBoss: false,
        root,
        tailPivot,
        leftFin,
        rightFin,
        flashMaterials: [bodyMat, glowFinMat],
        baseEmissives: [pal.bodyEI, pal.finEI],
        glowColor: pal.glow,
        laneIndex,
        s: -halfL + ((memberInLane * 14 + laneIndex * 9) % (halfL * 2)),
        speed: 4.2 + (i % 4) * 0.65,
        radialOffset: ((memberInLane % 3) - 1) * 1.45,
        baseY: 2.8 + (laneIndex % 3) * 1.5 + (memberInLane % 2) * 0.9,
        phase: i * 1.15,
        scale,
        hitRadius: 0.85 * scale,
        maxHp: 1,
        hp: 1,
        points: 15,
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

  _evalPos(f, s, t, outVec) {
    const wobbleR = Math.sin(t * 1.1 + f.phase) * 0.7;
    const waveY = Math.sin(t * 1.4 + f.phase) * 0.55;
    return this.swimLanes.samplePosition(f.laneIndex, s, f.radialOffset + wobbleR, f.baseY, waveY, outVec);
  }

  update(elapsedTime, delta) {
    const halfL = this.swimLanes.halfLength;
    for (const f of this.targets) {
      if (!f.alive) {
        f.respawnTimer -= delta;
        if (f.respawnTimer <= 0) {
          f.alive = true;
          f.hp = f.maxHp;
          f.s = -halfL - Math.random() * 4.0;
          f.laneIndex = (f.laneIndex + 1) % 6;
          f.root.visible = true;
        }
        continue;
      }

      f.s += f.speed * delta;
      if (f.s > halfL) {
        f.s = -halfL;
      }

      this._evalPos(f, f.s, elapsedTime, f.root.position);
      this._evalPos(f, f.s + 0.5, elapsedTime + 0.08, f.nextPos);
      f.root.lookAt(f.nextPos);

      // Vẫy đuôi & vỗ vây ngực
      f.tailPivot.rotation.y = Math.sin(elapsedTime * 12.5 + f.phase) * 0.45;
      const finFlap = Math.sin(elapsedTime * 7.5 + f.phase) * 0.28;
      f.leftFin.rotation.y = 0.55 + finFlap;
      f.rightFin.rotation.y = -0.55 - finFlap;

      if (f.hitFlash > 0) {
        f.hitFlash = Math.max(0, f.hitFlash - delta * 5.0);
        f.flashMaterials.forEach((m, idx) => {
          m.emissiveIntensity = f.baseEmissives[idx] + f.hitFlash * 4.0;
        });
      }
    }
  }
}