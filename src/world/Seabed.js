import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { getTerrainHeight } from './terrainMath.js';
import causticsGlsl from '../shaders/caustics.glsl?raw';

function createProceduralSandTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#254252';
  ctx.fillRect(0, 0, size, size);

  // Vẽ hạt cát và gợn sóng mịn
  for (let i = 0; i < 6500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const shade = 30 + (i % 35);
    ctx.fillStyle = `rgb(${shade}, ${shade + 22}, ${shade + 32})`;
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Seabed {
  constructor() {
    this.group = new THREE.Group();
    this.customUniforms = {
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(CONFIG.colors.fogColor) },
      uSigma: { value: new THREE.Vector3(...CONFIG.colors.beerLambertSigma) },
      uFogScale: { value: 1.0 },
    };

    const geo = new THREE.PlaneGeometry(170, 170, 140, 140);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeight(x, z));
    }
    geo.computeVertexNormals();

    const sandTex = createProceduralSandTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.92,
      metalness: 0.05,
    });

    // Can thiệp shader chuẩn để thêm Caustics và Beer-Lambert theo bước sóng
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.customUniforms.uTime;
      shader.uniforms.uFogColor = this.customUniforms.uFogColor;
      shader.uniforms.uSigma = this.customUniforms.uSigma;
      shader.uniforms.uFogScale = this.customUniforms.uFogScale;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vCustomWorldPos;
           varying vec3 vCustomWorldNormal;`
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
           vCustomWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vCustomWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform vec3 uFogColor;
           uniform vec3 uSigma;
           uniform float uFogScale;
           varying vec3 vCustomWorldPos;
           varying vec3 vCustomWorldNormal;
           ${causticsGlsl}`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           float upFactor = pow(max(dot(normalize(vCustomWorldNormal), vec3(0.0, 1.0, 0.0)), 0.0), 2.0);
           float distCam = length(vCustomWorldPos - cameraPosition);
           float causticFade = exp(-distCam * 0.032 * uFogScale);
           float cVal = computeCaustics(vCustomWorldPos.xz * 0.16, uTime);
           totalEmissiveRadiance += vec3(0.07, 0.42, 0.62) * cVal * upFactor * causticFade * 0.72;`
        )
        .replace(
          '#include <fog_fragment>',
          `float dWater = length(vCustomWorldPos - cameraPosition);
           vec3 transmittance = exp(-uSigma * uFogScale * dWater);
           gl_FragColor.rgb = gl_FragColor.rgb * transmittance + uFogColor * (1.0 - transmittance);`
        );
    };

    const mesh = new THREE.Mesh(geo, mat);
    this.group.add(mesh);
  }

  setFogScale(scale) {
    this.customUniforms.uFogScale.value = scale;
  }

  update(elapsedTime) {
    this.customUniforms.uTime.value = elapsedTime;
  }
}