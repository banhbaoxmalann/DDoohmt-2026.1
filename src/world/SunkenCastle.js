import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { CONFIG } from '../config.js';
import { getTerrainHeight } from './terrainMath.js';

export class SunkenCastle {
  constructor() {
    this.group = new THREE.Group();
    this.loader = new GLTFLoader();

    const { x, z, rotationY, scale } = CONFIG.castle;
    const baseY = getTerrainHeight(x, z) - 0.8;

    this.root = new THREE.Group();
    this.root.position.set(x, baseY, z);
    this.root.rotation.y = rotationY;
    this.root.scale.setScalar(scale);
    this.group.add(this.root);

    // Khai báo khối cầu vật cản để cá mập, cá voi và cá tự né lâu đài
    this.obstacle = {
      center: new THREE.Vector3(x, baseY + 6.5 * scale, z),
      radius: 11.5 * scale,
    };

    this._buildProceduralCastle();
  }

  _loadCastleTextures() {
    const texLoader = new THREE.TextureLoader();
    const exrLoader = new EXRLoader();

    const configureTex = (tex, isColor = false) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 2);
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    };

    const diffUrl = new URL('../textures/ancient_city/broken_wall_diff_4k.jpg', import.meta.url).href;
    const roughUrl = new URL('../textures/ancient_city/broken_wall_rough_4k.jpg', import.meta.url).href;
    const normUrl = new URL('../textures/ancient_city/broken_wall_nor_gl_4k.exr', import.meta.url).href;

    const map = configureTex(texLoader.load(diffUrl, undefined, undefined, () => {}), true);
    const roughnessMap = configureTex(texLoader.load(roughUrl, undefined, undefined, () => {}), false);

    return { map, roughnessMap, exrLoader, normUrl, configureTex };
  }

  _buildProceduralCastle() {
    const { map, roughnessMap, exrLoader, normUrl, configureTex } = this._loadCastleTextures();

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x4d748a,
      map,
      roughnessMap,
      roughness: 0.92,
      metalness: 0.08,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x2b4659,
      map,
      roughnessMap,
      roughness: 0.96,
      metalness: 0.05,
    });

    // Nạp normal map EXR bất đồng bộ (nếu lỗi vẫn chạy bình thường với map & roughnessMap)
    exrLoader.load(
      normUrl,
      (normalTex) => {
        configureTex(normalTex, false);
        stoneMat.normalMap = normalTex;
        stoneMat.normalScale = new THREE.Vector2(0.7, 0.7);
        stoneMat.needsUpdate = true;
        darkStoneMat.normalMap = normalTex;
        darkStoneMat.normalScale = new THREE.Vector2(0.7, 0.7);
        darkStoneMat.needsUpdate = true;
      },
      undefined,
      () => {}
    );
    this.glowMat = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: new THREE.Color(0x00e5ff),
      emissiveIntensity: 2.3,
      roughness: 0.25,
    });

    // 1. Nền đá bậc thang cắm sâu xuống đáy biển
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15, 2.6, 13), darkStoneMat);
    plinth.position.y = 1.0;
    this.root.add(plinth);

    // 2. Điện chính (Keep) ở trung tâm
    const keep = new THREE.Mesh(new THREE.BoxGeometry(8.2, 7.8, 7.2), stoneMat);
    keep.position.set(0, 5.8, -0.8);
    this.root.add(keep);

    // Mái vòm nhọn trung tâm
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 5.2, 6), darkStoneMat);
    spire.position.set(0, 12.2, -0.8);
    this.root.add(spire);

    // 3. Tường thành và lỗ châu mai phía trước
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.8, 1.4), stoneMat);
    leftWall.position.set(-4.3, 4.4, 4.8);
    this.root.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.8, 1.4), stoneMat);
    rightWall.position.set(4.3, 4.4, 4.8);
    this.root.add(rightWall);

    // Lỗ châu mai (battlements)
    const merlonGeo = new THREE.BoxGeometry(0.9, 0.9, 1.5);
    for (let i = -6; i <= 6; i += 2) {
      if (Math.abs(i) < 2) continue;
      const m = new THREE.Mesh(merlonGeo, darkStoneMat);
      m.position.set(i, 7.1, 4.8);
      this.root.add(m);
    }

    // 4. Cổng vòm phát sáng dẫn vào điện chính
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.45, 8, 18, Math.PI), darkStoneMat);
    arch.position.set(0, 4.2, 4.8);
    this.root.add(arch);

    const portalGlow = new THREE.Mesh(new THREE.CircleGeometry(1.75, 18), this.glowMat);
    portalGlow.position.set(0, 3.8, 4.6);
    portalGlow.material = this.glowMat.clone();
    portalGlow.material.transparent = true;
    portalGlow.material.opacity = 0.65;
    portalGlow.material.side = THREE.DoubleSide;
    this.root.add(portalGlow);

    // 5. Bốn tháp canh ở 4 góc (một tháp hơi đổ nghiêng tạo vẻ cổ đại)
    const towerCoords = [
      [-6.5, 4.8, 9.2, 0],
      [6.5, 4.8, 8.6, 0.06],
      [-6.2, -5.2, 10.6, -0.04],
      [6.2, -5.2, 7.4, 0.08], // Tháp bị gãy đỉnh
    ];
    for (let i = 0; i < towerCoords.length; i++) {
      const [tx, tz, th, tilt] = towerCoords[i];
      const towerGroup = new THREE.Group();
      towerGroup.position.set(tx, 1.5, tz);
      towerGroup.rotation.z = tilt;

      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.85, th, 10), stoneMat);
      body.position.y = th * 0.5;
      towerGroup.add(body);

      if (i !== 3) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 3.4, 10), darkStoneMat);
        roof.position.y = th + 1.65;
        towerGroup.add(roof);
      }

      // Cửa sổ phát quang trên mỗi tháp
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.4, 0.25), this.glowMat);
      win.position.set(0, th * 0.68, 1.58);
      towerGroup.add(win);

      this.root.add(towerGroup);
    }

    // 6. Tinh thể phát sáng trôi lơ lửng trên đỉnh tháp chính + 1 đèn điểm chiếu sáng nhẹ
    this.crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), this.glowMat);
    this.crystal.position.set(0, 16.5, -0.8);
    this.root.add(this.crystal);

    const beaconLight = new THREE.PointLight(0x00e5ff, 14, 28, 1.8);
    beaconLight.position.set(0, 8.0, 3.5);
    this.root.add(beaconLight);
  }

  // Cho phép thay thế bằng file lâu đài .glb dựng sẵn từ Blender
  async replaceWithGLB(url, scale = 1.0) {
    const gltf = await this.loader.loadAsync(url);
    this.root.clear();
    gltf.scene.scale.setScalar(scale);
    this.root.add(gltf.scene);
  }

  update(elapsedTime) {
    if (this.crystal) {
      this.crystal.rotation.y = elapsedTime * 0.85;
      this.crystal.position.y = 16.5 + Math.sin(elapsedTime * 1.6) * 0.55;
    }
    if (this.glowMat) {
      this.glowMat.emissiveIntensity = 2.0 + 0.6 * Math.sin(elapsedTime * 1.4);
    }
  }
}
