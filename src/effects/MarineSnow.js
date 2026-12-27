import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from '../config.js';
import { getTerrainHeight, createPRNG } from './terrainMath.js';

/**
 * Biến dạng hình cầu đa diện bằng khoảng cách tới các điểm tâm Voronoi trên mặt cầu.
 */
function createVoronoiRockGeometry(radius, detail, seedOffset) {
  const rand = createPRNG(1000 + seedOffset);
  const sites = [];
  for (let i = 0; i < 14; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    sites.push(new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ));
  }

  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    let minDist = Infinity;
    for (let s = 0; s < sites.length; s++) {
      const d = v.distanceTo(sites[s]);
      if (d < minDist) minDist = d;
    }
    const scale = 0.85 + minDist * 0.42;
    pos.setXYZ(i, pos.getX(i) * scale, pos.getY(i) * scale * 0.78, pos.getZ(i) * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Đường cong Bezier bậc 3: B(t) = (1-t)^3 P0 + 3(1-t)^2 t P1 + 3(1-t) t^2 P2 + t^3 P3
 */
class CubicBezierCurve3 extends THREE.Curve {
  constructor(p0, p1, p2, p3) {
    super();
    this.p0 = p0;
    this.p1 = p1;
    this.p2 = p2;
    this.p3 = p3;
  }

  getPoint(t, optionalTarget = new THREE.Vector3()) {
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;

    return optionalTarget.set(
      b0 * this.p0.x + b1 * this.p1.x + b2 * this.p2.x + b3 * this.p3.x,
      b0 * this.p0.y + b1 * this.p1.y + b2 * this.p2.y + b3 * this.p3.y,
      b0 * this.p0.z + b1 * this.p1.z + b2 * this.p2.z + b3 * this.p3.z
    );
  }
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
    // Đánh bóng khuếch tán Lambert (flatShading để thấy rõ các mặt đa giác Voronoi)
    const rockMat = new THREE.MeshLambertMaterial({
      color: 0x163854,
      flatShading: true,
    });
    const baseGeos = [
      createVoronoiRockGeometry(1.0, 2, 11),
      createVoronoiRockGeometry(1.0, 2, 37),
    ];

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
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.group.add(rock);
    }
  }

  _buildMidgroundRocks() {
    // Đánh bóng Lambert + flatShading + đổ bóng cho đá tầm trung
    const mat = new THREE.MeshLambertMaterial({
      color: 0x1e496b,
      flatShading: true,
    });
    const geo = createVoronoiRockGeometry(1.0, 2, 73);
    const count = 42;

    for (let i = 0; i < count; i++) {
      const angle = this.rand() * Math.PI * 2;
      const radius = CONFIG.world.safeRadius + 2.5 + this.rand() * 28;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = getTerrainHeight(x, z);

      const s = 0.7 + this.rand() * 1.9;
      const rock = new THREE.Mesh(geo, mat);
      rock.position.set(x, y + s * 0.2, z);
      rock.rotation.set(this.rand() * 0.3, this.rand() * Math.PI * 2, this.rand() * 0.3);
      rock.scale.set(s * (0.8 + this.rand() * 0.6), s * 0.7, s);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.group.add(rock);
    }
  }

  _buildBioluminescentCorals() {
    const palette = CONFIG.colors.bioPalette;
    const bulbGeo = new THREE.DodecahedronGeometry(0.24, 1);

    const stemMat = new THREE.MeshLambertMaterial({
      color: 0x164e63,
    });

    const clusterCount = 18;
    for (let c = 0; c < clusterCount; c++) {
      const angle = (c / clusterCount) * Math.PI * 2 + (this.rand() - 0.5) * 0.22;
      const radius = 8.5 + this.rand() * 22.0;
      const cx = Math.cos(angle) * radius;
      const cz = Math.sin(angle) * radius;
      const cy = getTerrainHeight(cx, cz);

      const hexColor = palette[c % palette.length];
      // Đánh bóng Phong cho đầu san hô (giảm nhẹ emissive để thấy rõ điểm sáng specular)
      const glowMat = new THREE.MeshPhongMaterial({
        color: hexColor,
        emissive: new THREE.Color(hexColor),
        emissiveIntensity: 0.75,
        specular: new THREE.Color(0xffffff),
        shininess: 90,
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
        const height = 1.0 + this.rand() * 1.8;
        const spread = 0.65 + this.rand() * 0.65;

        // Uốn cong nhánh san hô bằng đường cong Bezier bậc 3 (dễ quan sát độ cong)
        const dirX = Math.cos(bAngle);
        const dirZ = Math.sin(bAngle);
        const p0 = new THREE.Vector3(0, 0, 0);
        const p1 = new THREE.Vector3(dirX * spread * 0.1, height * 0.45, dirZ * spread * 0.1);
        const p2 = new THREE.Vector3(dirX * spread * 1.15, height * 0.75, dirZ * spread * 1.15);
        const p3 = new THREE.Vector3(dirX * spread, height, dirZ * spread);

        const curve = new CubicBezierCurve3(p0, p1, p2, p3);
        const stemGeo = new THREE.TubeGeometry(curve, 10, 0.09, 7, false);
        const stem = new THREE.Mesh(stemGeo, stemMat);
        stem.castShadow = true;
        stem.receiveShadow = true;
        cluster.add(stem);

        const bulb = new THREE.Mesh(bulbGeo, glowMat);
        bulb.position.copy(p3);
        const bs = 0.7 + this.rand() * 0.9;
        bulb.scale.set(bs, bs * 0.75, bs);
        bulb.castShadow = true;
        cluster.add(bulb);
      }

      if (c % 3 === 0) {
        const light = new THREE.PointLight(hexColor, 8.5, 16, 2);
        light.position.set(0, 1.5, 0);
        cluster.add(light);
      }

      this.group.add(cluster);
    }
  }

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
      item.mat.emissiveIntensity = 0.65 + 0.35 * Math.sin(elapsedTime * item.speed + item.phase);
    }
  }
}
