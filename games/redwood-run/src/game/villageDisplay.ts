import * as THREE from "three";
import { makeRider } from "./dragon";
import { makeObstacle, pack, type Block } from "./forest";
import { DISMOUNT_TIME, DRAGON_REST, LANDING_TIME, RIDER_START, houses, meadow, swingProgress, well, type Village } from "./village";

function buildVillage() {
  const blocks: Block[] = [[0, -0.4, -10, 103, 0.79, 92, "#747b4d"]];
  const path = ["#bea574", "#c8b383", "#ad966c", "#c5ae7e"];
  const grass = ["#76804e", "#6a7748", "#84905a", "#798550"];
  for (let i = 0; i < 155; i++) {
    const x = ((i * 43) % 147) * 0.26 - 19;
    const z = ((i * 31) % 164) * 0.29 - 34;
    blocks.push([x, -0.005, z, 0.65 + ((i * 13) % 11) * 0.34, 0.025, 0.64 + ((i * 9) % 13) * 0.2, grass[i % grass.length]]);
  }
  blocks.push([0, 0.006, -7.6, 4.8, 0.035, 36, "#b49e72"]);
  for (let i = 0; i < 74; i++) {
    const x = ((i * 7) % 17) * 0.27 - 2.16;
    blocks.push([x, 0.027, 10.1 - i * 0.49, 0.42 + (i % 4) * 0.21, 0.025, 0.32 + (i % 3) * 0.15, path[i % path.length]]);
  }
  blocks.push([0, 0.012, -12.1, 9.6, 0.036, 6.7, "#b7a47c"]);
  for (let side = -1; side <= 1; side += 2) {
    for (const z of [-2.3, -13.7, -15.4]) {
      blocks.push([side * 3.7, 0.021, z, 3.4, 0.038, 1.38, "#af9b75"]);
      blocks.push([side * 2.58, 1.1, z + 0.7, 0.19, 2.2, 0.19, "#594435"]);
      blocks.push([side * 2.58, 2.15, z + 0.7, 0.39, 0.42, 0.39, "#ffcb73"]);
      blocks.push([side * 2.58, 2.42, z + 0.7, 0.53, 0.14, 0.53, "#493f34"]);
    }
  }

  for (const { x, z, w, d, wall, roof } of houses) {
    const front = z + d / 2;
    blocks.push([x, 0.25, z, w + 0.18, 0.5, d + 0.17, "#827666"]);
    blocks.push([x, 1.85, z, w, 3.2, d, wall]);
    for (const side of [-1, 1]) {
      blocks.push([x + side * (w / 2 - 0.13), 1.95, front, 0.28, 3.3, 0.19, "#644536"]);
      const window = x + side * (w * 0.29);
      blocks.push([window, 1.98, front + 0.024, 0.93, 1.05, 0.14, "#654935"]);
      blocks.push([window, 1.99, front + 0.11, 0.66, 0.76, 0.035, "#f5cf79"]);
      blocks.push([window, 1.98, front + 0.136, 0.075, 0.76, 0.035, "#86633f"]);
      blocks.push([window, 1.96, front + 0.14, 0.68, 0.075, 0.035, "#86633f"]);
      blocks.push([x + side * (w / 2 + 0.08), 2.01, z, 0.17, 1.05, 0.98, "#774f38"]);
      blocks.push([x + side * (w / 2 + 0.17), 2.01, z, 0.04, 0.73, 0.71, "#e0ad62"]);
    }
    blocks.push([x, 1.13, front + 0.075, 1.12, 2.24, 0.16, "#66412f"]);
    blocks.push([x + 0.36, 1.14, front + 0.18, 0.09, 0.12, 0.1, "#e2ac5c"]);
    blocks.push([x, 0.16, front + 0.34, 1.56, 0.29, 0.81, "#a1947b"]);
    for (let tier = 0; tier < 6; tier++) {
      const width = (w + 0.88) * (1 - tier * 0.16);
      blocks.push([x, 3.53 + tier * 0.36, z, width, 0.39, d + 0.79, roof]);
    }
    blocks.push([x + w * 0.29, 4.86, z - 0.83, 0.65, 2.18, 0.69, "#796253"]);
    blocks.push([x + w * 0.29, 5.98, z - 0.83, 0.86, 0.23, 0.88, "#544642"]);
  }

  for (const side of [-1, 1]) {
    blocks.push([well.x + side * 1.08, 0.52, well.z, 0.39, 1.04, 2.5, "#918777"]);
    blocks.push([well.x, 0.52, well.z + side * 1.08, 2.5, 1.04, 0.39, "#a99b84"]);
    blocks.push([well.x + side * 0.97, 1.97, well.z, 0.21, 2.7, 0.23, "#654a34"]);
  }
  blocks.push([well.x, 0.52, well.z, 1.9, 0.08, 1.87, "#4c898c"]);
  blocks.push([well.x, 3.32, well.z, 3.08, 0.27, 2.31, "#8a4d39"]);
  blocks.push([well.x, 3.62, well.z, 2.02, 0.38, 2.31, "#a75a3e"]);
  blocks.push([well.x, 3.92, well.z, 1.03, 0.29, 2.31, "#ba7049"]);
  return pack(blocks);
}

