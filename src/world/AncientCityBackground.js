import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { getTerrainHeight } from './terrainMath.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

const SETTINGS = {
  radius: 65,
  wallHeight: 6.5,
  wallThickness: 2.8,
  segmentAngle: 0.068,
  texturePath: '/textures/ancient_city/',
  textureRepeat: [1.6, 1.2],
  arcRanges: [
    [-0.98, 0.98],
    [0.59, 2.16],
    [2.16, 3.73],
    [3.73, 5.30],
  ],
  towerHeight: 13,
  fogColor: 0x031426,
};

const COLORS = {
  stone: 0x789da8,
  stoneLight: 0xa5c5cb,
  stoneDark: 0x456b7a,
  foundation: 0x456b7a,
  upperStone: 0x8eb5be,
  damaged: 0x547d89,
  recess: 0x193744,
  accent: 0x477f8a,
};

function makeMaterial(color, roughness = 0.95) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.0,

    // Tăng khả năng nhìn thấy kiến trúc trong vùng thiếu sáng
    emissive: 0x244b59,
    emissiveIntensity: 0.32,
  });
}

function seededRandom(seed = 20261227) {
  let state = seed;

  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export class AncientCityBackground {
  constructor() {
    this.group = new THREE.Group();
    this.random = seededRandom();

    this.textureLoader = new THREE.TextureLoader();
    this.exrLoader = new EXRLoader();

    this.textures = {
      albedo: null,
      roughness: null,
      normal: null,
    };

    this.materials = {
      stone: makeMaterial(COLORS.stone, 0.96),
      light: makeMaterial(COLORS.stoneLight, 0.92),
      dark: makeMaterial(COLORS.stoneDark, 0.98),
      foundation: makeMaterial(COLORS.foundation, 0.98),
      upper: makeMaterial(COLORS.upperStone, 0.93),
      damaged: makeMaterial(COLORS.damaged, 0.98),
      recess: makeMaterial(COLORS.recess, 1.0),
      accent: makeMaterial(COLORS.accent, 0.9),
    };

    this.towers = [];
    this._loadWallTextures();
    this._build();
  }

  _loadWallTextures() {
    const diffUrl = new URL('../textures/ancient_city/broken_wall_diff_4k.jpg', import.meta.url).href;
    const roughUrl = new URL('../textures/ancient_city/broken_wall_rough_4k.jpg', import.meta.url).href;
    const normUrl = new URL('../textures/ancient_city/broken_wall_nor_gl_4k.exr', import.meta.url).href;

    const configureTexture = (texture, isColor = false) => {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(...SETTINGS.textureRepeat);
      texture.anisotropy = 4;
      texture.colorSpace = isColor
        ? THREE.SRGBColorSpace
        : THREE.NoColorSpace;
      texture.needsUpdate = true;
      return texture;
    };

    this.textureLoader.load(
      diffUrl,
      (texture) => {
        this.textures.albedo = configureTexture(texture, true);
        this._applyPBRTextures();
      },
      undefined,
      (error) => console.warn(
        '[AncientCity] Could not load wall albedo texture:',
        error
      )
    );

    this.textureLoader.load(
      roughUrl,
      (texture) => {
        this.textures.roughness = configureTexture(texture, false);
        this._applyPBRTextures();
      },
      undefined,
      (error) => console.warn(
        '[AncientCity] Could not load wall roughness texture:',
        error
      )
    );

    this.exrLoader.load(
      normUrl,
      (texture) => {
        this.textures.normal = configureTexture(texture, false);
        this._applyPBRTextures();
      },
      undefined,
      (error) => console.warn(
        '[AncientCity] Could not load wall normal EXR:',
        error
      )
    );
  }

_applyPBRTextures() {
  const { albedo, roughness, normal } = this.textures;

  const texturedMaterials = [
    this.materials.stone,
    this.materials.light,
    this.materials.foundation,
    this.materials.upper,
    this.materials.damaged,
  ];

  for (const material of texturedMaterials) {
    // Không nhuộm màu texture bằng màu vật liệu.
    material.color.set(0xffffff);

    if (albedo) {
      material.map = albedo;

      // Dùng chính texture màu để tạo ánh sáng bề mặt nhẹ.
      material.emissiveMap = albedo;
    }

    if (roughness) {
      material.roughnessMap = roughness;
    }

    if (normal) {
      material.normalMap = normal;
      material.normalScale.set(0.8, 0.8);
    }

    // Ánh sáng trung tính, giảm cảm giác bị phủ xanh.
    material.emissive.set(0x92958d);
    material.emissiveIntensity = 0.65;

    material.needsUpdate = true;
  }
  // Ánh sáng xanh ngọc bạc, không nhuộm vàng/nâu.
    this.materials.stone.emissive.set(0x527d89);
    this.materials.light.emissive.set(0x789fa7);
    this.materials.foundation.emissive.set(0x355b68);
    this.materials.upper.emissive.set(0x648f99);
    this.materials.damaged.emissive.set(0x456d78);

    this.materials.stone.emissiveIntensity = 0.42;
    this.materials.light.emissiveIntensity = 0.55;
    this.materials.foundation.emissiveIntensity = 0.30;
    this.materials.upper.emissiveIntensity = 0.48;
    this.materials.damaged.emissiveIntensity = 0.36;

    this.materials.recess.emissiveIntensity = 0;
    this.materials.dark.emissiveIntensity = 0;
}

  _addFacadeBlock(
    parent,
    width,
    height,
    depth,
    material,
    x,
    y,
    z,
    rotationY = 0
  ) {
    const block = this._addBox(
      parent,
      width,
      height,
      depth,
      material,
      x,
      y,
      z,
      rotationY
    );

    block.castShadow = false;
    block.receiveShadow = true;

    return block;
  }

  _rand(min, max) {
    return min + this.random() * (max - min);
  }

  _positionAt(angle, radius = SETTINGS.radius) {
    return new THREE.Vector3(
      Math.cos(angle) * radius,
      0,
      -Math.sin(angle) * radius
    );
  }

  _terrainY(x, z) {
    return getTerrainHeight(x, z);
  }

  _addBox(
    parent,
    width,
    height,
    depth,
    material,
    x,
    y,
    z,
    rotationY = 0
  ) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      material
    );

    mesh.position.set(x, y, z);
    mesh.rotation.y = rotationY;
    mesh.castShadow = false;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  _addCylinder(
    parent,
    top,
    bottom,
    height,
    material,
    x,
    y,
    z,
    sides = 10
  ) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(
        top,
        bottom,
        height,
        sides,
        1
      ),
      material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
  }

  _build() {
    this._buildWallArcs();
    this._buildWatchtowers();
    this._buildGates();
    this._buildCollapsedSections();
    this._buildDistantDetails();
  }

  _buildWallArcs() {
    const radius = SETTINGS.radius;

    for (
      let arcIndex = 0;
      arcIndex < SETTINGS.arcRanges.length;
      arcIndex++
    ) {
      const [start, end] = SETTINGS.arcRanges[arcIndex];

      for (
        let angle = start;
        angle < end;
        angle += SETTINGS.segmentAngle
      ) {
        const nextAngle = Math.min(
          angle + SETTINGS.segmentAngle,
          end
        );

        const midAngle = (angle + nextAngle) * 0.5;
        const pos = this._positionAt(midAngle, radius);

        const x = pos.x;
        const z = pos.z;
        const baseY = this._terrainY(x, z);

        const arcLength = (nextAngle - angle) * radius;

        const damaged =
          this.random() < 0.17 &&
          arcIndex !== 0;

        const height = damaged
          ? this._rand(3.4, 5.3)
          : this._rand(6.0, 6.8);

        const wallGroup = new THREE.Group();

        wallGroup.position.set(x, baseY, z);
        wallGroup.rotation.y = midAngle + Math.PI * 0.5;

        this._addBox(
          wallGroup,
          arcLength + 0.35,
          1.25,
          SETTINGS.wallThickness + 1.3,
          this.materials.foundation,
          0,
          0.62,
          0
        );

        this._addBox(
          wallGroup,
          arcLength + 0.12,
          height,
          SETTINGS.wallThickness,
          damaged
            ? this.materials.damaged
            : this.materials.stone,
          0,
          1.2 + height * 0.5,
          0
        );

        const courseCount = Math.max(
          3,
          Math.floor(height / 1.35)
        );

        const blockCount = Math.max(
          2,
          Math.ceil(arcLength / 2.15)
        );

        const blockW = arcLength / blockCount;

        for (let row = 0; row < courseCount; row++) {
          const courseY =
            1.25 + (row + 0.5) * (height / courseCount);

          const offset = row % 2 === 0
            ? 0
            : blockW * 0.5;

          for (let col = 0; col < blockCount; col++) {
            const localX =
              -arcLength * 0.5 +
              (col + 0.5) * blockW +
              offset;

            if (localX > arcLength * 0.5 - 0.12) {
              continue;
            }

            const blockMaterial = row % 3 === 0
              ? this.materials.light
              : (
                damaged && row === courseCount - 1
                  ? this.materials.damaged
                  : this.materials.stone
              );

            this._addFacadeBlock(
              wallGroup,
              blockW * 0.94,
              height / courseCount * 0.88,
              0.16,
              blockMaterial,
              localX,
              courseY,
              SETTINGS.wallThickness * 0.5 + 0.045,
              0
            );
          }
        }

        const pilasterX = [
          -arcLength * 0.42,
          arcLength * 0.42,
        ];

        for (const px of pilasterX) {
          this._addBox(
            wallGroup,
            0.48,
            height + 0.35,
            0.34,
            this.materials.foundation,
            px,
            1.2 + height * 0.5,
            SETTINGS.wallThickness * 0.5 + 0.12
          );

          this._addBox(
            wallGroup,
            0.82,
            0.28,
            0.58,
            this.materials.light,
            px,
            1.48,
            SETTINGS.wallThickness * 0.5 + 0.14
          );
        }

        this._addBox(
          wallGroup,
          arcLength + 0.2,
          0.45,
          SETTINGS.wallThickness + 0.8,
          this.materials.light,
          0,
          height + 0.95,
          0
        );

        if (!damaged) {
          this._addBox(
            wallGroup,
            arcLength + 0.1,
            0.45,
            SETTINGS.wallThickness + 0.25,
            this.materials.upper,
            0,
            height + 0.45,
            0
          );

          const merlonCount = Math.max(
            1,
            Math.floor(arcLength / 1.8)
          );

          for (let i = 0; i < merlonCount; i++) {
            const localX =
              -arcLength * 0.5 +
              (i + 0.5) * arcLength / merlonCount;

            this._addBox(
              wallGroup,
              0.95,
              0.85,
              SETTINGS.wallThickness + 0.45,
              this.materials.upper,
              localX,
              height + 1.05,
              0
            );
          }
        } else {
          this._addBox(
            wallGroup,
            arcLength * 0.42,
            0.55,
            SETTINGS.wallThickness + 0.2,
            this.materials.dark,
            arcLength * 0.18,
            height + 0.4,
            0.1,
            -0.09
          );
        }

        if (
          arcIndex % 2 === 0 ||
          this.random() > 0.45
        ) {
          this._addBox(
            wallGroup,
            0.9,
            height * 0.78,
            SETTINGS.wallThickness + 0.85,
            this.materials.foundation,
            -arcLength * 0.32,
            height * 0.39 + 1.1,
            0.15
          );
        }

        this.group.add(wallGroup);
      }
    }
  }

  _createWatchtower(
    height = SETTINGS.towerHeight,
    broken = false
  ) {
    const tower = new THREE.Group();

    const baseWidth = 5.2;
    const bodyHeight = height * 0.7;

    this._addBox(
      tower,
      baseWidth + 1.8,
      1.0,
      baseWidth + 1.8,
      this.materials.foundation,
      0,
      0.5,
      0
    );

    this._addBox(
      tower,
      baseWidth + 0.7,
      0.55,
      baseWidth + 0.7,
      this.materials.light,
      0,
      1.2,
      0
    );

    this._addBox(
      tower,
      baseWidth,
      bodyHeight,
      baseWidth,
      this.materials.stone,
      0,
      1.5 + bodyHeight * 0.5,
      0
    );

    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this._addBox(
          tower,
          0.72,
          bodyHeight + 0.6,
          0.72,
          this.materials.foundation,
          sx * (baseWidth * 0.5 - 0.18),
          1.5 + bodyHeight * 0.5,
          sz * (baseWidth * 0.5 - 0.18)
        );
      }
    }

    for (
      const y of [
        3.1,
        bodyHeight * 0.55 + 1.5,
        bodyHeight + 1.5,
      ]
    ) {
      this._addBox(
        tower,
        baseWidth + 0.8,
        0.45,
        baseWidth + 0.8,
        this.materials.upper,
        0,
        y,
        0
      );
    }

    const windowY = bodyHeight * 0.58 + 1.5;

    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5;
      const r = baseWidth * 0.5 + 0.035;

      const windowMesh = this._addBox(
        tower,
        0.9,
        1.7,
        0.12,
        this.materials.recess,
        Math.sin(a) * r,
        windowY,
        Math.cos(a) * r,
        a
      );

      windowMesh.scale.y = 1;
    }

    this._addBox(
      tower,
      baseWidth + 1.8,
      0.55,
      baseWidth + 1.8,
      this.materials.foundation,
      0,
      bodyHeight + 1.7,
      0
    );

    if (!broken) {
      this._addBox(
        tower,
        baseWidth + 0.6,
        1.0,
        baseWidth + 0.6,
        this.materials.dark,
        0,
        bodyHeight + 2.45,
        0
      );

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = (baseWidth + 0.6) * 0.5;

        this._addBox(
          tower,
          0.78,
          0.9,
          0.72,
          this.materials.upper,
          Math.cos(a) * r,
          bodyHeight + 3.35,
          Math.sin(a) * r,
          -a
        );
      }

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 3.4, 4),
        this.materials.dark
      );

      roof.position.y = bodyHeight + 4.5;
      roof.rotation.y = Math.PI * 0.25;

      tower.add(roof);
    } else {
      this._addBox(
        tower,
        3.0,
        0.65,
        2.8,
        this.materials.damaged,
        1.0,
        bodyHeight + 2.1,
        0.2,
        0.18
      );

      const brokenStone = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.5, 0),
        this.materials.dark
      );

      brokenStone.position.set(
        -1.3,
        bodyHeight + 2.0,
        0.5
      );

      brokenStone.scale.set(1.1, 0.6, 0.9);

      tower.add(brokenStone);
    }

    this._addBox(
      tower,
      1.2,
      0.5,
      0.18,
      this.materials.accent,
      0,
      bodyHeight * 0.38,
      baseWidth * 0.5 + 0.12
    );

    return tower;
  }

  _buildWatchtowers() {
    const towerAngles = [
      -0.98,
      -0.12,
      0.98,
      1.37,
      2.16,
      2.95,
      3.73,
      4.52,
      5.30,
    ];

    for (let i = 0; i < towerAngles.length; i++) {
      const angle = towerAngles[i];

      const pos = this._positionAt(
        angle,
        SETTINGS.radius
      );

      const baseY = this._terrainY(pos.x, pos.z);

      const broken =
        i === 2 ||
        i === 6 ||
        i === 8;

      const height = this._rand(12.0, 15.5);

      const tower = this._createWatchtower(
        height,
        broken
      );

      tower.position.set(
        pos.x,
        baseY,
        pos.z
      );

      tower.rotation.y = angle + Math.PI * 0.5;

      this.group.add(tower);
      this.towers.push(tower);
    }
  }

  _createGate() {
    const gate = new THREE.Group();

    const width = 10;
    const height = 9;
    const depth = 4;

    for (const side of [-1, 1]) {
      this._addBox(
        gate,
        3.0,
        height,
        depth,
        this.materials.foundation,
        side * 4.1,
        height * 0.5,
        0
      );

      this._addBox(
        gate,
        3.8,
        0.65,
        depth + 0.7,
        this.materials.light,
        side * 4.1,
        1.0,
        0
      );

      this._addBox(
        gate,
        3.6,
        0.8,
        depth + 0.5,
        this.materials.upper,
        side * 4.1,
        height - 0.4,
        0
      );
    }

    this._addBox(
      gate,
      width + 1.2,
      2.0,
      depth + 0.6,
      this.materials.dark,
      0,
      height - 0.6,
      0
    );

    this._addBox(
      gate,
      width + 2.0,
      0.55,
      depth + 1.1,
      this.materials.light,
      0,
      height + 0.55,
      0
    );

    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(
        3.0,
        0.5,
        8,
        20,
        Math.PI
      ),
      this.materials.upper
    );

    arch.position.set(0, 4.0, 2.0);
    arch.rotation.z = Math.PI;

    gate.add(arch);

    for (const side of [-1, 1]) {
      this._addBox(
        gate,
        1.2,
        4.0,
        1.0,
        this.materials.dark,
        side * 2.5,
        2.0,
        2.0
      );
    }

    for (const side of [-1, 1]) {
      this._addBox(
        gate,
        0.42,
        6.6,
        0.42,
        this.materials.light,
        side * 2.95,
        4.1,
        2.12
      );

      this._addBox(
        gate,
        0.72,
        0.55,
        0.72,
        this.materials.upper,
        side * 2.95,
        7.55,
        2.12
      );
    }

    this._addBox(
      gate,
      1.15,
      1.0,
      0.8,
      this.materials.light,
      0,
      8.35,
      2.05
    );

    return gate;
  }

  _buildGates() {
    const gateAngles = [0, Math.PI];

    for (const angle of gateAngles) {
      const pos = this._positionAt(
        angle,
        SETTINGS.radius
      );

      const baseY = this._terrainY(
        pos.x,
        pos.z
      );

      const gate = this._createGate();

      gate.position.set(
        pos.x,
        baseY,
        pos.z
      );

      gate.rotation.y = angle + Math.PI * 0.5;

      this.group.add(gate);
    }
  }

  _buildCollapsedSections() {
    const debrisMaterial = this.materials.damaged;

    for (let i = 0; i < 22; i++) {
      const angle = this._rand(0, Math.PI * 2);

      const radius =
        SETTINGS.radius +
        this._rand(-1.0, 2.5);

      const pos = this._positionAt(
        angle,
        radius
      );

      const baseY = this._terrainY(
        pos.x,
        pos.z
      );

      const debris = new THREE.Group();

      const count = Math.floor(
        this._rand(5, 9)
      );

      for (let j = 0; j < count; j++) {
        const width = this._rand(1.2, 3.2);
        const height = this._rand(0.45, 1.65);
        const depth = this._rand(0.9, 2.4);

        const stone = this._addBox(
          debris,
          width,
          height,
          depth,
          debrisMaterial,
          this._rand(-2.0, 2.0),
          height * 0.5,
          this._rand(-1.5, 1.5),
          this._rand(-0.35, 0.35)
        );

        stone.rotation.z = this._rand(
          -0.18,
          0.18
        );
      }

      debris.position.set(
        pos.x,
        baseY + 0.1,
        pos.z
      );

      debris.rotation.y = angle;

      this.group.add(debris);
    }
  }

  _buildDistantDetails() {
    for (let i = 0; i < 18; i++) {
      const angle =
        (i / 18) * Math.PI * 2;

      const radius =
        SETTINGS.radius +
        this._rand(5.0, 8.0);

      const pos = this._positionAt(
        angle,
        radius
      );

      const baseY = this._terrainY(
        pos.x,
        pos.z
      );

      const detail = new THREE.Group();

      this._addBox(
        detail,
        this._rand(3.0, 6.0),
        this._rand(1.8, 3.0),
        1.4,
        this.materials.damaged,
        0,
        1.0,
        0
      );

      detail.position.set(
        pos.x,
        baseY,
        pos.z
      );

      detail.rotation.y =
        angle + Math.PI * 0.5;

      this.group.add(detail);
    }
  }

  update() {
    // Kiến trúc đá tĩnh, không cần animation mỗi frame.
  }
}
