import { Engine } from './core/Engine.js';
import { SkyDome } from './world/SkyDome.js';
import { Seabed } from './world/Seabed.js';
import { ReefBuilder } from './world/ReefBuilder.js';
import { SeaweedField } from './world/SeaweedField.js';
import { SunkenCastle } from './world/SunkenCastle.js';
import { MarineSnow } from './effects/MarineSnow.js';
import { LightRays } from './effects/LightRays.js';
import { MarineLife } from './entities/MarineLife.js';

const engine = new Engine();
for (const M of [SkyDome, Seabed, ReefBuilder, SeaweedField, SunkenCastle, MarineSnow, LightRays, MarineLife]) {
  engine.addModule(new M());
}
engine.start();

// 1. Môi trường biển sâu 360°
const skyDome = new SkyDome();
const seabed = new Seabed();
const reefBuilder = new ReefBuilder();
const seaweedField = new SeaweedField();
const marineSnow = new MarineSnow();
const lightRays = new LightRays();
const hitEffects = new HitEffects();
const marineLife = new MarineLife();
const soundFX = new SoundFX();

engine.addModule(skyDome);
engine.addModule(seabed);
engine.addModule(reefBuilder);
engine.addModule(seaweedField);
engine.addModule(marineSnow);
engine.addModule(lightRays);
engine.addModule(hitEffects);
engine.addModule(marineLife);

// 2. Súng 3D gắn trực tiếp trên Camera + Hệ thống đạn bay vật lý
const gun = new HarpoonGun();
engine.camera.add(gun.group);
engine.updatables.push(gun);

// Tham chiếu DOM HUD
const statsEl      = document.getElementById('stats');
const lockBtn      = document.getElementById('lockBtn');
const lanesBtn     = document.getElementById('lanesBtn');
const soundBtn     = document.getElementById('soundBtn');
const resetBtn     = document.getElementById('resetBtn');
const scoreEl      = document.getElementById('scoreValue');
const killsEl      = document.getElementById('killsValue');
const accEl        = document.getElementById('accValue');
const comboEl      = document.getElementById('comboBadge');
const crosshairEl  = document.getElementById('crosshair');
const targetBarEl  = document.getElementById('targetBar');
const targetNameEl = document.getElementById('targetName');
const hpFillEl     = document.getElementById('hpFill');
const popupsEl     = document.getElementById('popups');

let targetBarTimer = null;
let hitMarkerTimer = null;

function spawnScorePopup(x, y, text, isBoss) {
  const div = document.createElement('div');
  div.className = isBoss ? 'score-popup boss' : 'score-popup';
  div.textContent = text;
  div.style.left = `${x}px`;
  div.style.top = `${y}px`;
  popupsEl.appendChild(div);
  setTimeout(() => div.remove(), 980);
}

const weaponSystem = new WeaponSystem({
  fixedCamera: engine.fixedCamera,
  gun,
  marineLife,
  hitEffects,
  soundFX,
  onPopup: spawnScorePopup,
  onHudUpdate: ({ score, kills, accuracy, combo, hitInfo }) => {
    scoreEl.textContent = score.toLocaleString('en-US');
    killsEl.textContent = `Kills: ${kills}`;
    accEl.textContent = `Accuracy: ${accuracy}%`;

    if (combo > 1) {
      comboEl.textContent = `COMBO x${combo}`;
      comboEl.classList.add('visible');
    } else {
      comboEl.classList.remove('visible');
    }

    if (hitInfo && hitInfo.target) {
      // Nháy tâm ngắm vàng khi viên đạn chạm trúng cá
      crosshairEl.classList.add('hit');
      clearTimeout(hitMarkerTimer);
      hitMarkerTimer = setTimeout(() => crosshairEl.classList.remove('hit'), 160);

      // Hiện thanh máu cho mục tiêu nhiều máu (Manta Ray / Shark / Mermaid Boss)
      if (hitInfo.target.maxHp > 1) {
        const pct = Math.max(0, (hitInfo.target.hp / hitInfo.target.maxHp) * 100);
        targetNameEl.textContent = hitInfo.killed
          ? `DEFEATED: ${hitInfo.target.name}!`
          : `${hitInfo.target.name} (${hitInfo.target.hp}/${hitInfo.target.maxHp} HP)`;
        hpFillEl.style.width = `${pct}%`;
        hpFillEl.style.background = hitInfo.target.isBoss
          ? 'linear-gradient(90deg, #14b8a6, #facc15)'
          : 'linear-gradient(90deg, #06b6d4, #38bdf8)';
        targetBarEl.classList.add('visible');
        clearTimeout(targetBarTimer);
        targetBarTimer = setTimeout(() => targetBarEl.classList.remove('visible'), 1600);
      }
    }
  },
});

engine.addModule(weaponSystem);

// Nối sự kiện bắn (click chuột hoặc phím Space)
engine.fixedCamera.setFireHandler((ndcX, ndcY) => {
  const fired = weaponSystem.fire(ndcX, ndcY);
  if (fired) {
    crosshairEl.classList.add('recoil');
    setTimeout(() => crosshairEl.classList.remove('recoil'), 90);
  }
});

// Nút HUD & phím tắt
lockBtn.addEventListener('click', () => engine.fixedCamera.requestPointerLock());

function toggleLanes() {
  const on = marineLife.toggleLanesDebug();
  lanesBtn.classList.toggle('active', on);
}
lanesBtn.addEventListener('click', toggleLanes);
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

resetBtn.addEventListener('click', () => weaponSystem.resetScore());

// Khởi chạy vòng lặp đồ họa
engine.start((fps, { yawDeg, pitchDeg }) => {
  statsEl.textContent = `FPS: ${fps} | Yaw: ${yawDeg}° | Pitch: ${pitchDeg}°`;
});
