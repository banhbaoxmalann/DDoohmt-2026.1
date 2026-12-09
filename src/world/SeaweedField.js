import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { getTerrainHeight } from './terrainMath.js';
import seaweedVert from '../shaders/seaweed.vert?raw';
import seaweedFrag from '../shaders/seaweed.frag?raw';

export class SeaweedField {
  constructor(count = 450) {
    this.group = new THREE.Group();
    this.uniforms = {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(CONFIG.colors.fogColor) },
      uSigma: { value: new THREE.Vector3(...CONFIG.colors.beerLambertSigma) },
    };

    const geo = new THREE.PlaneGeometry(0.36, 2.8, 1, 8);
    // Dịch tâm gốc về chân lá (y = 0)
    geo.translate(0, 1.4, 0);

    const phases = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const baseColors = [
      new THREE.Color(0x0b5d5e),
      new THREE.Color(0x0f766e),
      new THREE.Color(0x134e6f),
    ];

    const mat = new THREE.ShaderMaterial({
      vertexShader: seaweedVert,
      fragmentShader: seaweedFrag,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const seed = (i + 1) * 9301;
      const r1 = Math.abs(Math.sin(seed * 0.13));
      const r2 = Math.abs(Math.sin(seed * 0.37));
      const r3 = Math.abs(Math.sin(seed * 0.71));

      const angle = r1 * Math.PI * 2;
      const radius = CONFIG.world.safeRadius + 1.5 + r2 * 30.0;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = getTerrainHeight(x, z);

      dummy.position.set(x, y - 0.12, z);
      dummy.rotation.y = r3 * Math.PI * 2;
      const hScale = 0.65 + r3 * 1.15;
      dummy.scale.set(0.8 + r1 * 0.5, hScale, 1.0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      phases[i] = r1 * Math.PI * 2;
      const c = baseColors[i % baseColors.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  update(elapsedTime) {
    this.uniforms.uTime.value = elapsedTime;
  }
}
