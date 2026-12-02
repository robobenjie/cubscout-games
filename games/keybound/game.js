import * as T from "./three.js";

// Try changing these three numbers to change how the knight feels.
const size = 0.85;
const speed = 6,
  jumpSpeed = 12,
  gravity = 29;
// Each island has a left edge, a right edge and a height.
const islands = [
  [-7, 6, 0],
  [8, 13, 1],
  [15, 20, 2],
  [23, 29, 0],
  [31, 35, 1.3],
  [37, 43, 2.6],
  [46, 51, 1],
  [53, 63, 2],
];
const keySpots = [
  [3, 0],
  [18, 2],
  [26, 0],
  [41, 2.6],
  [58, 2],
];
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 120);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.append(renderer.domElement);
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
scene.fog = new T.Fog(0xb7dff5, 26, 69);
scene.add(new T.HemisphereLight(0xfff9ee, 0xffced8, 1.85));
const sun = new T.DirectionalLight(0xffefce, 2.15);
sun.position.set(-7, 10, 5);
scene.add(sun);
function resize() {
  const aspect = innerWidth / innerHeight,
    h = Math.max(5.65, 4.9 / aspect);
  Object.assign(camera, {
    left: -h * aspect,
    right: h * aspect,
    top: h,
    bottom: -h,
  });
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
window.onresize = resize;
resize();
let seed = 8;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const pick = (a) => a[Math.floor(rand() * a.length)];
function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const cube = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 16, 12),
  rock = new T.DodecahedronGeometry(),
  gem = new T.OctahedronGeometry();
const mats = new Map();
function material(c) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, flatShading: true }));
  return mats.get(c);
}
function shape(g, geo, c, x, y, z, w = 1, h = w, d = w) {
  const m = new T.Mesh(geo, c.isMaterial ? c : material(c));
  g.add(m);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const box = (p, ...a) => shape(p, cube, ...a),
  ball = (p, ...a) => shape(p, round, ...a),
  chunk = (p, ...a) => shape(p, rock, ...a);
const tubes = {};
function tube(p, c, x, y, z, a, b, h, n = 16) {
  const key = [a / b, n].join();
  return shape(
    p,
    (tubes[key] ??= new T.CylinderGeometry(a / b, 1, 1, n)),
    c,
    x,
    y,
    z,
    b,
    h,
    b,
  );
}
const ink = 0x192342,
  gold = 0xffb326,
  cream = 0xffed9a,
  red = 0xf43847,
  wood = 0x80434a;
const glow = new T.MeshBasicMaterial({ color: 0xfff9ac });
const shade = new T.MeshBasicMaterial({
  color: 0x294259,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
});
const garden = group(scene),
  land = group(garden),
  far = group(garden),
  middle = group(garden);
// Distant layers scroll more slowly. This trick is called parallax.
for (let i = -7; i < 16; i++) {
  const x = i * 4,
    h = 5 + rand() * 9;
  tube(far, 0x5985bc, x, -16 + h / 2, -34, 0.35, 6, h, 6);
  for (let j = 0; j < 6; j++)
    chunk(far, 0xfff9eb, x + rand() * 3, -11 + rand(), -27, 3, 1.6, 2);
  if (i % 3 === 0) {
    const cloud = group(far, x, rand() * 2 - 0.3, -26);
    for (let j = -2; j <= 2; j++)
      chunk(
        cloud,
        0xfffdf4,
        j * 0.85,
        0,
        0,
        1.45,
        1.25 - 0.38 * Math.abs(j),
        1,
      );
    chunk(cloud, 0xfffdf4, 0, -0.4, 0, 4, 0.25, 1);
  }
}
function tree(p, x, y, z, s, autumn) {
  const g = group(p, x, y, z);
  g.scale.setScalar(s);
  ball(g, shade, 0, 0.025, 0, 1.5, 0.01, 0.65);
  tube(g, wood, 0, 1.4, 0, 0.13, 0.32, 2.8, 7).rotation.z = -0.12;
  tube(g, wood, -0.35, 1.85, 0, 0.11, 0.18, 1.5, 6).rotation.z = 0.72;
  const colors = autumn
    ? [0xc95525, 0xf78529, 0xffb934, 0xffd053]
    : [0x147b69, 0x259e69, 0x60bd55, 0x93d256];
  for (const [a, b, c, r, k] of [
    [0.2, 2.6, 0, 1.35, 0],
    [-1, 2.5, 0, 1, 1],
    [1.1, 3, 0, 1, 1],
    [0.4, 3.55, 0, 1.3, 2],
    [-0.55, 3.2, 0.3, 0.94, 2],
    [0.1, 4.1, 0.1, 0.83, 3],
  ])
    chunk(g, colors[k], a, b, c, r, r * 0.86, r).rotation.y = rand() * 4;
}
for (let i = -3; i < 9; i++) {
  const g = group(middle, 5 + i * 10, -2.3 + rand() * 2, -16 - rand() * 5);
  tube(g, 0x53648a, 0, -2, 0, 2.2, 0.22, 4, 7);
  tube(g, 0x58b29a, 0, 0, 0, 2.2, 2.12, 0.32, 7);
  if (i % 2 === 0) {
    for (let j of [-1, 0, 1]) {
      const h = j === 0 ? 3.1 : 1.7;
      tube(g, 0xc1b5a8, j * 0.85, h / 2, 0, 0.46, 0.52, h, 8);
      tube(g, 0x47699d, j * 0.85, h + 0.54, 0, 0.03, 0.63, 1.2, 8);
      box(g, 0x48557a, j * 0.85, h - 0.48, 0.47, 0.15, 0.4, 0.05);
    }
    box(g, wood, 0, 4.48, 0, 0.04, 0.62, 0.04);
    box(g, red, 0.27, 4.63, 0, 0.54, 0.26, 0.03);
  } else tree(g, 0, 0.16, 0, 0.66, false);
  for (let j = 0; j < 3; j++)
    box(
      g,
      j % 2 ? 0x9deffa : 0x61caec,
      -1 + j * 0.16,
      -3.9,
      1.88,
      0.18,
      8,
      0.15,
    );
}
const grass = [0x4fae47, 0x80ca39, 0xa5d943],
  stones = [0x58445e, 0x854f51, 0xa56851, 0x684755];
for (const [l, r, y] of islands) {
  const w = r - l,
    g = group(land, l, y);
  box(g, 0x794952, w / 2, -1, 0, w - 0.12, 1.6, 3.28);
  box(g, 0x60aa37, w / 2, -0.3, 0, w, 0.45, 3.65);
  box(g, 0x98d643, w / 2, -0.1, 0, w, 0.19, 3.65);
  for (let j = 0.5; j < w; j++) {
    const h = 2 + rand() * 2 + 2 * Math.sin((j / w) * Math.PI);
    tube(g, pick(stones), j, -0.6 - h / 2, 0, 0.88, 0.12, h, 6).scale.z *= 2.25;
    chunk(g, pick(stones), j, -1.38, 1.37, 0.72, 1 + rand() * 0.5, 0.6);
    chunk(g, pick(grass), j, -0.32, 1.69, 0.72, 0.26 + rand() * 0.25, 0.35);
    if (rand() < 0.32)
      for (let k = 0; k < 6; k++)
        chunk(
          g,
          0x2d9955,
          j + 0.09 * Math.sin(k * 4),
          -0.46 - k * 0.2,
          1.96,
          0.15,
          0.2,
          0.1,
        );
    chunk(
      g,
      pick([0xe8bb76, 0xe5c986, 0xdbb870]),
      j,
      0.001,
      0,
      0.67,
      0.018,
      0.61,
    );
    if (rand() < 0.58) chunk(g, 0x258f62, j, 0.2, -1.35, 0.75, 0.48, 0.5);
    for (let z of [-1, 1.23]) {
      for (let k = -1; k <= 1; k++)
        shape(
          g,
          gem,
          pick(grass),
          j + k * 0.09,
          0.14,
          z,
          0.062,
          0.22,
          0.04,
        ).rotation.z = -k * 0.4;
      if (rand() < 0.56) {
        const c = pick([0xfffbe9, 0xff8293, 0xffbf22]);
        for (let n = 0; n < 3; n++) {
          const x = j + rand() * 0.45,
            H = 0.18 + rand() * 0.23;
          box(g, 0x308655, x, H / 2, z, 0.025, H, 0.025);
          chunk(g, c, x, H, z, 0.097, 0.08, 0.06);
          chunk(g, gold, x, H, z + 0.06, 0.038);
        }
      }
    }
  }
}
for (const [x, y, s, a] of [
  [-4.8, 0, 1.18, 1],
  [10.8, 1, 0.85, 0],
  [24, 0, 0.63, 1],
  [38, 2.6, 0.65, 0],
  [54, 2, 0.85, 1],
])
  tree(land, x, y, -1.13, s, a);
for (let x of [-3, -1.8, -0.6, 0.6])
  box(land, wood, x, 0.43, -1.4, 0.14, 0.86, 0.16);
box(land, 0xaf6944, -1.2, 0.56, -1.4, 4, 0.15, 0.12);
// Draw repeated pieces of scenery together to keep the game smooth.
function batchScenery(layers) {
  for (const layer of layers) {
    layer.updateMatrixWorld();
    const batches = new Map();
    layer.traverse((m) => {
      if (!m.isMesh || m.material.transparent || m.material.isMeshBasicMaterial)
        return;
      if (!batches.has(m.geometry)) batches.set(m.geometry, []);
      batches.get(m.geometry).push(m);
    });
    for (const [mesh, list] of batches) {
      const batch = new T.InstancedMesh(mesh, material(0xffffff), list.length);
      list.forEach((m, i) => {
        batch.setMatrixAt(i, m.matrixWorld);
        batch.setColorAt(i, m.material.color);
        m.removeFromParent();
      });
      layer.add(batch);
    }
  }
}
batchScenery([land, far, middle]);
const ringMesh = new T.TorusGeometry(0.31, 0.105, 10, 24);
const pickups = keySpots.map(([x, y], i) => {
  const g = group(garden, x, y, 0.32);
  ball(g, shade, 0, 0.053, 0, 0.48, 0.012, 0.23);
  const key = group(g, 0, 1.18, 0);
  key.rotation.z = -0.54;
  shape(key, ringMesh, gold, 0, 0.47, 0);
  tube(key, gold, 0, -0.31, 0, 0.097, 0.097, 0.95, 10);
  tube(key, cream, 0, 0.04, 0, 0.14, 0.14, 0.085, 10);
  box(key, gold, 0.145, -0.65, 0, 0.32, 0.15, 0.15);
  box(key, gold, 0.11, -0.42, 0, 0.25, 0.13, 0.15);
  shape(key, gem, glow, -0.33, 0.63, 0.1, 0.09, 0.18, 0.05);
  shape(key, gem, glow, 0.49, -0.35, 0, 0.065, 0.115, 0.04);
  return { x, y, g, key, i };
});
const chest = group(garden, 61.22, 2, -0.14);
const lid = group(chest, 0, 0.83, -0.55);
const treasure = group(chest, 0, 1.12, 0);
const oak = 0xa04327;
ball(chest, shade, 0, 0.04, 0, 1.21, 0.012, 0.75);
box(chest, oak, 0, 0.435, 0, 1.84, 0.79, 1.1);
for (const h of [0.12, 0.79]) box(chest, gold, 0, h, 0, 1.94, 0.11, 1.16);
box(chest, ink, 0, 0.85, 0, 1.7, 0.02, 0.94);
for (let i = 0; i < 28; i++)
  tube(
    chest,
    gold,
    rand() * 1.48 - 0.74,
    0.87 + rand() * 0.075,
    rand() * 0.72 - 0.36,
    0.098,
    0.098,
    0.037,
    12,
  );
function arch(x, length, r, c) {
  const mesh = new T.CylinderGeometry(r, r, length, 18, 1, false, 0, Math.PI);
  shape(lid, mesh, c, x, 0, 0.55).rotation.z = Math.PI / 2;
}
arch(0, 1.87, 0.55, oak);
for (const x of [-0.68, 0.68]) {
  arch(x, 0.17, 0.58, gold);
  box(chest, gold, x, 0.43, 0.55, 0.17, 0.76, 0.08);
  for (const h of [0.17, 0.69]) ball(chest, cream, x, h, 0.6, 0.044);
}
box(lid, gold, 0, -0.015, 1.145, 0.41, 0.42, 0.11);
ball(lid, ink, 0, 0.028, 1.209, 0.07, 0.07, 0.017);
box(lid, ink, 0, -0.055, 1.21, 0.058, 0.106, 0.02);
const locks = pickups.map((_, i) =>
  shape(chest, gem, ink, (i - 2) * 0.221, 0.344, 0.59, 0.084, 0.115, 0.046),
);
box(lid, wood, 0, 0, 0.55, 1.82, 0.04, 1.06);
tube(treasure, gold, 0, 0, 0, 0.52, 0.445, 0.34);
tube(treasure, cream, 0, -0.14, 0, 0.49, 0.49, 0.074);
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4,
    u = Math.sin(a),
    v = Math.cos(a);
  tube(treasure, gold, u * 0.43, 0.25, v * 0.43, 0.015, 0.2, 0.34, 5);
  ball(treasure, glow, u * 0.43, 0.425, v * 0.43, 0.058);
  shape(
    treasure,
    gem,
    i % 2 ? 0x00cafa : red,
    u * 0.49,
    0.03,
    v * 0.49,
    0.082,
    0.115,
    0.082,
  );
}
for (const sign of [-1, 1])
  shape(treasure, gem, glow, sign * 0.85, sign * 0.2, 0, 0.09, 0.22, 0.06);
