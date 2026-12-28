import * as THREE from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

import { CONFIG } from '../config.js';
import { getTerrainHeight } from './terrainMath.js';
import { causticsGlsl } from '../shaders/shaders.js';

// ============================================================
// SEABED V3 - BRIGHT CINEMATIC UNDERWATER SAND
// ============================================================

const TEXTURES = {
  albedo: new URL('../textures/seabed/aerial_beach_01_diff_4k.jpg', import.meta.url).href,
  normal: new URL('../textures/seabed/aerial_beach_01_nor_gl_4k.exr', import.meta.url).href,
  roughness: new URL('../textures/seabed/aerial_beach_01_rough_4k.jpg', import.meta.url).href,
};

const SETTINGS = {
  terrainSize: 176,
  terrainSegments: 180,

  textureRepeat: 18,
  anisotropy: 8,

  normalStrength: 0.36,
  roughness: 0.95,

  causticsStrength: 0.55,
  causticsDistanceFade: 0.032,
};

// ============================================================
// PROCEDURAL FALLBACK TEXTURE
// ============================================================

function hash2D(x, y) {
  const n = Math.sin(
    x * 127.1 + y * 311.7
  ) * 43758.5453;

  return n - Math.floor(n);
}

function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);

  const fx = x - ix;
  const fy = y - iy;

  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(a, b, ux),
    THREE.MathUtils.lerp(c, d, ux),
    uy
  );
}

function createFallbackMaps() {
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');

  for (const canvas of [
    colorCanvas,
    normalCanvas,
    roughCanvas,
  ]) {
    canvas.width = size;
    canvas.height = size;
  }

  const colorCtx = colorCanvas.getContext('2d');
  const normalCtx = normalCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');

  const colorData = colorCtx.createImageData(size, size);
  const normalData = normalCtx.createImageData(size, size);
  const roughData = roughCtx.createImageData(size, size);

  const heights = new Float32Array(size * size);

  // Generate sand ripples.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;

      const u = x / size;
      const v = y / size;

      const warp = noise2D(u * 5, v * 5);

      const ripple = Math.sin(
        (v * 13 + warp * 0.25) * Math.PI * 2
      );

      const broad = noise2D(u * 8, v * 8);
      const detail = noise2D(u * 100, v * 100);

      heights[index] =
        0.5 +
        ripple * 0.07 +
        broad * 0.08 +
        detail * 0.015;

      const variation = (broad - 0.5) * 12;
      const grain = (detail - 0.5) * 8;

      const p = index * 4;

      colorData.data[p] = 188 + variation + grain;
      colorData.data[p + 1] = 205 + variation + grain;
      colorData.data[p + 2] = 203 + variation + grain;
      colorData.data[p + 3] = 255;

      const roughness = 225 + (detail - 0.5) * 18;

      roughData.data[p] = roughness;
      roughData.data[p + 1] = roughness;
      roughData.data[p + 2] = roughness;
      roughData.data[p + 3] = 255;
    }
  }

  // Generate normal map from height differences.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const left = heights[
        y * size + (x - 1 + size) % size
      ];

      const right = heights[
        y * size + (x + 1) % size
      ];

      const down = heights[
        ((y - 1 + size) % size) * size + x
      ];

      const up = heights[
        ((y + 1) % size) * size + x
      ];

      const nx = (left - right) * 3;
      const ny = (down - up) * 3;
      const nz = 1;

      const length = Math.hypot(nx, ny, nz);

      const p = (y * size + x) * 4;

      normalData.data[p] =
        (nx / length * 0.5 + 0.5) * 255;

      normalData.data[p + 1] =
        (ny / length * 0.5 + 0.5) * 255;

      normalData.data[p + 2] =
        (nz / length * 0.5 + 0.5) * 255;

      normalData.data[p + 3] = 255;
    }
  }

  colorCtx.putImageData(colorData, 0, 0);
  normalCtx.putImageData(normalData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  map.colorSpace = THREE.SRGBColorSpace;
  normalMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, normalMap, roughnessMap };
}

// ============================================================
// TEXTURE CONFIGURATION
// ============================================================

