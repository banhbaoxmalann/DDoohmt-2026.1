import * as THREE from 'three';

function createMermaidFlukeGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.45, 0.18, 0.98, -0.05, 1.12, -0.58);
  shape.bezierCurveTo(0.68, -0.35, 0.25, -0.25, 0, -0.44);
  shape.bezierCurveTo(-0.25, -0.25, -0.68, -0.35, -1.12, -0.58);
  shape.bezierCurveTo(-0.98, -0.05, -0.45, 0.18, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 14);
  geo.rotateX(Math.PI / 2); // Nằm ngang như vây đuôi nàng tiên cá
  return geo;
}

function createLimbSegment(p0, p1, r0, r1, mat) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r1, r0, len, 10);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(p0).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function createHipFinGeo() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.36, -0.15, 0.28, -0.62);
  shape.quadraticCurveTo(0.10, -0.44, 0, -0.54);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateX(Math.PI / 2);
  return geo;
}

/**
 * BOSS Mermaid (Procedural 3D):
 * - Tông màu sáng ngọc trai, tóc san hô / vàng rực, đuôi ngọc bích & lam ngọc lấp lánh
 * - Khi bơi hai tay xuôi mềm mại về phía sau dọc theo hông (-Z)
 * - Đuôi 4 khớp uốn lượn sóng kiểu cá heo + đèn chiếu sáng dịu đi kèm
 */
export class MermaidBoss {
  constructor(swimLanes, count = 2) {
    this.swimLanes = swimLanes;
    this.group = new THREE.Group();
    this.targets = [];

    const flukeGeo = createMermaidFlukeGeo();
    const hipFinGeo = createHipFinGeo();
    const eyeGeo = new THREE.SphereGeometry(0.028, 8, 8);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

    for (let i = 0; i < count; i++) {
      const root = new THREE.Group();

      // Bảng màu sáng rực rỡ, nổi bật rõ ràng dưới nước biển sâu
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0xffe2d1,
        roughness: 0.42,
        metalness: 0.05,
        emissive: new THREE.Color(0xffd6c2),
        emissiveIntensity: 0.42,
      });

      const hairColor = i === 0 ? 0xff6b81 : 0xffe066; // Tóc hồng san hô sáng / vàng nắng sáng
      const hairMat = new THREE.MeshStandardMaterial({
        color: hairColor,
        roughness: 0.45,
        metalness: 0.15,
        emissive: new THREE.Color(hairColor),
        emissiveIntensity: 0.55,
      });

      const tailColor = i === 0 ? 0x2ef2d5 : 0x56ccf2; // Vảy ngọc bích sáng / xanh thiên thanh sáng
      const tailMat = new THREE.MeshStandardMaterial({
        color: tailColor,
        roughness: 0.22,
        metalness: 0.42,
        emissive: new THREE.Color(i === 0 ? 0x1ee6c8 : 0x38bdf8),
        emissiveIntensity: 0.65,
      });

