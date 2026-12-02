import * as THREE from "three";
import { TREE_WIDTHS, type TreeKind } from "./flight";

export type Block = [x: number, y: number, z: number, w: number, h: number, d: number, color: string];
const cube = new THREE.BoxGeometry();
const wood = ["#543126", "#69402e", "#794633", "#89513a", "#a26243"];
const greens = ["#163b30", "#20503b", "#2b5d42", "#3c6b49", "#527c54"];

function rng(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const blockMaterial = new THREE.MeshLambertMaterial();

export function pack(blocks: Block[]) {
  const mesh = new THREE.InstancedMesh(cube, blockMaterial, blocks.length);
  const shape = new THREE.Object3D();
  const tint = new THREE.Color();
  blocks.forEach(([x, y, z, w, h, d, color], index) => {
    shape.position.set(x, y, z);
    shape.scale.set(w, h, d);
    shape.updateMatrix();
    mesh.setMatrixAt(index, shape.matrix);
    mesh.setColorAt(index, tint.set(color));
  });
  return mesh;
}

function redwood(blocks: Block[], x: number, z: number, width: number, h: number, random: () => number, obstacle = false) {
  const bark = obstacle ? ["#743d2c", "#89503a", "#9d5236", "#b36a47", "#d18353"] : wood;
  const pick = (colors: string[]) => colors[Math.floor(random() * colors.length)];
  blocks.push([x, h * 0.5, z, width, h, width * 0.83, bark[1]]);
  blocks.push([x, 0.38, z, width * 1.52, 0.76, width * 1.3, bark[0]]);
  blocks.push([x, 0.95, z, width * 1.18, 0.9, width * 1.04, bark[2]]);
  for (let i = 0; i < 6; i++) {
    const offset = (i / 5 - 0.5) * width;
    const start = random() * 2.8;
    const length = h * (0.54 + random() * 0.38);
    blocks.push([x + offset, start + length / 2, z + width * 0.435, width * (0.055 + random() * 0.09), length, width * 0.12, pick(bark)]);
    blocks.push([x + (i % 2 ? 0.51 : -0.51) * width, length * 0.51, z + offset * 0.78, 0.13, length, width * 0.08, pick(bark)]);
  }
  for (let i = 0; i < 6; i++) {
    const spread = width * (3.5 - i * 0.39);
    const y = h * (0.63 + i * 0.077);
    blocks.push([x, y, z, spread, 1.5, spread * 0.86, greens[Math.min(i, 4)]]);
    blocks.push([x + (random() - 0.5) * spread, y + 0.45, z + (random() - 0.5) * spread, spread * 0.66, 0.95, spread * 0.64, pick(greens)]);
  }
}

export const FOREST_LENGTH = 90;

export function makeForest() {
  return [0, 1, 2].map((segment) => {
    const random = rng(771 + segment * 400);
    const blocks: Block[] = [];
    blocks.push([0, -0.34, -FOREST_LENGTH / 2, 104, 0.66, FOREST_LENGTH, "#334833"]);
    for (let i = 0; i < 130; i++) {
      const x = (random() - 0.5) * 105;
      const z = -random() * FOREST_LENGTH;
      const palette = ["#354b35", "#40533a", "#46553a", "#4b573b", "#546040", "#526349"];
      blocks.push([x, -0.012, z, 1 + random() * 8, 0.044, 0.5 + random() * 4, palette[i % palette.length]]);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 32; i++) {
        const x = side * (i < 9 ? 9.5 + random() * 4 : 14 + random() * 31);
        const z = -(i < 9 ? (i * 10 + random() * 5) : random() * FOREST_LENGTH);
        redwood(blocks, x, z, 1.18 + random() * 2.8, 13 + random() * 17, random);
      }
    }
    for (let i = 0; i < 120; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * (7.4 + random() * 24);
      const z = -random() * FOREST_LENGTH;
      const plant = random();
      if (plant < 0.14) {
        blocks.push([x, 0.29, z, 0.62, 0.56, 0.71, "#57594d"], [x + 0.22, 0.17, z + 0.3, 0.61, 0.33, 0.6, "#6f7659"]);
      } else if (plant < 0.31) {
        blocks.push([x, 0.17, z, 0.12, 0.36, 0.12, "#c6ae80"], [x, 0.4, z, 0.39, 0.14, 0.36, "#cb7343"]);
      } else {
        const color = plant < 0.6 ? "#527949" : "#6c8951";
        blocks.push([x, 0.21, z, 0.17, 0.42, 0.17, color]);
        blocks.push([x - 0.19, 0.31, z, 0.4, 0.09, 0.16, color], [x + 0.19, 0.43, z, 0.39, 0.1, 0.16, color]);
        blocks.push([x, 0.53, z - 0.12, 0.16, 0.12, 0.34, color]);
      }
    }
    return pack(blocks);
  });
}