let collected = 0;
const revealTime = 4.72;
const hero = group(scene),
  body = group(hero),
  steel = 0x94afd1,
  silver = 0xe0edff,
  blue = 0x35548c;
const feet = [-1, 1].map((side) => {
  const g = group(body, side * 0.18, 0.52, 0);
  tube(g, ink, 0, -0.2, 0, 0.12, 0.11, 0.4);
  box(g, blue, 0, -0.4, 0.05, 0.27, 0.21, 0.35);
  box(g, steel, 0, -0.38, 0.17, 0.28, 0.17, 0.16);
  return g;
});
tube(body, blue, 0, 0.67, 0, 0.31, 0.37, 0.49);
ball(body, steel, 0, 0.8, 0, 0.36, 0.29, 0.33);
tube(body, wood, 0, 0.56, 0, 0.35, 0.36, 0.11);
box(body, gold, 0, 0.56, 0.35, 0.16, 0.13, 0.04);
ball(body, red, 0, 1, 0, 0.46, 0.17, 0.42);
const scarf = group(hero, -0.18, 1, -0.2);
box(scarf, red, -0.48, 0, 0, 1, 0.21, 0.07);
box(scarf, gold, -0.85, 0, 0, 0.07, 0.215, 0.08);
ball(body, steel, 0, 1.47, 0, 0.54, 0.5, 0.52);
tube(body, steel, 0, 1.35, 0, 0.53, 0.49, 0.46);
ball(body, ink, 0, 1.42, 0.31, 0.437, 0.235, 0.25);
for (let s of [-1, 1]) {
  ball(body, glow, s * 0.144, 1.42, 0.546, 0.044, 0.098, 0.026);
  box(body, steel, s * 0.43, 1.28, 0.275, 0.14, 0.41, 0.26);
  ball(body, gold, s * 0.51, 1.48, 0.24, 0.085);
  ball(body, blue, s * 0.34, 0.81, 0, 0.16);
}
tube(body, silver, 0, 1.61, 0, 0.55, 0.57, 0.105);
shape(body, gem, gold, 0, 1.63, 0.55, 0.1, 0.14, 0.055);
ball(body, gold, 0, 1.96, 0, 0.13);
ball(body, red, 0, 2.1, -0.23, 0.146, 0.2, 0.37);
ball(body, red, 0, 2, -0.51, 0.12, 0.19, 0.19);
ball(body, ink, 0.38, 0.65, 0.07, 0.137);
body.rotation.y = 0.75;
const sword = group(hero, 0.04, 0.78, 0.45);
box(sword, blue, 0, 0.12, 0, 0.18, 0.3, 0.15);
tube(sword, wood, 0, 0.34, 0, 0.061, 0.061, 0.46);
ball(sword, gold, 0, 0.12, 0, 0.08);
ball(sword, steel, 0, 0.31, 0, 0.145);
box(sword, gold, 0, 0.55, 0, 0.58, 0.1, 0.11);
shape(sword, gem, 0x00bdef, 0, 0.56, 0.07, 0.095, 0.095, 0.035);
tube(sword, silver, 0, 1.06, 0, 0.14, 0.14, 0.94, 4).scale.z *= 0.4;
tube(sword, silver, 0, 1.65, 0, 0, 0.14, 0.26, 4).scale.z *= 0.4;
const trail = shape(
  sword,
  new T.RingGeometry(1.47, 1.76, 32, 1, Math.PI / 2, 1.35),
  new T.MeshBasicMaterial({
    color: 0xfff6aa,
    transparent: true,
    side: T.DoubleSide,
  }),
  0,
  0,
  -0.03,
);
const shadow = ball(scene, shade, 0, 0.04, 0, 0.65 * size, 0.012, 0.32 * size);
let sparks = [];
function burst(x, y, count, color) {
  for (let i = 0; i < count; i++) {
    const m = shape(scene, gem, color, x, y, 0.44, 0.075, 0.13, 0.07);
    sparks.push({ m, vx: rand() * 7 - 3.5, vy: rand() * 6, age: 0 });
  }
}
let soundOn = true,
  audio;
