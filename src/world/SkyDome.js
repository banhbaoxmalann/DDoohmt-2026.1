import * as THREE from 'three';
import { CONFIG } from '../config.js';
import skyVert from '../shaders/skyDome.vert?raw';
import skyFrag from '../shaders/skyDome.frag?raw';

export class SkyDome {
  constructor() {
    this.group = new THREE.Group();
    this.uniforms = {
      uBottomColor: { value: new THREE.Color(CONFIG.colors.abyssalBottom) },
      uHorizonColor: { value: new THREE.Color(CONFIG.colors.horizonNavy) },
      uZenithColor: { value: new THREE.Color(CONFIG.colors.zenithCyan) },
      uTime: { value: 0 },
    };

    const geo = new THREE.SphereGeometry(CONFIG.world.skyRadius, 32, 24);
    const mat = new THREE.ShaderMaterial({
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(...CONFIG.world.cameraPos);
    this.mesh.renderOrder = -1;
    this.group.add(this.mesh);
  }

  update(elapsedTime, deltaTime, camera) {
    this.uniforms.uTime.value = elapsedTime;
    // Bám theo camera để khi bay tự do không bao giờ xuyên ra ngoài vòm nền
    if (camera) this.mesh.position.copy(camera.position);
  }
}