function configureTexture(texture, isColor = false) {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  texture.repeat.set(
    SETTINGS.textureRepeat,
    SETTINGS.textureRepeat
  );

  texture.colorSpace = isColor
    ? THREE.SRGBColorSpace
    : THREE.NoColorSpace;

  texture.anisotropy = SETTINGS.anisotropy;

  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;

  texture.needsUpdate = true;

  return texture;
}

// ============================================================
// SEABED CLASS
// ============================================================

export class Seabed {
  constructor() {
    this.group = new THREE.Group();

    this.customUniforms = {
      uTime: { value: 0 },

      uFogColor: {
        value: new THREE.Color(CONFIG.colors.fogColor),
      },

      uSigma: {
        value: new THREE.Vector3(
          ...CONFIG.colors.beerLambertSigma
        ),
      },

      uCausticsStrength: {
        value: SETTINGS.causticsStrength,
      },

      uCausticsFade: {
        value: SETTINGS.causticsDistanceFade,
      },
    };

    this.geometry = null;
    this.material = null;
    this.mesh = null;

    this.createTerrain();
    this.createMaterial();
    this.createMesh();
    this.loadExternalTextures();
  }

  // ----------------------------------------------------------
  // TERRAIN
  // ----------------------------------------------------------

  createTerrain() {
    const geometry = new THREE.PlaneGeometry(
      SETTINGS.terrainSize,
      SETTINGS.terrainSize,
      SETTINGS.terrainSegments,
      SETTINGS.terrainSegments
    );

    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;

    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);