function unlock() {
  audio ??= new AudioContext();
  if (audio.state === "suspended") audio.resume();
}
addEventListener("pointerdown", unlock);
function note(freq, length = 0.23, end = freq, delay = 0) {
  if (!soundOn || !audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.105, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g);
  g.connect(audio.destination);
  o.start(t);
  o.stop(t + length);
}
const $ = (id) => document.getElementById(id);
$("sound").onclick = () => {
  soundOn = !soundOn;
  $("waves").setAttribute(
    "d",
    soundOn ? "M17 8q4 4 0 8m3-11q7 7 0 14" : "M17 9l5 6m0-6l-5 6",
  );
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.();
let padMode;
function hints(pad) {
  if (padMode === pad) return;
  padMode = pad;
  $("help").innerHTML = (
    pad ? ["Stick", "Bottom", "Left"] : ["←</kbd><kbd>→", "Space", "X"]
  )
    .map(
      (k, i) =>
        "<span><kbd>" +
        k +
        "</kbd> " +
        ["Walk", "Jump", "Sword"][i] +
        "</span>",
    )
    .join("");
}
hints(false);
const keys = new Set();
let jump = 0,
  attack = false;
function press(k) {
  keys.add(k);
  if (k === "KeyV") showSensors = !showSensors;
  if (["Space", "ArrowUp", "KeyW"].includes(k)) jump = 0.14;
  if (["KeyX", "KeyJ"].includes(k)) attack = true;
  if (k === "KeyR") reset(level);
  else if (!$("win").hidden && k === "Space") continueGame();
}
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  if (!e.repeat) {
    unlock();
    hints(false);
    press(e.code);
  }
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
  jump = 0;
  attack = false;
});
document.querySelectorAll("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    press(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
});
let prev = [];
function input() {
  let dir =
    Number(keys.has("ArrowRight") || keys.has("KeyD")) -
    Number(keys.has("ArrowLeft") || keys.has("KeyA"));
  let pad;
  try {
    pad = Array.from(navigator.getGamepads()).find(Boolean);
  } catch {}
  if (!pad) {
    prev = [];
    hints(false);
    return dir;
  }
  const down = pad.buttons.map((b) => b.pressed),
    tap = (i) => down[i] && !prev[i];
  const stick = down[14]
    ? -1
    : down[15]
      ? 1
      : Math.abs(pad.axes[0]) > 0.24
        ? pad.axes[0]
        : 0;
  if (stick || down.some(Boolean)) {
    hints(true);
    if (!audio) unlock();
  }
  if (tap(0)) jump = 0.14;
  if (tap(2) || tap(1)) attack = true;
  if (tap(9)) reset(level);
  else if (!$("win").hidden && tap(0)) continueGame();
  prev = down;
  return dir || stick;
}
let x, y, vx, vy, face, ground, grace, swing, step, camX, camY, checkpoint, won;
const tune = [392, 494, 587, 659, 784];
// The dragon and its fire face left in the model. Flip them to face right.
const jade = 0x11b89e,
  mint = 0x72ebbd;
const ember = new T.MeshBasicMaterial({ color: 0xff233c });
const orange = new T.MeshBasicMaterial({ color: 0xff7720 });
const dragonHealth = 2,
  patrolSpeed = 1.52,
  chaseSpeed = 2.6,
  lookAhead = 0.98;
let showSensors = false,
  started = false;
const safeLight = new T.MeshBasicMaterial({ color: 0x56fffd });
function babyDragon(x, y) {
  const g = group(garden, x, y, 0.08);
  ball(g, shade, 0, 0.045, 0, 0.8, 0.012, 0.41);
  ball(g, jade, 0.08, 0.47, 0, 0.48, 0.48, 0.38);
  ball(g, cream, -0.19, 0.45, 0.095, 0.29, 0.375, 0.32);
  for (let i = 0; i < 6; i++) {
    const yy = 0.24 + 0.023 * i * i;
    ball(g, jade, 0.4 + i * 0.118, yy, 0, 0.245 - i * 0.03);
    if (i % 2 === 1)
      shape(
        g,
        gem,
        gold,
        0.4 + i * 0.118,
        yy + 0.25 - i * 0.028,
        0,
        0.09,
        0.13,
        0.07,
      );
  }
  const head = group(g, -0.19, 0.95, 0.035);
  head.rotation.y = 0.49;
  ball(head, jade, 0, 0, 0, 0.49, 0.46, 0.49);
  ball(head, ink, -0.41, -0.21, 0, 0.31, 0.087, 0.33);
  ball(head, cream, -0.4, -0.27, 0, 0.31, 0.105, 0.31);
  ball(head, mint, -0.43, -0.097, 0, 0.356, 0.187, 0.368);
  const cheeks = [],
    paws = [];
  for (const s of [-1, 1]) {
    paws.push(ball(g, jade, 0.09, 0.156, s * 0.32, 0.234, 0.147, 0.149));
    ball(g, mint, -0.19, 0.46, s * 0.346, 0.14, 0.13, 0.107);
    tube(head, cream, 0.16, 0.454, s * 0.245, 0.023, 0.134, 0.4, 8).rotation.z =
      -0.42;
    ball(head, ink, -0.254, 0.062, s * 0.369, 0.139, 0.169, 0.091);
    ball(head, 0xffffff, -0.319, 0.124, s * 0.442, 0.043);
    ball(head, ink, -0.655, 0.019, s * 0.145, 0.038);
    tube(head, 0xfff3d1, -0.577, -0.227, s * 0.28, 0.041, 0.004, 0.09, 6);
    cheeks.push(
      ball(head, mint, -0.082, -0.123, s * 0.46, 0.112, 0.066, 0.037),
    );
  }
  for (let i = 0; i < 3; i++)
    shape(head, gem, gold, 0.42, 0.23 - i * 0.234, 0, 0.185, 0.117, 0.09);
  // Each ruby above the dragon stands for one hit.
  const rubies = [];
  for (let i = 0; i < dragonHealth; i++) {
    const offset = (i - (dragonHealth - 1) / 2) * 0.29;
    shape(g, gem, ink, offset, 2, 0.55, 0.14, 0.16, 0.07);
    rubies.push(shape(g, gem, red, offset, 2.014, 0.61, 0.102, 0.12, 0.07));
  }
  const sensor = group(g, -lookAhead, 0, 0.62);
  box(sensor, safeLight, 0, 0.355, 0, 0.041, 0.71, 0.04);
  tube(sensor, safeLight, 0, 0.08, 0, 0.108, 0.006, 0.16, 6);
  const island = islands.find(([l, r, h]) => x >= l && x <= r && y === h);
  return { g, head, cheeks, paws, rubies, sensor, x, y, home: x, island };
}
const dragons = [babyDragon(4.9, 0), babyDragon(28, 0), babyDragon(60, 2)];
let fires = [],
  hearts,
  shield;
