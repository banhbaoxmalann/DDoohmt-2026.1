import { Engine } from './core/Engine.js';
import { SkyDome } from './world/SkyDome.js';
import { Seabed } from './world/Seabed.js';
import { ReefBuilder } from './world/ReefBuilder.js';
import { SeaweedField } from './world/SeaweedField.js';
import { AncientCityBackground } from './world/AncientCityBackground.js';
import { MarineSnow } from './effects/MarineSnow.js';
import { LightRays } from './effects/LightRays.js';
import { MarineLife } from './entities/MarineLife.js';

const engine = new Engine();
const ancientCity = new AncientCityBackground();
const marineLife = new MarineLife();

// Lắp ráp các module môi trường, kiến trúc và sinh vật
engine.addModule(new SkyDome());
engine.addModule(new Seabed());
engine.addModule(new ReefBuilder());
engine.addModule(new SeaweedField());
engine.addModule(ancientCity);
engine.addModule(new MarineSnow());
engine.addModule(new LightRays());
engine.addModule(marineLife);

// Hỗ trợ mở thẳng góc nhìn bao quát qua URL: http://localhost:5173/?mode=free
const urlMode = new URLSearchParams(window.location.search).get('mode');
const toggleCamBtn = document.getElementById('toggleCamBtn');
const hintEl = document.getElementById('camHint');

function syncCamMode(mode) {
  engine.setCameraMode(mode);
  const isFree = mode === 'free';
  toggleCamBtn.textContent = isFree
    ? 'Chế độ: Camera Bay Tự Do (Phím C)'
    : 'Chế độ: Camera Cố Định (Phím C)';
  hintEl.textContent = isFree
    ? 'Bay tự do: WASD di chuyển | E/Q lên xuống | Shift tăng tốc | Kéo chuột xoay'
    : 'Camera cố định: Kéo chuột để xoay 360° (hoặc dùng phím mũi tên)';
}
syncCamMode(urlMode === 'free' ? 'free' : 'fixed');

toggleCamBtn.addEventListener('click', () => {
  syncCamMode(engine.cameraMode === 'fixed' ? 'free' : 'fixed');
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyC') syncCamMode(engine.cameraMode === 'fixed' ? 'free' : 'fixed');
  if (e.code === 'KeyL' && typeof marineLife.toggleLanesDebug === 'function') {
    marineLife.toggleLanesDebug();
  }
});
document.getElementById('overviewBtn').addEventListener('click', () => {
  syncCamMode('free');
  engine.freeCamera.resetOverview();
});

// Điều chỉnh mật độ và hướng bơi theo thời gian thực
const fishRange = document.getElementById('fishRange');
const sharkRange = document.getElementById('sharkRange');
const whaleRange = document.getElementById('whaleRange');
const dirRange = document.getElementById('dirRange');
const biasRange = document.getElementById('biasRange');

const updateWildlifeControls = () => {
  document.getElementById('fishVal').textContent = fishRange.value;
  document.getElementById('sharkVal').textContent = sharkRange.value;
  document.getElementById('whaleVal').textContent = whaleRange.value;
  document.getElementById('dirVal').textContent = `${dirRange.value}°`;
  document.getElementById('biasVal').textContent = biasRange.value;

  if (typeof marineLife.setDensity === 'function') {
    marineLife.setDensity({
      fish: Number(fishRange.value),
      sharks: Number(sharkRange.value),
      whales: Number(whaleRange.value),
    });
  }
  if (typeof marineLife.setFlowDirection === 'function') {
    marineLife.setFlowDirection(Number(dirRange.value), Number(biasRange.value));
  }
};

[fishRange, sharkRange, whaleRange, dirRange, biasRange].forEach((el) =>
  el.addEventListener('input', updateWildlifeControls)
);

const statsEl = document.getElementById('stats');
document.getElementById('lockBtn').addEventListener('click', () => {
  engine.renderer.domElement.requestPointerLock?.();
});

// Khởi chạy vòng lặp đồ họa
engine.start((fps, { yawDeg, pitchDeg }) => {
  if (statsEl) {
    statsEl.textContent = `FPS: ${fps} | Yaw: ${yawDeg}° | Pitch: ${pitchDeg}°`;
  }
});
