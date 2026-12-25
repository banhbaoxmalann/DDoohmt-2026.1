import * as THREE from 'three';
import { SwimLanes } from './SwimLanes.js';
import { JellyfishGroup } from './Jellyfish.js';
import { FishFlock } from './FishFlock.js';
import { MermaidBoss } from './Mermaid.js';
import { SharkGroup } from './Shark.js';
import { MantaRayGroup } from './MantaRay.js';

export class MarineLife {
  constructor() {
    this.group = new THREE.Group();
    this.swimLanes = new SwimLanes();

    // 2 loài phát quang nổi bật
    this.jellyfish = new JellyfishGroup(this.swimLanes, 9);
    this.fishFlock = new FishFlock(this.swimLanes, 24);

    // 3 loài sinh vật bổ sung (Nàng tiên cá Boss + Cá mập + Cá đuối Manta)
    this.mermaids = new MermaidBoss(this.swimLanes, 2);
    this.sharks   = new SharkGroup(this.swimLanes, 3);
    this.mantas   = new MantaRayGroup(this.swimLanes, 4);

    this.group.add(this.swimLanes.debugGroup);
    this.group.add(this.jellyfish.group);
    this.group.add(this.fishFlock.group);
    this.group.add(this.mermaids.group);
    this.group.add(this.sharks.group);
    this.group.add(this.mantas.group);

    this.allTargets = [
      ...this.fishFlock.getTargets(),
      ...this.jellyfish.getTargets(),
      ...this.mantas.getTargets(),
      ...this.sharks.getTargets(),
      ...this.mermaids.getTargets(),
    ];
  }

  getTargets() {
    return this.allTargets;
  }

  toggleLanesDebug() {
    return this.swimLanes.toggleDebug();
  }

  update(elapsedTime, deltaTime) {
    this.jellyfish.update(elapsedTime, deltaTime);
    this.fishFlock.update(elapsedTime, deltaTime);
    this.mermaids.update(elapsedTime, deltaTime);
    this.sharks.update(elapsedTime, deltaTime);
    this.mantas.update(elapsedTime, deltaTime);
  }
}