function showHearts() {
  const row = $("hearts");
  row.setAttribute("aria-label", hearts + " of 5 hearts");
  row.innerHTML = Array.from(
    { length: 5 },
    (_, i) =>
      '<svg class="' +
      (hearts >= i + 1 ? "filled" : hearts > i ? "half" : "empty") +
      '" viewBox="0 0 32 30"><path d="M16 27C12 23 2 17 2 10C2 2 11 0 16 7C21 0 30 2 30 10C30 17 20 23 16 27Z"/><path class="shine" d="M7 10Q7 7 10 7"/></svg>',
  ).join("");
}
function breathe(d) {
  const g = group(garden, d.x + d.dir * 0.86, d.y + 0.77, 0.42);
  g.scale.x = -d.dir;
  chunk(g, ember, 0, 0, 0, 0.32, 0.255, 0.24);
  chunk(g, orange, -0.05, 0, 0.16, 0.215, 0.16, 0.12);
  chunk(g, glow, -0.095, 0.01, 0.25, 0.12, 0.095, 0.05);
  const trail = [];
  for (let i = 0; i < 16; i++)
    trail.push(chunk(g, i % 4 ? ember : orange, 0.2, 0, 0, 0.08));
  fires.push({ g, trail, age: 0, dir: d.dir });
  note(180, 0.25, 65);
}
function hurt(amount) {
  if (shield > 0 || hearts === 0) return;
  hearts = Math.max(0, hearts - amount);
  showHearts();
  shield = 1.35;
  burst(x, y + 0.85, 14, ember);
  note(330, 0.33, 115);
  if (!hearts) {
    $("win").hidden = false;
    $("result").textContent = "You died";
    $("message").textContent =
      amount === 0.5
        ? "Jump over dragons or strike from a step away."
        : "Jump over the fire or swipe it with your sword.";
    $("again").textContent = "Respawn";
  }
}
function bladeTouches(tx, ty, radius) {
  if (swing < 0.1 || swing > 0.27) return false;
  const a = -sword.rotation.z;
  for (let r = 0.45; r <= 1.81; r += 0.15) {
    if (
      Math.hypot(
        x + face * size * (0.04 + r * Math.sin(a)) - tx,
        y + size * (0.78 + r * Math.cos(a)) - ty,
      ) < radius
    )
      return true;
  }
  return false;
}
// Cast a short vertical ray against the same island tops the knight lands on.
function groundBelow(probeX, feetY) {
  return islands.some(
    ([left, right, top]) =>
      left <= probeX &&
      probeX <= right &&
      top <= feetY + 0.71 &&
      top >= feetY - 0.08,
  );
}
function onDragonIsland(d) {
  const [left, right, top] = d.island;
  // Jumping above this island still counts. Leaving it ends the chase.
  return started && x >= left && x <= right && y >= top;
}
function walkDragon(d, dt) {
  let distance = patrolSpeed * dt;
  if (onDragonIsland(d)) {
    const gap = x - d.x;
    if (Math.abs(gap) > 0.05) d.dir = Math.sign(gap);
    // Stop at bumping distance without walking through the knight.
    distance = Math.min(chaseSpeed * dt, Math.abs(gap) - 0.94);
    if (distance <= 0) return;
  } else {
    d.dir = d.walkDir;
  }
  const nextX = d.x + distance * d.dir;
  if (!groundBelow(nextX + d.dir * lookAhead, d.y)) {
    d.turn = 0.36;
    d.walkDir = -d.dir;
    return;
  }
  d.x = nextX;
  d.stride += distance * 8.55;
  d.walking = true;
}
function hitDragon(d) {
  d.hp--;
  d.stun = 0.32; // Longer than the active part of a swing. One swing can only hit once.
  d.timer = -0.82; // Interrupt a fire puff.
  d.turn = 0;
  burst(d.x, d.y + 0.82, d.hp ? 8 : 23, d.hp ? glow : mint);
  note(d.hp ? 470 : 630, 0.22, d.hp ? 260 : 960);
  if (!d.hp) burst(d.x, d.y + 0.95, 14, glow);
}
// Use a rounded hitbox for the knight. The sword and scarf can touch safely.
function touchesDragon(d) {
  const radius = 0.39 * size;
  function overlaps(px, py, r) {
    const nearestY = clamp(py, y + radius, y + 1.88 * size - radius);
    return Math.hypot(x - px, nearestY - py) < radius + r;
  }
  return (
    overlaps(d.x, d.y + 0.49, 0.44) ||
    overlaps(d.x + d.dir * 0.29, d.y + 0.94, 0.48) ||
    overlaps(d.x - d.dir * 0.67, d.y + 0.42, 0.23)
  );
}
function updateDragons(dt) {
  shield = Math.max(0, shield - dt);
  for (const d of dragons) {
    d.walking = false;
    d.stun = Math.max(0, d.stun - dt);
    if (d.hp === 0 || d.stun > 0) continue;
    if (
      bladeTouches(d.x, d.y + 0.52, 0.56) ||
      bladeTouches(d.x + d.dir * 0.29, d.y + 0.98, 0.57)
    ) {
      hitDragon(d);
      continue;
    }
    if (d.turn > 0) {
      d.turn = Math.max(0, d.turn - dt);
      continue;
    }
    // Stop and lock aim while puffing up so players have time to dodge.
    if (d.timer > 0) {
      d.timer -= dt;
      if (d.timer <= 0) {
        breathe(d);
        d.timer = -1.9;
      }
    } else if (
      started &&
      d.timer === 0 &&
      Math.abs(x - d.x) < (onDragonIsland(d) ? 4.6 : 5.55) &&
      Math.abs(y - d.y) < 3
    ) {
      d.dir = x < d.x ? -1 : 1;
      d.timer = 0.84;
    } else {
      d.timer = Math.min(0, d.timer + dt);
      walkDragon(d, dt);
    }
  }
  fires = fires.filter((f) => {
    f.age += dt;
    const p = f.g.position;
    p.x += f.dir * dt * 4.8;
    // One hitbox for the entire puff. The little sparks are just decoration.
    if (bladeTouches(p.x, p.y, 0.36)) {
      burst(p.x, p.y, 12, glow);
      note(660, 0.14, 930);
    } else if (
      Math.abs(x - p.x) < 0.41 * size + 0.22 &&
      p.y > y - 0.18 &&
      p.y < y + 1.88 * size + 0.18
    ) {
      hurt(1);
    } else if (f.age < 1.65) return true;
    f.g.removeFromParent();
    return false;
  });
  // Count the start of a bump once, even if the two keep touching.
  for (const d of dragons) {
    const touching = started && d.hp > 0 && touchesDragon(d);
    if (touching && !d.touching) hurt(0.5);
    d.touching = touching;
  }
}
function drawDragons(t) {
  for (const d of dragons) {
    const puff = d.timer > 0 ? 1 - d.timer / 0.84 : 0;
    d.g.visible = d.hp > 0 || d.stun > 0;
    if (!d.g.visible) continue;
    d.g.position.x = d.x;
    const scale = d.hp ? 1 : d.stun / 0.32;
    const squash = d.hp ? 0.19 * Math.sin((Math.PI * d.stun) / 0.32) : 0;
    d.g.scale.set(-d.dir * scale * (1 + squash), scale * (1 - squash), scale);
    d.rubies.forEach((ruby, i) => (ruby.visible = i < d.hp));
    d.sensor.visible = showSensors && (d.walking || d.turn > 0);
    for (const piece of d.sensor.children)
      piece.material = d.turn > 0 ? ember : safeLight;
    d.head.rotation.z = d.turn > 0 ? 0.29 : 0;
    d.paws.forEach((paw, i) => {
      const angle = d.stride + i * Math.PI;
      paw.position.x = 0.09 + (d.walking ? 0.14 * Math.sin(angle) : 0);
      paw.position.y =
        0.156 + (d.walking ? 0.082 * Math.max(0, Math.cos(angle)) : 0);
    });
    d.head.position.y = 0.95 + 0.028 * Math.sin(t * 4 + d.x);
    d.head.scale.setScalar(1 + puff * 0.17);
    for (const c of d.cheeks) {
      c.material = puff ? ember : material(mint);
      c.scale.set(0.112 + puff * 0.08, 0.066 + puff * 0.1, 0.037 + puff * 0.06);
    }
  }
  for (const f of fires) {
    f.trail.forEach((m, i) => {
      const u = (i / 16 + f.age * 3) % 1;
      m.position.set(
        0.12 + u * 0.94,
        Math.sin(i * 7 + u * 5) * 0.18 + u * 0.13,
        Math.sin(i) * 0.13,
      );
      m.scale.setScalar(0.146 * (1 - u) + 0.022);
    });
  }
}

// Level 2 has three crossings. Each ends on high ground above the lava.
const ledges = [
  [-7, 3, 1.6],
  [5, 9.7, 0],
  [12, 16, 1.6],
  [18, 22.3, 0],
  [24, 28, 0],
  [30, 34, 1.6],
  [36, 40.3, 0],
  [42, 45.7, 0.25],
  [47.5, 51.7, 0],
  [54, 63, 1.6],
];
const cave = group(scene),
  basalt = group(cave),
  wall = group(cave);
const bright = (color) => new T.MeshBasicMaterial({ color });
const cyan = bright(0x63fff2),
  violet = bright(0xce78ff),
  hot = bright(0xff8125);
const slate = [0x352443, 0x473351, 0x514265, 0x302641];
for (const [l, r, h] of ledges) {
  const safe = h > 1,
    w = r - l,
    rockery = group(basalt, (l + r) / 2, h, 0);
  box(rockery, 0x282039, 0, -2.82, 0, w - 0.06, 5.4, 2.58);
  box(rockery, safe ? 0x347993 : 0x876478, 0, -0.118, 0, w, 0.23, 2.86);
  box(rockery, safe ? cyan : 0xffb66a, 0, -0.186, 1.44, w, 0.047, 0.035);
  for (let i = 0; i < Math.ceil(w); i++) {
    const px = ((i + 0.5) * w) / Math.ceil(w) - w / 2;
    tube(rockery, pick(slate), px, -2.71, 1.09, 0.5, 0.59, 4.91, 6);
    box(
      rockery,
      safe ? pick([0x53a2b2, 0x518ea8]) : pick([0xb68576, 0x945d62]),
      px,
      0.002,
      0,
      w / Math.ceil(w) - 0.035,
      0.024,
      2.65,
    );
    if (i % 2 === 0)
      shape(
        rockery,
        gem,
        safe ? cyan : hot,
        px,
        -0.62,
        1.59,
        0.074,
        0.164,
        0.071,
      );
  }
  if (safe) {
    const lamp = group(rockery, -w / 2 + 0.72, 0, -0.92);
    tube(lamp, 0x292640, 0, 0.55, 0, 0.21, 0.34, 1.1, 6);
    tube(lamp, gold, 0, 1.1, 0, 0.29, 0.26, 0.083, 6);
    shape(lamp, gem, cyan, 0, 1.46, 0, 0.2, 0.41, 0.2);
    for (let i = -2; i <= 2; i++)
      shape(
        rockery,
        gem,
        i % 2 ? 0x7e44d5 : 0xbe6aff,
        w * 0.25 + i * 0.18,
        0.27,
        -1.03,
        0.15,
        0.68 - 0.12 * Math.abs(i),
        0.19,
      ).rotation.z = -i * 0.25;
  }
}
// Silhouettes, hanging chains and distant molten waterfalls.
const chainLink = new T.TorusGeometry(0.19, 0.048, 6, 10);
for (let i = -12; i < 32; i++) {
  const px = i * 2.55;
  const h = rand() * 9 + 6;
  tube(wall, pick(slate), px, -12 + h / 2, -23, 1.1, 2.9, h, 7);
  tube(wall, 0x221831, px, 6 + rand() * 3, -13, 2, 0.11, 7 + rand() * 4, 6);
  if (i % 5 === 0) {
    for (let j = 0; j < 7; j++)
      box(wall, j % 3 ? hot : ember, px + j * 0.14, -1, -19, 0.148, 21, 0.3);
    for (const s of [-1, 1])
      tube(wall, 0x31213c, px + 0.44 + 1.41 * s, -3, -20, 1, 1.76, 18, 7);
  }
  if (i % 5 === 2)
    for (let j = 0; j < 23; j++)
      shape(
        wall,
        chainLink,
        0x1c1731,
        px,
        8 - j * 0.49,
        -8,
        1,
        1.64,
        1,
      ).rotation.y = (j % 2) * 1.23;
  if (i % 3 === 1) {
    tube(wall, 0x372440, px, -4, -10, 1.26, 2.6, 7, 6);
    for (let k = -1; k <= 1; k++)
      shape(
        wall,
        gem,
        0x994eba,
        px + 0.45 * k,
        -0.2,
        -10,
        0.48,
        2.14 - 0.85 * Math.abs(k),
        0.48,
      ).rotation.z = -k * 0.34;
  }
}
batchScenery([basalt, wall]);
// Draw the hot cracks between drifting cells on the surface.
const magma = new T.ShaderMaterial({
  uniforms: { clock: { value: 0 } },
  vertexShader: `varying vec3 p;
 void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 p;uniform float clock;
 vec2 hash(vec2 n){return fract(sin(vec2(dot(n,vec2(13.4,72.1)),dot(n,vec2(15.7,58.3))))*1347.23);}
 void main(){
 vec2 u=vec2(p.x*.83,p.z*.92-p.y*1.15);
 u.x+=.19*sin(u.y*2.+clock)+clock*.24;
 u.y+=.13*sin(u.x*3.+clock*.83);
 float f=9.,s=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
 vec2 k=vec2(float(x),float(y))+floor(u);
 float d=length(k+.14+.72*hash(k)-u);
 s=min(s,max(d,f));f=min(f,d);
 }
 vec3 c=mix(vec3(.88,.09,.09),vec3(1.,.43,.04),smoothstep(.0,.55,f));
 c=mix(c,vec3(1.,.88,.27),1.-smoothstep(.01,.16,s-f));
 float depth=4.-p.y;
 c=mix(c,vec3(.55,.04,.14),smoothstep(.0,2.,depth)*.91);
 c=mix(c,vec3(1.,.96,.51),.91*(1.-smoothstep(.0,.09,depth+3.-p.z)));
 gl_FragColor=vec4(c,1.);
 }`,
});
const lava = shape(cave, new T.BoxGeometry(116, 8, 6), magma, 28, -6, 0);
const motes = Array.from({ length: 65 }, () =>
  shape(
    cave,
    gem,
    rand() < 0.5 ? hot : glow,
    rand() * 24,
    0,
    rand() * 4 - 3,
    0.021,
    0.052,
    0.022,
  ),
);
const portal = group(scene);
const halo = new T.TorusGeometry(1, 0.047, 8, 48);
ball(portal, bright(0x321162), 0, 0, 0, 1.05, 1.53, 0.13);
shape(portal, halo, violet, 0, 0, 0.09, 1.05, 1.53, 0.93);
shape(portal, halo, bright(0x9645fd), 0, 0, 0.16, 0.86, 1.26, 0.65);
const swirl = group(portal, 0, 0, 0.18);
for (let i = 0; i < 24; i++) {
  const a = i * 0.56,
    r = 0.07 + i * 0.027;
  chunk(
    swirl,
    i % 3 ? violet : glow,
    Math.cos(a) * r,
    Math.sin(a) * r,
    0,
    0.013 + r * 0.049,
  );
}
for (let i = 0; i < 12; i++) {
  const a = (i * Math.PI) / 6;
  shape(
    portal,
    gem,
    i % 3 ? violet : glow,
    1.21 * Math.sin(a),
    1.69 * Math.cos(a),
    0.06,
    0.08,
    0.16,
    0.07,
  ).rotation.z = -a;
}
const wizard = group(scene),
  cloak = 0x352052,
  trim = 0x843de0;
