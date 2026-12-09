import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG } from '../config.js';
import { FixedCamera } from './FixedCamera.js';
import { FreeCamera } from './FreeCamera.js';

export class Engine {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CONFIG.colors.horizonNavy);
    this.scene.fog = new THREE.FogExp2(CONFIG.colors.fogColor, CONFIG.colors.fogDensity);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.body.appendChild(this.renderer.domElement);

    this.fixedCamera = new FixedCamera(this.renderer.domElement);
    this.freeCamera = new FreeCamera(this.renderer.domElement);
    this.cameraMode = 'fixed';
    this.camera = this.fixedCamera.camera;
    this.overviewClearFog = true;

    this._setupLights();
    this._setupPostProcessing();

    this.updatables = [];
    this.clock = new THREE.Clock();
    this._frameCount = 0;
    this._fpsAccum = 0;
    this.fps = 0;

    window.addEventListener('resize', () => this._onResize());
  }

  _setupLights() {
    // Ánh sáng môi trường biển sâu: trên xanh ngọc tối, dưới xanh đen
    const hemiLight = new THREE.HemisphereLight(0x1f6f8b, 0x020814, 0.55);
    this.scene.add(hemiLight);

    // Ánh sáng định hướng yếu lọc từ mặt biển xuống để tạo khối cho cát và đá
    const dirLight = new THREE.DirectionalLight(0x4fc3f7, 0.65);
    dirLight.position.set(18, 45, 12);
    this.scene.add(dirLight);
  }

  _setupPostProcessing() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // HalfFloatType tương đương GL_RGBA16F: giữ giá trị sáng > 1.0 cho Bloom
    const renderTarget = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: 4,
    });

    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      CONFIG.bloom.strength,
      CONFIG.bloom.radius,
      CONFIG.bloom.threshold
    );
    this.composer.addPass(this.bloomPass);
    // OutputPass áp dụng ACES Tone Mapping và chuyển đổi tuyến tính -> sRGB
    this.composer.addPass(new OutputPass());
  }

  setCameraMode(mode) {
    this.cameraMode = mode === 'free' ? 'free' : 'fixed';
    const isFree = this.cameraMode === 'free';

    this.fixedCamera.enabled = !isFree;
    this.freeCamera.enabled = isFree;
    this.camera = isFree ? this.freeCamera.camera : this.fixedCamera.camera;
    this.renderPass.camera = this.camera;

    this._applyFogMode();
  }

  setOverviewClearFog(enabled) {
    this.overviewClearFog = enabled;
    this._applyFogMode();
  }

  _applyFogMode() {
    const fogScale = (this.cameraMode === 'free' && this.overviewClearFog) ? 0.22 : 1.0;
    this.scene.fog.density = CONFIG.colors.fogDensity * fogScale;
    for (const item of this.updatables) {
      if (typeof item.setFogScale === 'function') item.setFogScale(fogScale);
    }
  }

  addModule(mod) {
    if (mod.group) this.scene.add(mod.group);
    if (typeof mod.update === 'function') this.updatables.push(mod);
    if (typeof mod.setFogScale === 'function') {
      const fogScale = (this.cameraMode === 'free' && this.overviewClearFog) ? 0.22 : 1.0;
      mod.setFogScale(fogScale);
    }
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.fixedCamera.onResize(w, h);
    this.freeCamera.onResize(w, h);
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(w, h);
  }

  start(onStats) {
    const loop = () => {
      requestAnimationFrame(loop);
      const delta = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this.fixedCamera.update(delta);
      this.freeCamera.update(delta);
      for (const item of this.updatables) {
        item.update(elapsed, delta, this.camera);
      }

      this.composer.render();

      // Cập nhật thống kê mỗi 0.4 giây
      this._frameCount++;
      this._fpsAccum += delta;
      if (this._fpsAccum >= 0.4) {
        this.fps = Math.round(this._frameCount / this._fpsAccum);
        this._frameCount = 0;
        this._fpsAccum = 0;
        if (onStats) {
          const angles = this.cameraMode === 'free'
            ? this.freeCamera.getAnglesDeg()
            : this.fixedCamera.getAnglesDeg();
          onStats(this.fps, angles);
        }
      }
    };
    loop();
  }
}