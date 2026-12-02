import * as THREE from "three";

const cube = new THREE.BoxGeometry();
const colors = {
  scarlet: "#e84e37", vermilion: "#bc3028", shadow: "#872927", ember: "#fa6946",
  cream: "#efbc73", horn: "#f7d8a5", eye: "#ffda5f", pupil: "#28191d",
  tunic: "#35917b", sleeve: "#20675f", belt: "#573a38", skin: "#dd9263",
  hair: "#3d2b2c", scarf: "#ffc351", boot: "#283538",
  steel: "#c5e2dc", edge: "#f3ffec",
};
const materials = Object.fromEntries(
  Object.entries(colors).map(([key, color]) => [key, new THREE.MeshLambertMaterial({ color })]),
) as Record<keyof typeof colors, THREE.MeshLambertMaterial>;

function block(parent: THREE.Group, color: keyof typeof colors, x: number, y: number, z: number, w: number, h: number, d: number) {
  const part = new THREE.Mesh(cube, materials[color]);
  part.position.set(x, y, z);
  part.scale.set(w, h, d);
  parent.add(part);
}

export function makeDragon() {
  const dragon = new THREE.Group();

  block(dragon, "scarlet", 0, 0, 0.07, 1.45, 0.86, 2.12);
  block(dragon, "cream", 0, -0.32, -0.08, 1.12, 0.33, 1.95);
  block(dragon, "vermilion", 0, 0.26, 0.7, 1.24, 0.63, 0.92);
  block(dragon, "scarlet", 0, 0.17, -0.99, 0.76, 0.81, 0.97);
  block(dragon, "ember", 0, 0.45, -1.58, 1.01, 0.7, 0.91);
  block(dragon, "vermilion", 0, 0.34, -2.12, 0.83, 0.42, 0.56);
  const jaw = new THREE.Group();
  jaw.position.set(0, 0.15, -1.7);
  dragon.add(jaw);
  block(jaw, "cream", 0, 0, -0.33, 0.74, 0.12, 0.71);
  const mouth = new THREE.Object3D();
  mouth.position.set(0, 0.17, -2.41);
  dragon.add(mouth);
  block(dragon, "belt", 0, 0.47, 0.25, 1.05, 0.25, 0.8);
  for (const side of [-1, 1]) {
    block(dragon, "horn", side * 0.36, 0.85, -1.35, 0.16, 0.27, 0.17);
    block(dragon, "horn", side * 0.36, 1.01, -1.23, 0.13, 0.18, 0.17);
    block(dragon, "eye", side * 0.502, 0.55, -1.75, 0.04, 0.19, 0.27);
    block(dragon, "pupil", side * 0.53, 0.55, -1.79, 0.018, 0.15, 0.076);
    block(dragon, "shadow", side * 0.38, 0.49, -2.27, 0.1, 0.05, 0.12);
    block(dragon, "vermilion", side * 0.62, -0.22, 0.69, 0.43, 0.45, 0.52);
    block(dragon, "scarlet", side * 0.69, -0.41, 0.99, 0.27, 0.25, 0.6);
    block(dragon, "horn", side * 0.68, -0.45, 1.31, 0.16, 0.1, 0.14);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.03, 0.94);
  dragon.add(tail);
  for (let i = 0; i < 8; i++) {
    const taper = 0.68 - i * 0.069;
    block(tail, i % 2 ? "scarlet" : "vermilion", i * i * 0.012, i * 0.01, i * 0.33, taper, taper * 0.82, 0.36);
    if (i < 5) block(tail, "ember", i * i * 0.012, taper * 0.57, i * 0.33, 0.15, 0.24 - i * 0.023, 0.16);
  }
  block(tail, "ember", 0.68, 0.11, 2.66, 0.43, 0.16, 0.33);
  block(tail, "shadow", 0.84, 0.13, 2.92, 0.16, 0.13, 0.24);

  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.59, 0.22, -0.28);
    dragon.add(wing);
    // Each column is one strip of the wing, with a stepped front and trailing edge.
    const front = [-1, -2, -3, -4, -4, -4, -3, -3, -2, -1, 0, 1];
    const back = [7, 7, 6, 5, 4, 6, 5, 4, 3, 4, 3, 2];
    for (let i = 0; i < front.length; i++) {
      const x = side * (i + 0.5) * 0.32;
      for (let j = front[i]; j <= back[i]; j++) {
        const rim = j === front[i] || j === back[i];
        const rib = j === Math.round(i * 0.58) - 3 || j === Math.round(i * 0.32) + 1;
        block(wing, rim ? "shadow" : rib ? "ember" : "vermilion", x, i * 0.026, j * 0.28, 0.321, rim ? 0.16 : 0.09, 0.281);
      }
    }
    return { wing, side };
  });

  const { rider, scarf } = makeRider(false);
  rider.position.set(0, 0.54, 0.1);
  dragon.add(rider);
  return { dragon, rider, wings, tail, scarf, jaw, mouth };
}