tube(wizard, cloak, 0, 0.58, 0, 0.32, 0.62, 1.17, 12);
tube(wizard, trim, 0, 0.13, 0, 0.587, 0.61, 0.12, 12);
tube(wizard, trim, 0, 1, 0, 0.34, 0.56, 0.31, 12);
ball(wizard, 0x140f2c, 0, 1.34, 0.07, 0.396, 0.39, 0.4);
for (const s of [-1, 1]) {
  ball(wizard, violet, s * 0.144 - 0.063, 1.33, 0.45, 0.049, 0.094, 0.035);
  ball(wizard, cloak, s * 0.47, 0.87, 0.1, 0.296, 0.197, 0.19);
  ball(wizard, 0x251938, s * 0.68, 0.96, 0.19, 0.14);
}
shape(wizard, gem, gold, 0, 0.98, 0.46, 0.11, 0.14, 0.06);
ball(wizard, cloak, 0, 1.61, 0, 0.85, 0.099, 0.72);
tube(wizard, cloak, 0.085, 2, 0, 0.18, 0.48, 0.78, 12).rotation.z = -0.21;
tube(wizard, cloak, 0.325, 2.46, 0, 0.01, 0.2, 0.45, 12).rotation.z = -1;
tube(wizard, trim, 0, 1.743, 0, 0.423, 0.47, 0.15, 12);
shape(wizard, gem, violet, -0.09, 1.78, 0.45, 0.13, 0.15, 0.08);
tube(wizard, wood, 0.72, 0.96, 0.22, 0.043, 0.05, 1.87, 9);
tube(wizard, gold, 0.72, 1.79, 0.22, 0.13, 0.06, 0.15);
shape(wizard, gem, violet, 0.72, 2.01, 0.22, 0.134, 0.234, 0.13);
let level = 1,
  tideTime = 0,
  lavaHeight = -2;
const tidePeriod = 8;
function smooth(u) {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
}
function tide(dt) {
  tideTime = (tideTime + dt) % tidePeriod;
  // Hold low for 3.6 seconds, then rise, pause, and fall.
  lavaHeight =
    -2 +
    2.91 * (smooth((tideTime - 3.6) / 1.6) - smooth((tideTime - 6.35) / 1.65));
  lava.position.y = lavaHeight - 4;
}
// The hub, three tunnels and the vault each have their own platforms.
const tunnels = group(scene);
const rooms = [
  { name: "Star Hall", tiles: [[-7, 16, 0]], color: 0x68e2d9, fog: 0x154558 },
  {
    name: "Sun Tunnel",
    object: "Sun",
    tiles: [
      [-7, 2, 0],
      [4, 8, 1.25],
      [10, 14, 2.6],
      [16.6, 22, 1.2],
    ],
    token: [20, 1.2],
    color: 0xffbd36,
    fog: 0x733750,
  },
  {
    name: "Moon Tunnel",
    object: "Moon",
    tiles: [
      [-7, 2, 0],
      [4, 8, -1.35],
      [10.4, 14, -2.35],
      [16.3, 22, -1.1],
    ],
    token: [20, -1.1],
    color: 0x61e3ff,
    fog: 0x1b466d,
  },
  {
    name: "Star Tunnel",
    object: "Star",
    tiles: [
      [-7, 2, 0],
      [4, 8, 0.6],
      [10, 14, 1.5],
      [16, 21, 3],
      [11, 14, 4.6],
      [5, 9, 5.65],
    ],
    token: [6.8, 5.65],
    color: 0xe795ff,
    fog: 0x47326e,
  },
  {
    name: "Wizard's Vault",
    tiles: [[-7, 12, 0]],
    color: 0xff708e,
    fog: 0x502150,
  },
];
const paths = rooms.slice(1, 4);
const brass = 0xbf813d,
  deep = 0x142645;
