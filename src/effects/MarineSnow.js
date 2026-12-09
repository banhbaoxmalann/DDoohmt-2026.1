import * as THREE from 'three';
import particlesVert from '../shaders/particles.vert?raw';
import particlesFrag from '../shaders/particles.frag?raw';

export class MarineSnow {
  constructor(count = 1100) {
    this.group = new THREE.Group();
    this.uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const types = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 56.0;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26.0;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 56.0;
      seeds[i] = Math.random();
      types[i] = Math.random() < 0.2 ? 1.0 : 0.0; // 20% bong bóng, 80% tuyết biển
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geo.setAttribute('aType', new THREE.BufferAttribute(types, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: particlesVert,
      fragmentShader: particlesFrag,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.group.add(points);
  }

  update(elapsedTime) {
    this.uniforms.uTime.value = elapsedTime;
  }
}