      const finColor = i === 0 ? 0x99fff0 : 0xb8ecff;
      const finMat = new THREE.MeshStandardMaterial({
        color: finColor,
        roughness: 0.2,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(i === 0 ? 0x5efce8 : 0x67d8ff),
        emissiveIntensity: 0.95,
      });

      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        roughness: 0.2,
        metalness: 0.82,
        emissive: new THREE.Color(0xffc107),
        emissiveIntensity: 0.72,
      });

      // --- PHẦN THÂN TRÊN (HƯỚNG ĐẦU VỀ +Z) ---
      const upperBody = new THREE.Group();
      root.add(upperBody);

      // Đầu, mắt & cổ
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
      head.position.set(0, 0.22, 1.08);
      upperBody.add(head);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(side * 0.08, 0.24, 1.25);
        upperBody.add(eye);
      }

      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.2, 10), skinMat);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(0, 0.17, 0.90);
      upperBody.add(neck);

      // Vương miện ngọc trai vàng sáng
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 8, 18, Math.PI), goldMat);
      tiara.position.set(0, 0.34, 1.12);
      tiara.rotation.x = -0.35;
      upperBody.add(tiara);

      // Mái tóc bồng bềnh nhiều lọn bay ngược về sau (-Z)
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), hairMat);
      hairCap.position.set(0, 0.25, 1.02);
      hairCap.scale.set(1.05, 0.95, 1.15);
      upperBody.add(hairCap);

      const hairPivot = new THREE.Group();
      hairPivot.position.set(0, 0.28, 0.90);
      const hairStrands = [];
      for (let h = -2; h <= 2; h++) {
        const strandGeo = new THREE.ConeGeometry(0.095 - Math.abs(h) * 0.01, 1.12 - Math.abs(h) * 0.08, 7);
        strandGeo.rotateX(-Math.PI / 2);
        strandGeo.translate(0, 0, -0.52);
        const strand = new THREE.Mesh(strandGeo, hairMat);
        strand.position.set(h * 0.075, 0.02 - Math.abs(h) * 0.02, 0);
        hairPivot.add(strand);
        hairStrands.push(strand);
      }
      upperBody.add(hairPivot);

      // Ngực, Áo vỏ sò & Eo
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
      torso.scale.set(1.05, 0.72, 1.55);
      torso.position.set(0, 0.10, 0.56);
      upperBody.add(torso);

      for (const side of [-1, 1]) {
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.098, 10, 10), goldMat);
        shell.scale.set(1.0, 0.75, 1.1);
        shell.position.set(side * 0.105, 0.01, 0.62);
        upperBody.add(shell);
      }

      const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.45, 12), skinMat);
      waist.rotation.x = Math.PI / 2;
      waist.position.set(0, 0.08, 0.14);
      upperBody.add(waist);

      // --- ĐÔI TAY XUÔI VỀ PHÍA SAU (-Z) KHI BƠI ---
      const arms = [];
      for (const side of [-1, 1]) {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.23, 0.12, 0.70);

        const pShoulder = new THREE.Vector3(0, 0, 0);
        const pElbow    = new THREE.Vector3(side * 0.24, -0.05, -0.34); // Khuỷu tay hướng ra sau & mở nhẹ
        const pHand     = new THREE.Vector3(side * 0.34, -0.02, -0.74); // Bàn tay lướt dọc về phía hông

        // Khớp vai & khuỷu bo tròn cho liền mạch
        const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
        armPivot.add(shoulderJoint);
        const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
        elbowJoint.position.copy(pElbow);
        armPivot.add(elbowJoint);

        armPivot.add(createLimbSegment(pShoulder, pElbow, 0.058, 0.046, skinMat));
        armPivot.add(createLimbSegment(pElbow, pHand, 0.045, 0.032, skinMat));

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
        hand.scale.set(0.85, 0.45, 1.55);
        hand.position.copy(pHand);
        armPivot.add(hand);

        upperBody.add(armPivot);
        arms.push({ pivot: armPivot, side });
      }

      // Đai hông ngọc trai vàng
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.034, 8, 16), goldMat);
      belt.position.set(0, 0.06, -0.08);
      upperBody.add(belt);

      // --- PHẦN ĐUÔI CÁ 4 KHỚP UỐN LƯỢN SÓNG ---
      const tailSeg1 = new THREE.Group();
      tailSeg1.position.set(0, 0.06, -0.08);
      const tMesh1 = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.175, 0.62, 14), tailMat);
      tMesh1.rotation.x = Math.PI / 2;
      tMesh1.position.z = -0.31;
      tailSeg1.add(tMesh1);

      // Vòng viền ánh vàng trang trí thân đuôi
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 6, 16), goldMat);
      band1.position.z = -0.58;
      tailSeg1.add(band1);

      // Vây hông hai bên
      const hipL = new THREE.Mesh(hipFinGeo, finMat);
      hipL.position.set(0.18, 0, -0.05);
      tailSeg1.add(hipL);
      const hipR = new THREE.Mesh(hipFinGeo, finMat);
      hipR.scale.x = -1;
      hipR.position.set(-0.18, 0, -0.05);
      tailSeg1.add(hipR);
      root.add(tailSeg1);

      const tailSeg2 = new THREE.Group();
      tailSeg2.position.set(0, 0, -0.60);
      const tMesh2 = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.125, 0.62, 12), tailMat);
      tMesh2.rotation.x = Math.PI / 2;
      tMesh2.position.z = -0.31;
      tailSeg2.add(tMesh2);
      tailSeg1.add(tailSeg2);

      const tailSeg3 = new THREE.Group();
      tailSeg3.position.set(0, 0, -0.60);
      const tMesh3 = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.065, 0.56, 10), tailMat);
      tMesh3.rotation.x = Math.PI / 2;
      tMesh3.position.z = -0.28;
      tailSeg3.add(tMesh3);
      tailSeg2.add(tailSeg3);

      // Vây đuôi quạt rộng lấp lánh
      const flukePivot = new THREE.Group();
      flukePivot.position.set(0, 0, -0.52);
      const fluke = new THREE.Mesh(flukeGeo, finMat);
      fluke.scale.set(1.15, 1.0, 1.25);
      flukePivot.add(fluke);
      tailSeg3.add(flukePivot);

      // Đèn dịu đi kèm giúp màu sắc nàng tiên cá sáng rực rỡ dưới nền nước tối
      const bossLight = new THREE.PointLight(i === 0 ? 0x7efce8 : 0x93c5fd, 3.2, 11, 2);
      bossLight.position.set(0, 1.1, 0.4);
      root.add(bossLight);

      const scale = 1.45;
      root.scale.setScalar(scale);
      this.group.add(root);

      const laneIndex = i === 0 ? 0 : 3;

      this.targets.push({
        id: `mermaid_${i}`,
        name: 'Mermaid (BOSS)',
        isBoss: true,
        root,
        upperBody,
        hairStrands,
        arms,
        tailSeg1,
        tailSeg2,
        tailSeg3,
        flukePivot,
        flashMaterials: [skinMat, hairMat, tailMat, finMat, goldMat],
        baseEmissives: [0.42, 0.55, 0.65, 0.95, 0.72],
        glowColor: i === 0 ? 0x2ef2d5 : 0x56ccf2,
        laneIndex,
        s: i === 0 ? -12.0 : -32.0,
        speed: 3.1 + i * 0.35,
        radialOffset: -1.8,
        baseY: 5.0 + i * 1.6,
        phase: i * 2.4,
        scale,
        hitRadius: 2.35,
        hitboxOffsetsZ: [1.1, 0.0, -1.3],
        hitboxRadii: [1.05, 1.2, 1.15],
        maxHp: 5,
        hp: 5,
        points: 300,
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
    const waveY = Math.sin(t * 1.15 + m.phase) * 1.05;
    const swayR = Math.sin(t * 0.55 + m.phase) * 0.85;
    return this.swimLanes.samplePosition(m.laneIndex, s, m.radialOffset + swayR, m.baseY, waveY, outVec);
  }

  update(elapsedTime, delta) {
    const halfL = this.swimLanes.halfLength;
    for (const m of this.targets) {
      if (!m.alive) {
        m.respawnTimer -= delta;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.s = -halfL - 4.0;
          m.laneIndex = (m.laneIndex + 2) % 6;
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

      // Chuyển động sóng kiểu cá heo truyền từ thân trên xuống vây đuôi
      const w = elapsedTime * 3.8 + m.phase;
      m.upperBody.rotation.x = Math.sin(w) * 0.08;
      m.tailSeg1.rotation.x = Math.sin(w - 0.6) * 0.24;
      m.tailSeg2.rotation.x = Math.sin(w - 1.3) * 0.34;
      m.tailSeg3.rotation.x = Math.sin(w - 2.0) * 0.42;
      m.flukePivot.rotation.x = Math.sin(w - 2.6) * 0.48;

      // Đôi tay xuôi ra sau khẽ dập dềnh mềm mại theo dòng nước
      for (const a of m.arms) {
        a.pivot.rotation.y = Math.sin(w - 0.5) * 0.12 * a.side;
        a.pivot.rotation.x = Math.sin(w - 0.4) * 0.14;
      }
      m.hairStrands.forEach((st, idx) => {
        st.rotation.x = Math.sin(w - idx * 0.45) * 0.16;
        st.rotation.y = Math.cos(w * 0.7 + idx) * 0.10;
      });

      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - delta * 4.5);
        m.flashMaterials.forEach((mat, idx) => {
          mat.emissiveIntensity = m.baseEmissives[idx] + m.hitFlash * 2.8;
        });
      }
    }
  }
}