const circle = new T.TorusGeometry(1, 0.057, 8, 40);
function emblem(parent, room, x, y, z) {
  const p = group(parent, x, y, z),
    c = room.light;
  if (room.object === "Sun") {
    ball(p, c, 0, 0, 0, 0.27, 0.27, 0.13);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      shape(
        p,
        gem,
        c,
        0.404 * Math.sin(a),
        0.404 * Math.cos(a),
        0,
        0.071,
        0.118,
        0.061,
      ).rotation.z = -a;
    }
  } else {
    const outline = new T.Shape();
    if (room.object === "Star") {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 0.236 : 0.5;
        outline[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
      }
    } else {
      outline.moveTo(0.14, 0.421);
      outline.bezierCurveTo(-0.654, 0.535, -0.54, -0.734, 0.38, -0.261);
      outline.bezierCurveTo(-0.054, -0.216, -0.141, 0.21, 0.14, 0.421);
      shape(p, gem, glow, 0.23, 0.105, 0, 0.065, 0.14, 0.055);
    }
    outline.closePath();
    shape(
      p,
      new T.ExtrudeGeometry(outline, {
        depth: 0.08,
        bevelThickness: 0.024,
        bevelSize: 0.024,
        bevelSegments: 1,
      }),
      c,
      0,
      0,
      0,
    );
  }
  return p;
}
function archway(parent, px, c) {
  const door = group(parent, px, 0, -0.78);
  const night = bright(0x0c1233);
  box(door, night, 0, 0.84, 0, 2.29, 1.7, 0.21);
  ball(door, night, 0, 1.65, 0, 1.16, 1.16, 0.14);
  for (const s of [-1, 1]) {
    box(door, deep, s * 1.33, 0.84, 0.05, 0.44, 1.68, 0.56);
    box(door, c, s * 1.11, 0.84, 0.35, 0.058, 1.68, 0.045);
    for (const h of [0.14, 1.67])
      box(door, brass, s * 1.34, h, 0.06, 0.56, 0.14, 0.65);
  }
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) * Math.PI) / 13;
    box(
      door,
      i % 2 ? 0x38476a : deep,
      1.34 * Math.cos(a),
      1.67 + 1.34 * Math.sin(a),
      0.06,
      0.47,
      0.316,
      0.57,
    ).rotation.z = a;
  }
  shape(
    door,
    new T.TorusGeometry(1.11, 0.032, 6, 32, Math.PI),
    c,
    0,
    1.67,
    0.35,
  );
  ball(door, deep, 0, 2.88, 0.38, 0.684, 0.684, 0.1);
  shape(door, circle, gold, 0, 2.88, 0.46, 0.65);
  for (let i = 0; i < 18; i++)
    shape(
      door,
      gem,
      c,
      rand() * 1.8 - 0.9,
      rand() * 2.12,
      0.17,
      0.016,
      0.033,
      0.016,
    );
  return door;
}
for (const [i, r] of rooms.entries()) {
  r.root = group(tunnels);
  r.root.visible = false;
  r.bg = group(r.root);
  r.light = bright(r.color);
  const land = group(r.root);
  r.edge = Math.max(...r.tiles.map((t) => t[1]));
  // Top platforms first so a landing or shadow uses the nearest floor.
  r.tiles.sort((a, b) => b[2] - a[2]);
  for (const [l, h, y] of r.tiles) {
    const w = h - l,
      g = group(land, (h + l) / 2, y, 0),
      thick = i === 3 && y > 4 ? 0.48 : 3.8;
    box(g, deep, 0, -thick / 2, 0, w, thick, 2.66);
    box(g, brass, 0, -0.32, 1.36, w, 0.065, 0.075);
    for (let j = 0; j < Math.ceil(w); j++) {
      const dx = w / Math.ceil(w),
        px = -w / 2 + (j + 0.5) * dx;
      box(g, j % 2 ? 0x5e7284 : 0x718495, px, -0.11, 0, dx - 0.033, 0.24, 2.81);
      if (thick > 1) {
        chunk(
          g,
          pick([0x1b2846, 0x304561, 0x304a5e]),
          px,
          -2,
          1.17,
          0.64,
          1.55,
          0.49,
        );
        if (j % 3 === 1)
          shape(g, gem, r.light, px, -0.68, 1.65, 0.066, 0.269, 0.042);
      }
      if (i === 0 || i === 4 ? j % 5 === 1 : rand() < 0.52) {
        for (let k = -1; k <= 1; k++) {
          const b = px + k * 0.18,
            H = 0.24 + 0.38 * rand();
          if (i === 1) {
            tube(g, cream, b, H / 2, -1, 0.045, 0.06, H);
            ball(g, r.light, b, H, -1, 0.184, 0.106, 0.18);
          } else
            shape(
              g,
              gem,
              k === 0 ? r.light : r.color,
              b,
              0.22,
              -1,
              0.123,
              H,
              0.12,
            ).rotation.z = -k * 0.37;
        }
      }
    }
  }
  for (let j = -6; j <= 8; j++) {
    const px = j * 4.35;
    tube(r.bg, deep, px, -1, -11, 0.83, 1.11, 23, 8);
    for (let h of [-4, 1, 6])
      tube(r.bg, 0x425271, px, h, -11, 1.12, 1.13, 0.37, 8);
    chunk(r.bg, deep, px, 6, -8, 3.8, rand() * 2 + 1, 2.2);
    chunk(r.bg, deep, px, -7, -8, 3.7, 2.8, 2.3);
    if (j % 2 === 0) {
      const h = rand() * 2 + 0.94;
      box(r.bg, brass, px + 1.5, h + 2.5, -6, 0.033, 5, 0.04);
      shape(r.bg, gem, r.light, px + 1.5, h, -6, 0.17, 0.39, 0.17);
      shape(r.bg, circle, brass, px + 1.5, h, -6, 0.395, 0.54, 0.55);
    }
    for (let k = 0; k < 10; k++)
      shape(
        r.bg,
        gem,
        r.color,
        px + rand() * 4,
        -4 + rand() * 9,
        -9,
        0.025,
        0.052,
        0.03,
      );
  }
  batchScenery([land, r.bg]);
  if (r.token) {
    r.doorX = -3 + (i - 1) * 5;
    const gate = archway(rooms[0].root, r.doorX, r.light);
    emblem(gate, r, 0, 2.88, 0.53);
    r.tick = group(gate, 0, 1.37, 0.37);
    box(r.tick, cyan, -0.21, -0.095, 0, 0.13, 0.36, 0.09).rotation.z = 0.78;
    box(r.tick, cyan, 0.099, 0.015, 0, 0.13, 0.689, 0.09).rotation.z = -0.72;
    const back = archway(r.root, -3, r.light);
    emblem(back, r, 0, 2.88, 0.53);
    const [px, py] = r.token;
    tube(r.root, deep, px, py + 0.233, 0, 0.39, 0.47, 0.466, 8);
    tube(r.root, brass, px, py + 0.45, 0, 0.44, 0.43, 0.09, 8);
    r.pickup = group(r.root, px, py + 1.4, 0.2);
    emblem(r.pickup, r, 0, 0, 0.05);
    shape(r.pickup, circle, cream, 0, 0, 0, 0.7);
  }
}
const gate = archway(rooms[0].root, 12, gold);
const bars = group(gate);
for (let i = -2; i <= 2; i++)
  box(bars, brass, i * 0.38, 1.14, 0.28, 0.085, 2.28, 0.14);
shape(gate, gem, gold, 0, 2.88, 0.52, 0.37, 0.51, 0.09);
const seals = paths.map((r, i) =>
  shape(gate, gem, deep, (i - 1) * 0.47, 1.59, 0.45, 0.14, 0.21, 0.08),
);
const vault = rooms[4].root;
tube(vault, deep, 8, 0.47, 0, 0.55, 0.73, 0.94, 8);
tube(vault, gold, 8, 0.94, 0, 0.63, 0.57, 0.108, 8);
const compass = group(vault, 8, 1.86, 0.21);
ball(compass, deep, 0, 0, 0, 0.648, 0.648, 0.157);
shape(compass, circle, gold, 0, 0, 0.13, 0.66, 0.66, 1.64);
shape(compass, circle, gold, 0, 0.76, 0.05, 0.106, 0.128, 0.45);
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8;
  box(
    compass,
    i % 4 ? cream : cyan,
    0.556 * Math.sin(a),
    0.556 * Math.cos(a),
    0.165,
    0.03,
    i % 4 ? 0.047 : 0.13,
    0.031,
  ).rotation.z = -a;
}
const needle = group(compass, 0, 0, 0.21);
for (const s of [-1, 1])
  tube(
    needle,
    s > 0 ? ember : silver,
    0,
    s * 0.242,
    0,
    s > 0 ? 0.001 : 0.109,
    s > 0 ? 0.109 : 0.001,
    0.483,
    4,
  );
ball(needle, gold, 0, 0, 0.058, 0.087);
const ward = shape(
  vault,
  rock,
  new T.MeshBasicMaterial({
    color: 0xa336ff,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }),
  8,
  1.75,
  0,
  1.23,
  1.32,
  1.18,
);
const spell = group(vault);
chunk(spell, violet, 0, 0, 0, 0.271);
shape(spell, gem, glow, 0, 0, 0.248, 0.108, 0.164, 0.077);
shape(spell, circle, violet, 0, 0, 0, 0.359);
const wizardHP = group(vault);
for (let i = -1; i <= 1; i++)
  shape(wizardHP, gem, ember, i * 0.33, 0, 0, 0.136, 0.155, 0.072);
