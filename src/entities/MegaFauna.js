import * as THREE from 'three';
import { SteeringAgent } from './SteeringAgent.js';

function createSharkMesh() {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a52,
    roughness: 0.42,
    metalness: 0.25,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x5c7f99,
    roughness: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x00f0ff,
    emissive: new THREE.Color(0x00d9ff),
    emissiveIntensity: 1.9,
  });

  // Thân chính hướng đầu về +Z
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), skinMat);
  torso.scale.set(0.85, 0.78, 3.1);
  root.add(torso);

  // Mõm nhọn phía trước (+Z)
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.3, 10), skinMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, -0.04, 2.05);
  root.add(snout);

  // Bụng sáng hơn
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), bellyMat);
  belly.scale.set(0.75, 0.45, 2.5);
  belly.position.set(0, -0.22, 0.15);
  root.add(belly);

  // Vây lưng đặc trưng của cá mập
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.15, 4), skinMat);
  dorsal.scale.set(0.28, 1.0, 1.25);
  dorsal.rotation.x = -0.38;
  dorsal.position.set(0, 0.72, 0.15);
  root.add(dorsal);

  // Hai vây ngực
  const finGeo = new THREE.ConeGeometry(0.38, 1.45, 4);
  const leftFin = new THREE.Mesh(finGeo, skinMat);
  leftFin.scale.set(0.22, 1.0, 0.9);
  leftFin.rotation.set(-0.2, 0.15, 1.25);
  leftFin.position.set(0.85, -0.22, 0.45);
  root.add(leftFin);

  const rightFin = leftFin.clone();
  rightFin.rotation.set(-0.2, -0.15, -1.25);
  rightFin.position.x = -0.85;
  root.add(rightFin);

  // Mắt & vệt mang phát quang nhẹ trong bóng tối biển sâu
  const eyeGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, glowMat);
  leftEye.position.set(0.28, 0.08, 1.55);
  root.add(leftEye);
  const rightEye = leftEye.clone();
  rightEye.position.x = -0.28;
  root.add(rightEye);

  // Cụm đuôi xoay quanh trục Y (vẫy ngang)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -1.65);

  const tailStem = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.75, 8), skinMat);
  tailStem.rotation.x = -Math.PI / 2;
  tailStem.position.z = -0.75;
  tailPivot.add(tailStem);

  const upperLobe = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 4), skinMat);
  upperLobe.scale.set(0.22, 1.0, 1.0);
  upperLobe.rotation.x = -0.65;
  upperLobe.position.set(0, 0.45, -1.75);
  tailPivot.add(upperLobe);

  const lowerLobe = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.85, 4), skinMat);
  lowerLobe.scale.set(0.22, 1.0, 1.0);
  lowerLobe.rotation.x = -2.4;
  lowerLobe.position.set(0, -0.32, -1.62);
  tailPivot.add(lowerLobe);

  root.add(tailPivot);
  return { root, tailPivot };
}