export function makeVillageDisplay() {
  const group = new THREE.Group();
  const town = buildVillage();
  const woods = Array.from({ length: 26 }, (_, i) => {
    const tree = makeObstacle(i % 5 === 0 ? "oak" : "redwood");
    const side = i % 2 ? 1 : -1;
    tree.position.set(side * (15.8 + ((i * 7) % 9 + (i % 5) * 1.35)), 0, 17 - Math.floor(i / 2) * 4.65);
    tree.scale.setScalar(0.62 + ((i * 17) % 11) * 0.029);
    return tree;
  });
  const patches = meadow.map(([x, z], i) => {
    const blades: Block[] = [];
    for (let blade = 0; blade < 7; blade++) {
      const height = 0.23 + ((blade * 7 + i) % 6) * 0.09;
      const offsetX = (blade % 3 - 1) * 0.22;
      const offsetZ = (Math.floor(blade / 3) - 1) * 0.28;
      blades.push([x + offsetX, height / 2, z + offsetZ, 0.1 + blade % 2 * 0.05, height, 0.13, blade % 2 ? "#b8a055" : "#556237"]);
    }
    return pack(blades);
  });
  const { rider, legs, swordArm, scarf } = makeRider(true);
  group.add(town, ...woods, ...patches, rider);
  group.visible = false;

  return {
    group,
    drawRider(village: Village) {
      const hop = THREE.MathUtils.clamp((village.time - LANDING_TIME) / DISMOUNT_TIME, 0, 1);
      rider.visible = village.time >= LANDING_TIME;
      if (hop < 1) {
        rider.position.set(
          THREE.MathUtils.lerp(DRAGON_REST.x, RIDER_START.x, hop),
          (1 - hop) * 0.85 + Math.sin(hop * Math.PI) * 0.97,
          THREE.MathUtils.lerp(DRAGON_REST.z, RIDER_START.z, hop),
        );
        rider.rotation.y = THREE.MathUtils.lerp(-Math.PI / 2, 0, hop);
      } else {
        rider.position.set(village.x, village.moving ? Math.abs(Math.sin(village.stride)) * 0.065 : 0, village.z);
        rider.rotation.y = village.angle;
      }
      legs.forEach((leg, i) => { leg.rotation.x = village.moving ? Math.sin(village.stride) * (i === 0 ? 0.62 : -0.62) : 0; });
      scarf.rotation.x = Math.sin(village.time * (village.moving ? 12 : 4)) * 0.15;
      const swing = swingProgress(village);
      swordArm.rotation.set(swing > 0 ? -0.98 : 0.34, swing > 0 ? THREE.MathUtils.lerp(-1.75, 1.8, swing) : -0.22, -0.16);
      patches.forEach((patch, i) => { patch.visible = village.grass[i]; });
    },
    dispose() {
      for (const mesh of [town, ...woods, ...patches]) mesh.dispose();
    },
  };
}