const charge = ball(vault, violet, 0, 0, 0, 0.1);
let room, returnDelay, life, cast, spellDir, escapeTimer;
function enterRoom(next, at = -3) {
  room = next;
  for (const r of rooms) r.root.visible = r === room;
  scene.fog = new T.Fog(room.fog, 25, 42);
  document.body.style.background =
    "linear-gradient(#121633,#" +
    room.fog.toString(16).padStart(6, "0") +
    " 58%,#101431)";
  $("room-name").textContent = room.name.toUpperCase();
  $("room-name").style.color = "#" + room.color.toString(16);
  checkpoint = [at, 0];
  spawn();
  shadow.position.set(x, 0.049, 0);
  for (const p of sparks) p.m.removeFromParent();
  sparks = [];
  returnDelay = 0;
  if (next === rooms[4]) {
    life = 3;
    cast = 1.62;
    escapeTimer = 0;
    shield = 0;
    wizard.scale.setScalar(1);
    wizard.position.set(3.6, 0.15, 0.17);
    wizard.visible = ward.visible = true;
    spell.visible = charge.visible = portal.visible = false;
    compass.scale.setScalar(1);
  }
}
function updateVault(dt) {
  shield = Math.max(0, shield - dt);
  const wx = wizard.position.x;
  if (life > 0) {
    if (bladeTouches(wx, 1, 0.62) || bladeTouches(wx, 1.65, 0.49)) {
      burst(wx, 1.2, 17, violet);
      note(615, 0.31, 260);
      life--;
      cast = 1.64;
      spell.visible = charge.visible = false;
      if (life) {
        wizard.position.x = wx > 0 ? -3.6 : 3.6;
        burst(wizard.position.x, 1.2, 14, violet);
      } else {
        ward.visible = false;
        escapeTimer = 1.4;
        portal.position.set(10.6, 2.15, -0.36);
        portal.visible = true;
        burst(8, 1.86, 25, glow);
      }
      return;
    }
    cast -= dt;
    charge.visible = cast < 0.8;
    // Lock direction during the warning to make spells dodgeable.
    if (!charge.visible) spellDir = x >= wx ? 1 : -1;
    charge.position.set(wx + spellDir * 0.68, 1.05, 0.42);
    charge.scale.setScalar(0.06 + 0.27 * smooth(1 - cast / 0.8));
    if (cast <= 0) {
      cast = 2.65;
      spell.position.copy(charge.position);
      spell.userData.dir = spellDir;
      spell.visible = true;
      note(410, 0.23, 190);
    }
    if (spell.visible) {
      const p = spell.position;
      p.x += spell.userData.dir * dt * 6.4;
      if (bladeTouches(p.x, p.y, 0.39)) {
        burst(p.x, p.y, 9, glow);
        spell.visible = false;
        note(660, 0.14, 930);
      } else if (
        Math.abs(x - p.x) < 0.56 &&
        y < p.y + 0.2 &&
        y + 1.59 > p.y - 0.2
      ) {
        hurt(1);
        spell.visible = false;
        if (!hearts)
          $("message").textContent =
            "Jump over purple spells or swipe them. Your three objects are safe.";
      } else if (p.x < -7 || p.x > 12) spell.visible = false;
    }
  } else if (escapeTimer > 0) {
    escapeTimer = Math.max(0, escapeTimer - dt);
    const u = smooth(1 - escapeTimer / 1.4);
    wizard.position.set(
      3.6 + 7 * u,
      0.15 + 1.95 * u + 2.27 * Math.sin(Math.PI * u),
      0.17,
    );
    wizard.scale.setScalar(1 - u * 0.92);
    wizard.visible = escapeTimer > 0;
  } else if (Math.abs(x - 8) < 1) {
    won = 2.18;
    shield = 0;
    burst(8, 1.8, 30, glow);
    tune.forEach((n, i) => note(n, 0.7, n, i * 0.11));
    $("result").textContent = "Magic compass!";
    $("message").textContent =
      "You won the duel and found the second treasure! The red needle points after the wizard and your stolen crown.";
    $("again").textContent = "Play from Level 1";
  }
}
function updateTunnels(dt, use) {
  if (room === rooms[4]) {
    updateVault(dt);
    return;
  }
  shield = Math.max(0, shield - dt);
  if (room === rooms[0]) {
    if (!use) return;
    const door = paths.find((r) => Math.abs(r.doorX - x) < 1.45);
    if (door && !door.found) enterRoom(door);
    else if (Math.abs(x - 12) < 1.45 && paths.every((r) => r.found))
      enterRoom(rooms[4], -4);
  } else if (returnDelay > 0) {
    returnDelay -= dt;
    if (returnDelay <= 0) enterRoom(rooms[0], room.doorX);
  } else if (use && Math.abs(x + 3) < 1.45) {
    enterRoom(rooms[0], room.doorX);
  } else {
    const [px, py] = room.token;
    if (Math.abs(x - px) < 0.82 && y > py - 0.82 && y < py + 2.03) {
      room.found = true;
      room.pickup.visible = false;
      room.tick.visible = true;
      seals[paths.indexOf(room)].material = room.light;
      bars.visible = !paths.every((r) => r.found);
      burst(px, py + 1.36, 28, room.light);
      note(524);
      note(784, 0.4, 784, 0.13);
      returnDelay = 0.92;
    }
  }
}
function drawTunnels(t) {
  room.bg.position.set(camX * 0.47, camY * 0.53, 0);
  const count = paths.filter((r) => r.found).length;
  const action = padMode
    ? "Left button"
    : matchMedia("(pointer:coarse)").matches
      ? "Sword"
      : "X";
  let tip,
    score = count + " / 3";
  if (room === rooms[0]) {
    tip =
      count === 3
        ? "Enter the gold vault on the right"
        : "Find the Sun, Moon and Star";
    const door = paths.find((r) => Math.abs(r.doorX - x) < 1.45);
    if (door && count < 3)
      tip = door.found
        ? door.object + " found! Try another door"
        : action + " · Enter " + door.name;
    if (Math.abs(x - 12) < 1.45)
      tip =
        count < 3
          ? "Vault locked · Find all 3 objects"
          : action + " · Enter the vault";
  } else if (room.token) {
    room.pickup.position.y = room.token[1] + 1.4 + Math.sin(t * 3) * 0.12;
    room.pickup.rotation.y = Math.sin(t * 2) * 0.36;
    tip = "Find the " + room.object + " on the right";
    if (room === rooms[3] && (x > 15 || y >= 4))
      tip = "Jump back left on the upper path";
    if (Math.abs(x + 3) < 1.45) tip = "Explore right · " + action + " to leave";
    if (room.found) tip = room.object + " found!";
  } else {
    tip = life ? "Strike the wizard · Dodge spells" : "Touch the magic compass";
    score = life ? life + " hits left" : "Unlocked";
    wizardHP.position.set(wizard.position.x, 3.24, 0.2);
    wizardHP.children.forEach((gem, i) => (gem.visible = i < life));
    if (life) wizard.position.y = 0.15 + 0.134 * Math.sin(t * 4);
    ward.rotation.y = t;
    const lift = won ? smooth((2.18 - won) * 1.6) : 0;
    compass.position.y = 1.86 + 0.065 * Math.sin(t * 3) + lift * 0.86;
    compass.scale.setScalar(1 + 0.34 * lift);
    const target = wizard.visible ? wizard.position : portal.position;
    needle.rotation.z = -Math.atan2(
      target.x - 8,
      target.y + (wizard.visible ? 1.3 : 0) - compass.position.y,
    );
    if (won) tip = "Second treasure found!";
  }
  if ($("score").textContent !== score) $("score").textContent = score;
  if ($("mission").textContent !== tip) $("mission").textContent = tip;
}

function setLevel(n) {
  tunnels.visible = n === 3;
  document.body.classList.toggle("tunnels", n === 3);
  document.body.style.background = "";

  level = n;
  const underground = n === 2;
  document.body.classList.toggle("underground", underground);
  scene.fog = underground
    ? new T.Fog(0x55224d, 26, 55)
    : new T.Fog(0xb7dff5, 26, 69);
  cave.visible = underground;
  garden.visible = n === 1;
  wizard.visible = false;
  portal.visible = underground;
  portal.position.set(60.45, 3.28, -0.62);
  portal.scale.setScalar(1);
  tideTime = 0;
  tide(0);
}
function missPlatform(tip) {
  // Each fall costs a heart, even during protection from enemy hits.
  shield = 0;
  hurt(1);
  if (hearts) spawn();
  else $("message").textContent = tip;
}
function updateCave(dt) {
  shield = Math.max(0, shield - dt);
  tide(dt);
  if (y <= lavaHeight) {
    // Only tall ledges are checkpoints, so you never respawn in lava.
    missPlatform("Wait on blue ledges. Cross when the lava drops.");
  } else if (Math.abs(x - portal.position.x) < 0.82 && y >= 1.6) {
    won = 1.06;
    burst(x, y + 1, 24, violet);
    tune.forEach((n, i) => note(n, 0.63, n, i * 0.12));
    $("result").textContent = "Level 2 clear!";
    $("message").textContent =
      "Beyond the portal, three tunnels hide the Sun, Moon and Star. Find them to unlock the wizard’s vault.";
    $("again").textContent = "Enter Level 3";
  }
}
function drawCave(t) {
  wall.position.x = camX * 0.51;
  magma.uniforms.clock.value = t;
  for (let i = 0; i < motes.length; i++) {
    const m = motes[i],
      u = (t * 0.25 + i * 0.416) % 1;
    m.position.x =
      camX - 12 + ((i * 7.37 - camX + 120) % 24) + 0.18 * Math.sin(i + t * 4);
    m.position.y = lavaHeight + u * 5;
    m.scale.y = 0.043 * Math.sin(u * Math.PI);
  }
  const status =
    tideTime < 3.6
      ? "Low · " + Math.ceil(3.6 - tideTime) + "s"
      : tideTime < 5.2
        ? "Rising!"
        : tideTime < 6.35
          ? "High"
          : "Falling";
  if ($("score").textContent !== status) $("score").textContent = status;
  const tip =
    x < 4 ? "Wait on blue. Jump when lava drops." : "Reach the purple portal";
  if ($("mission").textContent !== tip) $("mission").textContent = tip;
  $("score").style.color =
    tideTime >= 3.6 && tideTime < 6.35 ? "#ffad71" : "#72fff3";
  if (won || (!$("win").hidden && hearts > 0))
    hero.scale.multiplyScalar(smooth(won / 1.06));
}
function stealCrown(elapsed, t) {
  // The crown flies from the chest to the wizard's hand, then through the portal.
  const appear = smooth((elapsed - 1.2) / 0.58);
  const snatch = smooth((elapsed - 2.27) / 0.65);
  const escape = smooth((elapsed - 3.45) / 0.94);
  if (!wizard.visible && appear > 0) {
    note(180, 0.56, 520);
    burst(64.65, 4, 13, violet);
  }
  portal.visible = wizard.visible = appear > 0;
  portal.position.set(64.75, 4.21, -0.51);
  portal.scale.setScalar(appear);
  const scale = appear * (1 - escape);
  wizard.scale.setScalar(scale);
  wizard.position.set(
    64.75 - 1.31 * scale,
    4.21 - 1.21 * scale + 0.078 * Math.sin(t * 5),
    0.28,
  );
  if (snatch > 0) {
    if (treasure.position.x === 0) {
      note(700, 0.56, 145);
      burst(61.22, 4.74, 16, violet);
    }
    treasure.position.x =
      (wizard.position.x - 0.8 * scale - chest.position.x) * snatch;
    treasure.position.y =
      T.MathUtils.lerp(
        treasure.position.y,
        wizard.position.y + 1.42 * scale - chest.position.y,
        snatch,
      ) +
      0.56 * Math.sin(Math.PI * snatch);
    treasure.position.z = 0.8 * snatch;
    treasure.scale.multiplyScalar((1 - 0.29 * snatch) * (1 - escape));
    $("mission").textContent = "The wizard took the crown!";
  }
}
function continueGame() {
  if (!hearts && level === 3 && room === rooms[4]) {
    hearts = 5;
    showHearts();
    $("win").hidden = true;
    enterRoom(rooms[4], -4);
  } else if (!hearts) reset(level);
  else reset(level === 3 ? 1 : level + 1);
}