export function makeRider(standing: boolean) {
  const rider = new THREE.Group();
  block(rider, "tunic", 0, 0.47, 0.05, 0.55, 0.65, 0.4);
  block(rider, "belt", 0, 0.21, 0.05, 0.56, 0.12, 0.42);
  block(rider, "skin", 0, 0.96, -0.025, 0.44, 0.44, 0.42);
  block(rider, "hair", 0, 1.16, 0.04, 0.49, 0.19, 0.44);
  block(rider, "hair", 0, 0.99, 0.24, 0.49, 0.29, 0.12);
  block(rider, "scarf", 0, 0.75, 0, 0.56, 0.13, 0.49);
  const scarf = new THREE.Group();
  scarf.position.set(0.13, 0.73, 0.2);
  rider.add(scarf);
  block(scarf, "scarf", 0.04, 0.01, 0.25, 0.18, 0.1, 0.56);
  block(scarf, "scarf", 0.11, 0.04, 0.67, 0.17, 0.09, 0.37);
  const legs: THREE.Group[] = [];
  const swordArm = new THREE.Group();
  if (standing) {
    rider.children.forEach((part) => { part.position.y += 0.63; });
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.16, 0.72, 0.06);
      block(leg, "sleeve", 0, -0.24, 0, 0.23, 0.52, 0.27);
      block(leg, "boot", 0, -0.6, -0.08, 0.23, 0.23, 0.4);
      legs.push(leg);
      rider.add(leg);
    }
    block(rider, "sleeve", -0.36, 1.03, 0, 0.17, 0.43, 0.24);
    block(rider, "skin", -0.36, 0.77, -0.04, 0.15, 0.16, 0.18);
    swordArm.position.set(0.34, 1.22, 0.02);
    block(swordArm, "sleeve", 0, -0.16, 0, 0.18, 0.39, 0.24);
    block(swordArm, "skin", 0, -0.39, 0, 0.17, 0.15, 0.18);
    block(swordArm, "belt", 0, -0.39, -0.18, 0.1, 0.1, 0.36);
    block(swordArm, "scarf", 0, -0.39, -0.33, 0.34, 0.12, 0.12);
    block(swordArm, "steel", 0, -0.39, -0.8, 0.17, 0.095, 0.85);
    block(swordArm, "edge", 0, -0.39, -1.25, 0.09, 0.075, 0.13);
    rider.add(swordArm);
  } else {
    for (const side of [-1, 1]) {
      block(rider, "sleeve", side * 0.32, 0.48, -0.12, 0.18, 0.22, 0.43);
      block(rider, "skin", side * 0.33, 0.42, -0.38, 0.14, 0.14, 0.2);
      block(rider, "sleeve", side * 0.46, 0.07, 0.07, 0.23, 0.25, 0.36);
      block(rider, "boot", side * 0.57, -0.14, -0.06, 0.21, 0.21, 0.38);
    }
  }
  return { rider, scarf, legs, swordArm };
}
