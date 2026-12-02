export const FLAP_INTERVAL = 2;
const TREE_INTERVAL = 3;
const FAST_TREE_INTERVAL = 2;
const FAST_TREE_SCORE = 15;
export const VILLAGE_SCORE = 30;
export const FLIGHT_SPEED = 19;
export const TREE_START = -47;
export const EDGE = 7.2;
export const TREE_WIDTHS = { redwood: 2.65, ponderosa: 1.85, oak: 3 };
export type TreeKind = keyof typeof TREE_WIDTHS;
const TREE_ORDER: readonly TreeKind[] = ["redwood", "redwood", "ponderosa", "oak"];
export const BURN_DURATION = 0.38;
export const FIRE_DURATION = 2;
export const FIRE_COOLDOWN = 3;
const FIRE_RANGE = 9.5;
const TREE_END = 15;
export const MAX_ACTIVE_TREES = Math.ceil((TREE_END - TREE_START) / FLIGHT_SPEED / FAST_TREE_INTERVAL);

type Tree = { kind: TreeKind; x: number; z: number; passed: boolean; burnedAt: number | null };
type Flight = {
  time: number;
  x: number;
  nextTree: number;
  spawned: number;
  score: number;
  crashed: boolean;
  trees: Tree[];
  fireEndsAt: number | null;
  fireReadyAt: number;
};

export function newFlight(): Flight {
  return { time: 0, x: 0, nextTree: TREE_INTERVAL, spawned: 0, score: 0, crashed: false, trees: [], fireEndsAt: null, fireReadyAt: 0 };
}

export function advanceFlight(flight: Flight, dt: number, steering: number, fireHeld: boolean, random = Math.random) {
  if (flight.crashed || flight.score >= VILLAGE_SCORE) return;
  flight.time += dt;
  if (flight.fireEndsAt !== null && (!fireHeld || flight.time >= flight.fireEndsAt)) {
    flight.fireReadyAt = Math.min(flight.time, flight.fireEndsAt) + FIRE_COOLDOWN;
    flight.fireEndsAt = null;
  }
  if (fireHeld && flight.fireEndsAt === null && flight.time >= flight.fireReadyAt) {
    flight.fireEndsAt = flight.time + FIRE_DURATION;
  }
  flight.x = Math.min(EDGE, Math.max(-EDGE, flight.x + steering * 9.5 * dt));
  for (const tree of flight.trees) {
    tree.z += FLIGHT_SPEED * dt;
    if (tree.passed) continue;
    const halfWidth = TREE_WIDTHS[tree.kind] / 2;
    const flameX = flight.x - tree.z * steering * 0.15;
    if (flight.fireEndsAt !== null && tree.z < -1.15 && tree.z >= -FIRE_RANGE && Math.abs(flameX - tree.x) < halfWidth + 0.45) {
      tree.burnedAt = flight.time;
    }
    // The wings can brush past a trunk. Check the dragon's body for a crash.
    if (tree.burnedAt === null && Math.abs(tree.z) < 1.15 && Math.abs(flight.x - tree.x) < halfWidth + 0.64) {
      flight.crashed = true;
      return;
    }
    if (tree.burnedAt !== null || tree.z > 1.15) {
      tree.passed = true;
      flight.score++;
      if (flight.score === VILLAGE_SCORE) return;
      if (flight.score === FAST_TREE_SCORE) {
        flight.nextTree = Math.max(flight.time, flight.nextTree - TREE_INTERVAL + FAST_TREE_INTERVAL);
      }
    }
  }
  const oldestTree = flight.trees[0];
  if (oldestTree && oldestTree.z > TREE_END) flight.trees.shift();
  if (flight.spawned < VILLAGE_SCORE && flight.time >= flight.nextTree) {
    const firstTree = flight.spawned === 0;
    const x = firstTree ? 0 : Math.max(-6.2, Math.min(6.2, flight.x + (random() - 0.5) * 3));
    const kind = TREE_ORDER[flight.spawned % TREE_ORDER.length];
    flight.spawned++;
    flight.trees.push({ kind, x, z: TREE_START + (flight.time - flight.nextTree) * FLIGHT_SPEED, passed: false, burnedAt: null });
    flight.nextTree += flight.score >= FAST_TREE_SCORE ? FAST_TREE_INTERVAL : TREE_INTERVAL;
  }
}

export function wingAngle(time: number) {
  const phase = (time % FLAP_INTERVAL) / 0.72;
  if (phase >= 1) return 0.14;
  const lift = phase * Math.PI * 2;
  return 0.14 + Math.sin(lift) * (phase < 0.5 ? 0.87 : 0.53);
}