function spawn() {
  [x, y] = checkpoint;
  camX = x + 2;
  camY = y;
  vx = vy = step = jump = 0;
  attack = false;
  face = 1;
  ground = true;
  grace = 0.1;
  swing = 1;
}
function reset(n = 1) {
  setLevel(n);
  treasure.position.set(0, 1.12, 0);
  $("score").style.color = "";
  started = false;
  hearts = 5;
  shield = 0;
  showHearts();
  for (const f of fires) f.g.removeFromParent();
  fires = [];
  for (const p of sparks) p.m.removeFromParent();
  sparks = [];
  for (const d of dragons) {
    d.touching = false;
    d.x = d.home;
    d.hp = dragonHealth;
    d.timer = d.stun = d.turn = d.stride = 0;
    d.walking = false;
    d.dir = d.walkDir = -1;
  }
  $("result").textContent = "Crown stolen!";
  $("message").textContent =
    "Follow the dark wizard through the lava caves. Wait on blue ledges and jump when the lava drops.";
  $("again").textContent = "Enter Level 2";

  collected = 0;
  for (const k of pickups) {
    k.g.visible = true;
    locks[k.i].material = material(ink);
  }
  $("mission").textContent = "Collect keys to open the chest";
  treasure.visible = false;
  lid.rotation.x = 0;
  $("score").textContent = "0 / 5";
  $("win").hidden = true;
  checkpoint = [-1, level === 2 ? 1.6 : 0];
  won = 0;
  if (level === 3) {
    bars.visible = true;
    for (const r of paths) {
      r.found = r.tick.visible = false;
      r.pickup.visible = true;
    }
    seals.forEach((s) => (s.material = material(deep)));
    enterRoom(rooms[0], -3);
  } else spawn();
}
$("restart").onclick = () => reset(level);
$("again").onclick = continueGame;
reset(location.hash === "#tunnels" ? 3 : location.hash === "#lava" ? 2 : 1);
addEventListener("hashchange", () =>
  reset(location.hash === "#tunnels" ? 3 : location.hash === "#lava" ? 2 : 1),
);
function checkTreasure() {
  for (const k of pickups) {
    if (
      !k.g.visible ||
      Math.abs(x - k.x) > 0.78 ||
      y > k.y + 1.95 ||
      y + 1.88 * size < k.y + 0.48
    )
      continue;
    k.g.visible = false;
    locks[k.i].material = glow;
    burst(k.x, k.y + 1.18, 16, glow);
    note(tune[k.i], 0.18);
    note(tune[k.i] * 1.5, 0.38, tune[k.i] * 1.5, 0.09);
    collected++;
    $("score").textContent = collected + " / " + pickups.length;
  }
  const nearChest =
    Math.abs(x - chest.position.x) < 1.43 &&
    Math.abs(y - chest.position.y) < 1.32;
  const missing = pickups.length - collected;
  let goal = missing
    ? "Collect keys to open the chest"
    : "Find the chest on the last island";
  if (nearChest) {
    if (missing) {
      goal =
        "Locked! Find " + missing + " more " + (missing === 1 ? "key" : "keys");
    } else {
      goal = "Treasure unlocked!";
      won = revealTime;
      shield = 0;
      vx = 0;
      // Stage the theft with a clear view of the open chest.
      x = chest.position.x - 1.53;
      y = chest.position.y;
      face = 1;
      ground = true;
      shadow.position.set(x, y + 0.049, 0);
      for (const d of dragons) {
        if (d.hp && Math.abs(d.x - x) < 5) burst(d.x, d.y + 0.82, 12, mint);
        d.g.visible = false;
      }
      for (const f of fires) f.g.visible = false;
      sword.rotation.z = -0.92;
      trail.visible = false;
      treasure.visible = true;
      burst(chest.position.x, chest.position.y + 1.4, 34, glow);
      tune.forEach((n, i) => note(n, 0.8, n, 0.35 + i * 0.14));
    }
  }
  if ($("mission").textContent !== goal) $("mission").textContent = goal;
}
const clamp = T.MathUtils.clamp;
function move(dt, dir) {
  if (dir || jump > 0 || attack) started = true;
  vx += clamp(dir * speed - vx, -45 * dt, 45 * dt);
  if (dir && swing > 0.28) face = Math.sign(dir);
  if (jump > 0 && grace > 0) {
    vy = jumpSpeed;
    grace = jump = 0;
    note(240, 0.19, 590);
  }
  jump -= dt;
  const oldY = y,
    wasGround = ground;
  vy -= gravity * dt;
  y += vy * dt;
  x = clamp(x + vx * dt, -6.55, level === 3 ? room.edge - 0.44 : 62.55);
  ground = false;
  shadow.visible = false;
  for (const [l, r, h] of level === 3
    ? room.tiles
    : level === 2
      ? ledges
      : islands) {
    if (x < l - 0.14 || x > r + 0.14 || oldY < h - 0.001) continue;
    if (shadow.visible) break;
    shadow.visible = true;
    shadow.position.set(x, h + 0.049, 0);
    if (vy <= 0 && y <= h) {
      if (!wasGround) burst(x, h, 5, 0xffedbb);
      ground = true;
      y = h;
      vy = 0;
      if (level !== 2 || h > 1) checkpoint = [clamp(x, l + 0.7, r - 0.7), h];
    }
  }
  // Give players a tiny grace period if they jump just past an edge.
  grace = ground ? 0.1 : grace - dt;
  // In the lava caves, the lava surface handles falls too. Count them once.
  if (level !== 2 && y < -5) {
    missPlatform(
      "Try jumping near the edge and keep moving toward the next ledge.",
    );
    return;
  }
  step += vx * dt * 3.4;
  const use = attack;
  if (attack && swing > 0.37) {
    swing = 0;
    note(520, 0.16, 85);
  }
  attack = false;
  swing += dt;
  // Wind up, swipe forward, then lift the sword back up.
  const mix = T.MathUtils.lerp;
  let a =
    swing < 0.1
      ? mix(0.92, -0.24, swing / 0.1)
      : swing < 0.26
        ? mix(-0.24, 2.04, (swing - 0.1) / 0.16)
        : mix(2.04, 0.92, clamp((swing - 0.26) / 0.17, 0, 1));
  sword.rotation.z = -a;
  trail.visible = swing > 0.145 && swing < 0.31;
  trail.material.opacity = 0.84 * clamp((0.31 - swing) / 0.06, 0, 1);
  if (level === 3) updateTunnels(dt, use);
  else if (level === 2) updateCave(dt);
  else {
    checkTreasure();
    if (!won) updateDragons(dt);
  }
  camX += (x + 1.55 * face + vx * 0.06 - camX) * dt * 6;
  camY +=
    ((level === 3 ? Math.min(y, checkpoint[1]) : checkpoint[1]) +
      Math.max(0, y - checkpoint[1]) * 0.23 -
      camY) *
    dt *
    5;
}
function draw(t, dt) {
  const stride = (Math.sin(step) * Math.abs(vx)) / speed;
  hero.position.set(x, y + 0.06 * Math.abs(stride), 0.28);
  hero.scale.set(face * size, size, size);
  hero.visible = !shield || !hearts || Math.sin(shield * 23) > -0.65;
  swirl.rotation.z = t * 2.3;
  if (level === 3) drawTunnels(t);
  else if (level === 2) drawCave(t);
  else if (!treasure.visible) drawDragons(t);
  feet[0].rotation.x = ground ? stride * 0.85 : -0.76;
  feet[1].rotation.x = ground ? -stride * 0.85 : 0.62;
  scarf.rotation.z = 0.35 - Math.abs(vx) * 0.08 + 0.11 * Math.sin(t * 9);
  body.scale.y = 1 + 0.015 * Math.sin(t * 4);
  for (const k of pickups) {
    k.key.position.y = 1.18 + 0.1 * Math.sin(t * 3 + k.i);
    k.key.rotation.y = 0.54 * Math.sin(t * 2 + k.i);
  }
  if (treasure.visible) {
    const elapsed = revealTime - won;
    lid.rotation.x = -1.84 * clamp(elapsed * 2.6, 0, 1);
    const rise = clamp((elapsed - 0.25) * 1.8, 0, 1);
    treasure.scale.setScalar(rise);
    treasure.position.y = 1.08 + rise * 1.64 + 0.09 * Math.sin(t * 5);
    treasure.rotation.y = t * 1.5;
    stealCrown(elapsed, t);
    camX += (chest.position.x + 1.07 - camX) * dt * 4;
  }
  sparks = sparks.filter((p) => {
    p.age += dt;
    p.vy -= 13 * dt;
    p.m.position.x += p.vx * dt;
    p.m.position.y += p.vy * dt;
    p.m.rotation.z += dt * 4;
    p.m.scale.multiplyScalar(1 - dt * 2);
    if (p.age < 0.68) return true;
    p.m.removeFromParent();
    return false;
  });
  far.position.set(camX * 0.81, camY * 0.8, 0);
  middle.position.set(camX * 0.5, camY * 0.55, 0);
  const viewY = level === 2 ? camY - 1.06 : camY;
  camera.position.set(camX, viewY + 5.65, 24);
  camera.lookAt(camX, viewY + 1.35, 0);
  renderer.render(scene, camera);
}
let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = clamp((now - last) / 1000, 0, 0.045);
  last = now;
  const dir = input();
  if (won > 0 && (won -= dt) <= 0) $("win").hidden = false;
  if ($("win").hidden && dt > 0) {
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps && hearts > 0 && !won; i++) move(dt / steps, dir);
  }
  draw(now / 1000, dt);
});
