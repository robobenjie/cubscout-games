export const LANDING_TIME = 2.6;
export const DISMOUNT_TIME = 0.85;
const SWING_TIME = 0.38;
export const DRAGON_REST = { x: -3.5, y: 0.57, z: 5 };
export const RIDER_START = { x: -0.9, z: 4.2 };

export const houses = [
  { x: -8.3, z: -4.9, w: 5.6, d: 5.3, roof: "#b65137", wall: "#e0bf87" },
  { x: 8.7, z: -5.5, w: 6.5, d: 5.8, roof: "#586a65", wall: "#d9bd91" },
  { x: -9.4, z: -16.8, w: 6.6, d: 5.5, roof: "#9d4739", wall: "#cfb594" },
  { x: 8.9, z: -18.4, w: 5.8, d: 5.8, roof: "#a76a3d", wall: "#e6c993" },
  { x: 1.4, z: -25.4, w: 9, d: 5.1, roof: "#813e34", wall: "#dac19a" },
];

export const well = { x: 0.3, z: -12.4, w: 2.65, d: 2.65 };

export const meadow = [
  [-2.4, 1], [3.2, 2], [4, -1.2], [-3.1, -2.6], [3.4, -6], [-4.1, -8.7],
  [4.35, -10.1], [-4.2, -12], [4.7, -14.7], [-3.8, -17.7], [4.6, -21.2], [-5.2, -22.1],
] as const;

const solids = [...houses, well, { x: DRAGON_REST.x, z: DRAGON_REST.z, w: 2.8, d: 5.1 }];

export function newVillage() {
  return {
    time: 0,
    x: RIDER_START.x,
    z: RIDER_START.z,
    angle: 0,
    stride: 0,
    moving: false,
    swingUntil: 0,
    grass: meadow.map(() => true),
    trimmed: 0,
  };
}

export type Village = ReturnType<typeof newVillage>;

function canWalk(x: number, z: number) {
  return x >= -13 && x <= 13 && z >= -28.7 && z <= 11 &&
    solids.every((solid) => Math.abs(x - solid.x) > solid.w / 2 + 0.29 || Math.abs(z - solid.z) > solid.d / 2 + 0.29);
}

export function advanceVillage(village: Village, dt: number, dx: number, dz: number, strike: boolean) {
  village.time += dt;
  if (village.time < LANDING_TIME + DISMOUNT_TIME) return;
  const speed = 5.4 / Math.max(1, Math.hypot(dx, dz));
  const nextX = village.x + dx * speed * dt;
  const nextZ = village.z + dz * speed * dt;
  const oldX = village.x;
  const oldZ = village.z;
  if (canWalk(nextX, village.z)) village.x = nextX;
  if (canWalk(village.x, nextZ)) village.z = nextZ;
  village.moving = village.x !== oldX || village.z !== oldZ;
  if (dx || dz) village.angle = Math.atan2(-dx, -dz);
  if (village.moving) village.stride += dt * 13;

  if (strike && village.time >= village.swingUntil) {
    village.swingUntil = village.time + SWING_TIME;
    meadow.forEach(([x, z], index) => {
      const offsetX = x - village.x;
      const offsetZ = z - village.z;
      const ahead = -Math.sin(village.angle) * offsetX - Math.cos(village.angle) * offsetZ;
      if (village.grass[index] && ahead > -0.2 && Math.hypot(offsetX, offsetZ) < 1.85) {
        village.grass[index] = false;
        village.trimmed++;
      }
    });
  }
}

export function swingProgress(village: Village) {
  return Math.max(0, (village.swingUntil - village.time) / SWING_TIME);
}
