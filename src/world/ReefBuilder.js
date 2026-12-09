import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from '../config.js';
import { getTerrainHeight, fbm2D } from './terrainMath.js';

// Bộ sinh số ngẫu nhiên tất định để mọi máy đều ra cùng một bố cục san hô
function createPRNG(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createDisplacedRockGeometry(radius, detail, seedOffset) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm2D(x * 3.2 + seedOffset, z * 3.2 + y * 2.1 - seedOffset, 3);
    const scale = 1.0 + n * 0.28;
    pos.setXYZ(i, x * scale, y * scale * 0.78, z * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

export class ReefBuilder {
  constructor() {
    this.group = new THREE.Group();
    this.loader = new GLTFLoader();
    this.pulsingMaterials = [];
    this.rand = createPRNG(4242);

    this._buildRimRocks();
    this._buildMidgroundRocks();
    this._buildBioluminescentCorals();
  }

  _buildRimRocks() {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x0b1f33,
      roughness: 0.95,
      metalness: 0.05,
    });
    const baseGeos = [
      createDisplacedRockGeometry(1.0, 2, 11),
      createDisplacedRockGeometry(1.0, 2, 37),
    ];

    // Vành đai cột đá/khối đá lớn 360° phá vỡ đường chân trời
    const count = 34;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (this.rand() - 0.5) * 0.14;
      const radius = 38 + this.rand() * 26;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = getTerrainHeight(x, z);

      const rock = new THREE.Mesh(baseGeos[i % baseGeos.length], rockMat);
      const sx = 3.5 + this.rand() * 5.5;
      const sy = 4.5 + this.rand() * 9.0;
      const sz = 3.5 + this.rand() * 5.5;
      rock.scale.set(sx, sy, sz);
      rock.position.set(x, y + sy * 0.25, z);
      rock.rotation.y = this.rand() * Math.PI * 2;
      this.group.add(rock);
    }
  }

  _buildMidgroundRocks() {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x132f45,
      roughness: 0.9,
      metalness: 0.08,
    });
    const geo = createDisplacedRockGeometry(1.0, 2, 73);
    const count = 42;
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const angle = this.rand() * Math.PI * 2;
      const radius = CONFIG.world.safeRadius + 2.5 + this.rand() * 28;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = getTerrainHeight(x, z);

      const s = 0.7 + this.rand() * 1.9;
      dummy.position.set(x, y + s * 0.2, z);
      dummy.rotation.set(this.rand() * 0.3, this.rand() * Math.PI * 2, this.rand() * 0.3);
      dummy.scale.set(s * (0.8 + this.rand() * 0.6), s * 0.7, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  _buildBioluminescentCorals() {
    const palette = CONFIG.colors.bioPalette;
    const stemGeo = new THREE.CylinderGeometry(0.05, 0.14, 1.0, 7);
    stemGeo.translate(0, 0.5, 0);
    const bulbGeo = new THREE.DodecahedronGeometry(0.24, 1);

    const stemMat = new THREE.MeshStandardMaterial({
      color: 0x0e2a3d,
      roughness: 0.85,
    });

    // 18 cụm san hô phát quang rải đều 360°, chỉ gắn PointLight cho 6 cụm chính
    const clusterCount = 18;
    for (let c = 0; c < clusterCount; c++) {
      const angle = (c / clusterCount) * Math.PI * 2 + (this.rand() - 0.5) * 0.22;
      const radius = 8.5 + this.rand() * 22.0;
      const cx = Math.cos(angle) * radius;
      const cz = Math.sin(angle) * radius;
      const cy = getTerrainHeight(cx, cz);

      const hexColor = palette[c % palette.length];
      const glowMat = new THREE.MeshStandardMaterial({
        color: hexColor,
        emissive: new THREE.Color(hexColor),
        emissiveIntensity: 2.2, // > 1.0 để kích hoạt UnrealBloomPass
        roughness: 0.35,
      });
      this.pulsingMaterials.push({
        mat: glowMat,
        phase: this.rand() * Math.PI * 2,
        speed: 1.1 + this.rand() * 0.9,
      });

      const cluster = new THREE.Group();
      cluster.position.set(cx, cy - 0.1, cz);

      const branchCount = 5 + Math.floor(this.rand() * 5);
      for (let b = 0; b < branchCount; b++) {
        const bAngle = (b / branchCount) * Math.PI * 2 + this.rand() * 0.5;
        const height = 0.8 + this.rand() * 1.6;
        const tilt = 0.18 + this.rand() * 0.38;

        const branch = new THREE.Group();
        branch.rotation.y = bAngle;
        branch.rotation.z = tilt;

        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.scale.set(1, height, 1);
        branch.add(stem);

        const bulb = new THREE.Mesh(bulbGeo, glowMat);
        bulb.position.y = height;
        const bs = 0.7 + this.rand() * 0.9;
        bulb.scale.set(bs, bs * 0.75, bs);
        branch.add(bulb);

        cluster.add(branch);
      }

      // Chỉ gắn tối đa 6 PointLight ở 6 cụm gần/trung tâm để hắt ánh sáng thật lên cát
      if (c % 3 === 0) {
        const light = new THREE.PointLight(hexColor, 8.5, 16, 2);
        light.position.set(0, 1.5, 0);
        cluster.add(light);
      }

      this.group.add(cluster);
    }
  }

  /**
   * Hàm hỗ trợ Người 3 nạp mô hình .glb thật từ /public/assets/models/
   * Ví dụ: await reef.loadGLB('/assets/models/coral_brain.glb', 12, -8, 1.2);
   */
  async loadGLB(url, x, z, scale = 1.0) {
    const gltf = await this.loader.loadAsync(url);
    const model = gltf.scene;
    model.position.set(x, getTerrainHeight(x, z) - 0.15, z);
    model.scale.setScalar(scale);
    this.group.add(model);
    return model;
  }

  update(elapsedTime) {
    for (const item of this.pulsingMaterials) {
      item.mat.emissiveIntensity = 1.85 + 0.75 * Math.sin(elapsedTime * item.speed + item.phase);
    }
  }
}
