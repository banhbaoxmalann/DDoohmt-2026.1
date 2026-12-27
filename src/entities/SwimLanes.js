import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { getTerrainHeight } from '../world/terrainMath.js';

/**
 * Hệ thống 6 đường bơi thẳng cắt/tiếp tuyến xung quanh "vòng tầm nhìn" (như hình thiết kế):
 * - 6 đường phân bố đều mỗi 60° quanh camera (0, y, 0).
 * - Mỗi đường k có:
 *     normal  n_k = (cos θ_k, 0, sin θ_k)  (hướng ra rìa vòng tròn)
 *     tangent t_k = dir * (-sin θ_k, 0, cos θ_k) (hướng bơi thẳng dọc đường)
 * - Sinh vật xuất phát từ trong sương mù (s = -halfLength), bơi thẳng ngang qua vòng tầm nhìn
 *   (gần nhất tại s = 0 cách camera đúng bằng tangentDist) rồi khuất vào sương mù (s = +halfLength).
 */
export class SwimLanes {
  constructor() {
    this.count = CONFIG.lanes.count; // 6 đường
    this.halfLength = CONFIG.lanes.halfLength;
    this.lanes = [];

    for (let k = 0; k < this.count; k++) {
      const theta = (k / this.count) * Math.PI * 2 + Math.PI / 6;
      const dirSign = k % 2 === 0 ? 1 : -1; // Xen kẽ chiều bơi trái-phải cho tự nhiên
      const normal = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
      const tangent = new THREE.Vector3(-Math.sin(theta) * dirSign, 0, Math.cos(theta) * dirSign);

      // Mỗi đường cách tâm một khoảng hơi lệch nhẹ quanh bán kính vòng tầm nhìn (15.5 -> 19.5)
      const tangentDist = CONFIG.lanes.baseTangentDist + (k % 3 - 1) * 1.8;
      this.lanes.push({
        index: k,
        theta,
        dirSign,
        normal,
        tangent,
        tangentDist,
      });
    }

    // Nhóm hình học minh họa (bật/tắt bằng phím L hoặc nút trên HUD khi thuyết trình)
    this.debugGroup = this._buildDebugVisualizer();
    this.debugGroup.visible = false;
  }

  getLane(index) {
    return this.lanes[((index % this.count) + this.count) % this.count];
  }

  /**
   * Tính tọa độ 3D trên làn bơi thứ `laneIndex` tại quãng đường `s` ∈ [-halfLength, +halfLength]
   */
  samplePosition(laneIndex, s, radialOffset = 0, baseY = 4.5, waveY = 0, outVec = new THREE.Vector3()) {
    const lane = this.getLane(laneIndex);
    const d = lane.tangentDist + radialOffset;
    const x = lane.normal.x * d + lane.tangent.x * s;
    const z = lane.normal.z * d + lane.tangent.z * s;
    const groundY = getTerrainHeight(x, z);
    const y = Math.max(groundY + 1.8, baseY + waveY);
    outVec.set(x, y, z);
    return outVec;
  }

  toggleDebug() {
    this.debugGroup.visible = !this.debugGroup.visible;
    return this.debugGroup.visible;
  }

  _buildDebugVisualizer() {
    const group = new THREE.Group();
    const yLevel = 2.6;

    // 1. Vẽ vòng tròn "Vòng tầm nhìn"
    const circlePts = [];
    const segs = 72;
    const R = CONFIG.world.visionRadius;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      circlePts.push(new THREE.Vector3(Math.cos(a) * R, yLevel, Math.sin(a) * R));
    }
    const circleGeo = new THREE.BufferGeometry().setFromPoints(circlePts);
    const circleMat = new THREE.LineBasicMaterial({
      color: 0x38f9ff,
      transparent: true,
      opacity: 0.75,
    });
    group.add(new THREE.Line(circleGeo, circleMat));

    // 2. Vẽ 6 đường thẳng tiếp tuyến/cát tuyến có mũi tên hướng bơi
    const arrowGeo = new THREE.ConeGeometry(0.55, 1.8, 8);
    arrowGeo.rotateX(Math.PI / 2);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    const laneMat = new THREE.LineBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.75,
    });

    for (const lane of this.lanes) {
      const start = new THREE.Vector3(
        lane.normal.x * lane.tangentDist - lane.tangent.x * 32,
        yLevel + 0.3,
        lane.normal.z * lane.tangentDist - lane.tangent.z * 32
      );
      const end = new THREE.Vector3(
        lane.normal.x * lane.tangentDist + lane.tangent.x * 32,
        yLevel + 0.3,
        lane.normal.z * lane.tangentDist + lane.tangent.z * 32
      );
      const lineGeo = new THREE.BufferGeometry().setFromPoints([start, end]);
      group.add(new THREE.Line(lineGeo, laneMat));

      const arrow = new THREE.Mesh(arrowGeo, arrowMat);
      arrow.position.copy(end);
      arrow.lookAt(end.clone().add(lane.tangent));
      group.add(arrow);
    }

    return group;
  }
}
