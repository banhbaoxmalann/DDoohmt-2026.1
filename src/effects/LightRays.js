import * as THREE from 'three';
import lightRayVert from '../shaders/lightRay.vert?raw';
import lightRayFrag from '../shaders/lightRay.frag?raw';

export class LightRays {
  constructor(count = 7) {
    this.group = new THREE.Group();
    this.materials = [];

    const geo = new THREE.CylinderGeometry(1.1, 5.2, 42, 20, 1, true);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: lightRayVert,
        fragmentShader: lightRayFrag,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(0x28b8d8) },
          uPhase: { value: i * 1.7 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      this.materials.push(mat);

      const angle = (i / count) * Math.PI * 2 + 0.3;
      const radius = 14 + (i % 3) * 7;
      const ray = new THREE.Mesh(geo, mat);
      ray.position.set(Math.cos(angle) * radius, 17, Math.sin(angle) * radius);
      ray.rotation.z = 0.16;
      ray.rotation.x = -0.08;
      this.group.add(ray);
    }
  }

  update(elapsedTime) {
    for (const mat of this.materials) {
      mat.uniforms.uTime.value = elapsedTime;
    }
  }
}