      positions.setY(
        i,
        getTerrainHeight(x, z)
      );
    }

    geometry.computeVertexNormals();

    geometry.setAttribute(
      'uv2',
      new THREE.BufferAttribute(
        geometry.attributes.uv.array,
        2
      )
    );

    this.geometry = geometry;
  }

  // ----------------------------------------------------------
  // MATERIAL
  // ----------------------------------------------------------

  createMaterial() {
    const fallback = createFallbackMaps();

    configureTexture(fallback.map, true);
    configureTexture(fallback.normalMap);
    configureTexture(fallback.roughnessMap);

    this.material = new THREE.MeshStandardMaterial({
      // Pale cyan sand.
      color: new THREE.Color('#EAF5F1'),

      map: fallback.map,
      normalMap: fallback.normalMap,
      roughnessMap: fallback.roughnessMap,

      roughness: SETTINGS.roughness,
      metalness: 0.0,

      normalScale: new THREE.Vector2(
        SETTINGS.normalStrength,
        SETTINGS.normalStrength
      ),

      side: THREE.FrontSide,
    });

    this.installShaderEnhancements();
  }

  // ----------------------------------------------------------
  // CUSTOM SHADER
  // ----------------------------------------------------------

  installShaderEnhancements() {
    const material = this.material;

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime =
        this.customUniforms.uTime;

      shader.uniforms.uFogColor =
        this.customUniforms.uFogColor;

      shader.uniforms.uSigma =
        this.customUniforms.uSigma;

      shader.uniforms.uCausticsStrength =
        this.customUniforms.uCausticsStrength;

      shader.uniforms.uCausticsFade =
        this.customUniforms.uCausticsFade;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>

          varying vec3 vSeabedWorldPos;
          varying vec3 vSeabedWorldNormal;
          `
        )
        .replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>

          vec4 seabedWorldPosition =
            modelMatrix * vec4(transformed, 1.0);

          vSeabedWorldPos = seabedWorldPosition.xyz;

          vSeabedWorldNormal = normalize(
            mat3(modelMatrix) * objectNormal
          );
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `
          #include <common>

          uniform float uTime;
          uniform vec3 uFogColor;
          uniform vec3 uSigma;

          uniform float uCausticsStrength;
          uniform float uCausticsFade;

          varying vec3 vSeabedWorldPos;
          varying vec3 vSeabedWorldNormal;

          ${causticsGlsl}
          `
        )

        // Natural color variation.
        .replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>

          float seabedHeightMask = smoothstep(
            -0.5,
            10.0,
            vSeabedWorldPos.y
          );

          // Bright sand on upper areas.
          vec3 seabedBrightTint = vec3(
            1.10,
            1.12,
            1.08
          );

          // Cooler blue-gray in depressions.
          vec3 seabedShadowTint = vec3(
            0.98,
            1.03,
            1.06
          );

          vec3 seabedTint = mix(
            seabedShadowTint,
            seabedBrightTint,
            seabedHeightMask
          );

          diffuseColor.rgb *= seabedTint;
          `
        )

        // Caustics.
        .replace(
          '#include <emissivemap_fragment>',
          `
          #include <emissivemap_fragment>

          float seabedUpFactor = pow(
            max(
              dot(
                normalize(vSeabedWorldNormal),
                vec3(0.0, 1.0, 0.0)
              ),
              0.0
            ),
            2.0
          );

          float seabedDistance = length(
            vSeabedWorldPos - cameraPosition
          );

          float seabedCausticsFade = exp(
            -seabedDistance * uCausticsFade
          );

          float seabedCaustics = computeCaustics(
            vSeabedWorldPos.xz * 0.16,
            uTime
          );

          totalEmissiveRadiance +=
            vec3(0.12, 0.46, 0.50) *
            seabedCaustics *
            seabedUpFactor *
            seabedCausticsFade *
            uCausticsStrength;
          `
        )

        // Beer-Lambert underwater attenuation.
        .replace(
          '#include <fog_fragment>',
          `
          float seabedWaterDistance = length(
            vSeabedWorldPos - cameraPosition
          );

          vec3 seabedTransmittance = exp(
            -uSigma * seabedWaterDistance
          );

          gl_FragColor.rgb =
            gl_FragColor.rgb * seabedTransmittance +
            uFogColor * (1.0 - seabedTransmittance);
          `
        );
    };

    material.customProgramCacheKey = () =>
      'seabed-v3-bright-cinematic';
  }

  // ----------------------------------------------------------
  // CREATE MESH
  // ----------------------------------------------------------

  createMesh() {
    this.mesh = new THREE.Mesh(
      this.geometry,
      this.material
    );

    this.mesh.name = 'Seabed_V3';

    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;

    this.mesh.frustumCulled = true;

    this.group.add(this.mesh);
  }

  // ----------------------------------------------------------
  // LOAD EXTERNAL PBR TEXTURES
  // ----------------------------------------------------------

  loadExternalTextures() {
    const textureLoader = new THREE.TextureLoader();
    const exrLoader = new EXRLoader();

    // Albedo - JPG.
    textureLoader.load(
      TEXTURES.albedo,

      (texture) => {
        configureTexture(texture, true);

        this.material.map = texture;
        this.material.needsUpdate = true;

        console.info('[Seabed V3] Albedo loaded');
      },

      undefined,

      (error) => {
        console.warn(
          '[Seabed V3] Albedo failed. Using fallback.',
          error
        );
      }
    );

    // Normal - OpenGL EXR.
    exrLoader.load(
      TEXTURES.normal,

      (texture) => {
        configureTexture(texture, false);

        this.material.normalMap = texture;

        this.material.normalScale.set(
          SETTINGS.normalStrength,
          SETTINGS.normalStrength
        );

        this.material.needsUpdate = true;

        console.info('[Seabed V3] Normal loaded');
      },

      undefined,

      (error) => {
        console.warn(
          '[Seabed V3] Normal failed. Using fallback.',
          error
        );
      }
    );

    // Roughness - JPG.
    textureLoader.load(
      TEXTURES.roughness,

      (texture) => {
        configureTexture(texture, false);

        this.material.roughnessMap = texture;
        this.material.needsUpdate = true;

        console.info('[Seabed V3] Roughness loaded');
      },

      undefined,

      (error) => {
        console.warn(
          '[Seabed V3] Roughness failed. Using fallback.',
          error
        );
      }
    );
  }

  // ----------------------------------------------------------
  // UPDATE
  // ----------------------------------------------------------

  update(elapsedTime) {
    this.customUniforms.uTime.value = elapsedTime;
  }
}