function createWhaleMesh() {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0d2642,
    roughness: 0.52,
    metalness: 0.15,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x2d5878,
    roughness: 0.65,
  });
  const bioMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 1.75,
  });

  // Thân cá voi to lớn, hướng đầu về +Z
  const torso = new THREE.Mesh(new THREE.SphereGeometry(1.65, 20, 14), bodyMat);
  torso.scale.set(1.0, 0.88, 3.25);
  root.add(torso);

  // Phần hàm dưới / bụng có rãnh sáng
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1.42, 16, 12), bellyMat);
  belly.scale.set(0.92, 0.55, 2.75);
  belly.position.set(0, -0.58, 0.75);
  root.add(belly);

  // Vệt hoa văn phát quang sinh học dọc hai bên lưng cá voi
  const stripeGeo = new THREE.BoxGeometry(0.12, 0.12, 4.4);
  const leftStripe = new THREE.Mesh(stripeGeo, bioMat);
  leftStripe.position.set(1.22, 0.45, 0.4);
  root.add(leftStripe);
  const rightStripe = leftStripe.clone();
  rightStripe.position.x = -1.22;
  root.add(rightStripe);

  // Đôi vây ngực dài đặc trưng của cá voi lưng gù
  const flipperGeo = new THREE.BoxGeometry(3.6, 0.22, 1.05);
  const leftFlipper = new THREE.Mesh(flipperGeo, bodyMat);
  leftFlipper.position.set(2.55, -0.45, 1.25);
  leftFlipper.rotation.set(0.12, -0.32, -0.25);
  root.add(leftFlipper);

  const rightFlipper = leftFlipper.clone();
  rightFlipper.position.x = -2.55;
  rightFlipper.rotation.set(0.12, 0.32, 0.25);
  root.add(rightFlipper);

  // Cụm đuôi xoay quanh trục X (đập dọc lên xuống)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0, -4.2);

  const peduncle = new THREE.Mesh(new THREE.ConeGeometry(1.05, 3.6, 12), bodyMat);
  peduncle.rotation.x = -Math.PI / 2;
  peduncle.position.z = -1.6;
  tailPivot.add(peduncle);

  // Vây đuôi nằm ngang (fluke)
  const fluke = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.35), bodyMat);
  fluke.position.set(0, 0, -3.45);
  tailPivot.add(fluke);

  const flukeTrim = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.22), bioMat);
  flukeTrim.position.set(0, 0.09, -4.05);
  tailPivot.add(flukeTrim);

  root.add(tailPivot);
  return { root, tailPivot };
}

export class MegaFauna {
  constructor(cfg) {
    this.group = new THREE.Group();
    this.sharks = [];
    this.whales = [];
    this.cfg = cfg;

    this.setCounts(cfg.sharkCount, cfg.whaleCount);
  }

  setCounts(sharkCount, whaleCount) {
    this._rebuildList(this.sharks, sharkCount, 'shark');
    this._rebuildList(this.whales, whaleCount, 'whale');
  }

  _rebuildList(list, targetCount, kind) {
    while (list.length > targetCount) {
      const removed = list.pop();
      this.group.remove(removed.mesh.root);
    }
    while (list.length < targetCount) {
      const isWhale = kind === 'whale';
      const mesh = isWhale ? createWhaleMesh() : createSharkMesh();
      const scale = isWhale ? (1.1 + Math.random() * 0.45) : (0.85 + Math.random() * 0.45);
      mesh.root.scale.setScalar(scale);

      const agent = new SteeringAgent({
        minRadius: isWhale ? 14 : 9,
        maxRadius: isWhale ? 58 : 52,
        minHeightAboveFloor: isWhale ? 9.5 : 4.2,
        maxAltitude: isWhale ? 38 : 32,
        speed: isWhale ? (2.6 + Math.random() * 0.9) : (5.2 + Math.random() * 1.8),
        turnRate: isWhale ? 0.65 : 1.55,
        wanderStrength: isWhale ? 0.55 : 0.95,
        verticalLimit: isWhale ? 0.28 : 0.42,
      });

      mesh.root.position.copy(agent.position);
      mesh.root.quaternion.copy(agent.quaternion);
      this.group.add(mesh.root);

      list.push({ mesh, agent, phase: Math.random() * Math.PI * 2 });
    }
  }

  update(elapsedTime, deltaTime, steerCtx) {
    for (const s of this.sharks) {
      s.agent.update(deltaTime, steerCtx);
      s.mesh.root.position.copy(s.agent.position);
      s.mesh.root.quaternion.copy(s.agent.quaternion);
      // Cá mập vẫy đuôi ngang quanh trục Y
      s.mesh.tailPivot.rotation.y = Math.sin(elapsedTime * 6.5 + s.phase) * 0.36;
    }

    for (const w of this.whales) {
      w.agent.update(deltaTime, steerCtx);
      w.mesh.root.position.copy(w.agent.position);
      w.mesh.root.quaternion.copy(w.agent.quaternion);
      // Cá voi đập đuôi dọc quanh trục X
      w.mesh.tailPivot.rotation.x = Math.sin(elapsedTime * 2.1 + w.phase) * 0.28;
    }
  }
}