function ponderosa(blocks: Block[]) {
  const width = TREE_WIDTHS.ponderosa;
  const random = rng(552);
  blocks.push([0, 7.1, 0, width, 14.2, 1.6, "#ab6940"]);
  blocks.push([0, 0.42, 0, 2.35, 0.84, 2.05, "#784733"]);
  const bark = ["#774638", "#b67848", "#cd9158", "#935738"];
  for (let row = 0; row < 12; row++) {
    for (let column = 0; column < 3; column++) {
      const y = 0.85 + row * 1.01 + random() * 0.31;
      const offset = (column - 1) * 0.59;
      const height = 0.47 + random() * 0.32;
      const color = bark[Math.floor(random() * bark.length)];
      blocks.push([offset, y, 0.82, 0.36 + random() * 0.2, height, 0.1, color]);
      blocks.push([column % 2 ? -0.94 : 0.94, y, offset, 0.13, height, 0.43, color]);
    }
  }
  // Ponderosa branches form separate clumps above a long, open trunk.
  for (let i = 0; i < 5; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const y = 8.8 + i * 1.36;
    const reach = 2.4 - i * 0.33;
    blocks.push([side * reach * 0.5, y, 0, reach, 0.28, 0.43, "#814a31"]);
    blocks.push([side * reach, y + 0.54, -0.2, 3.18 - i * 0.27, 0.86, 2.7, "#3c6640"]);
    blocks.push([side * reach, y + 1.02, 0, 2.33 - i * 0.19, 0.66, 1.95, "#60814b"]);
  }
  blocks.push([0, 14.7, 0, 2.65, 1.1, 2.3, "#507441"], [0, 15.5, 0, 1.58, 0.94, 1.38, "#779859"]);
}

function oak(blocks: Block[]) {
  const width = TREE_WIDTHS.oak;
  blocks.push([0, 3.5, 0, width, 7, 2.45, "#614438"]);
  blocks.push([0, 0.44, 0, 3.8, 0.88, 3.35, "#50362e"]);
  blocks.push([-0.83, 3.3, 1.28, 0.34, 5.6, 0.25, "#815d49"]);
  blocks.push([0.7, 3.7, 1.28, 0.43, 6.2, 0.21, "#3d2f29"]);
  const forks = [[-2.4, 7.9, -0.3], [0.9, 9.6, -1.1], [2.8, 7.95, 0.6], [0.25, 8.65, 2]];
  for (const [x, y, z] of forks) {
    blocks.push([x * 0.57, y - 1.1, z * 0.5, 1.25 + Math.abs(x), 1.03, 0.98 + Math.abs(z), "#664738"]);
    blocks.push([x, y, z, 1.13, 2.1, 1, "#694c3d"]);
    blocks.push([x, y + 0.83, z, 4.3, 1.32, 3.9, "#4b6036"]);
    blocks.push([x - 0.27, y + 1.74, z, 4.05, 1.08, 3.58, "#737e43"]);
    blocks.push([x + 0.17, y + 2.51, z - 0.19, 2.79, 0.75, 2.49, "#879553"]);
  }
}

export function makeObstacle(kind: TreeKind) {
  const blocks: Block[] = [];
  if (kind === "redwood") redwood(blocks, 0, 0, TREE_WIDTHS.redwood, 19.5, rng(713), true);
  else if (kind === "ponderosa") ponderosa(blocks);
  else oak(blocks);
  return pack(blocks);
}
