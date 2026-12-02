import * as THREE from "./vendor/three.module.min.js";

export const boardRows = 20;
export const boardColumns = 3;
const tileStep = 2.45;
const tileWidth = 2.14;
const tileHeight = 0.32;
const tileY = 0.32;
const lime = 0xdbff65;
const pink = 0xff6cae;
const lavender = 0x9c7de3;
const tileX = (col) => (col - (boardColumns - 1) / 2) * tileStep;
const tileZ = (row) => (row - (boardRows - 1) / 2) * tileStep;
const cameraTarget = (row) => Math.max(tileZ(0), tileZ(row) - tileStep * 2.1);
const basic = (color, options = {}) => new THREE.MeshBasicMaterial({ color, ...options });
const matte = (color, options = {}) => new THREE.MeshLambertMaterial({ color, ...options });

function box(parent, material, width, height, depth, x, y, z) {
  const part = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function ring(parent, material, x = 0, y = 0, z = 0) {
  const shape = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 6, 48), material);
  shape.rotation.x = -Math.PI / 2;
  shape.position.set(x, y, z);
  parent.add(shape);
  return shape;
}

function buildKid(scene) {
  const kid = new THREE.Group();
  scene.add(kid);
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const skin = matte(0xb87450);
  const hair = matte(0x331e32);
  const hoodie = matte(0xbcdf51);
  const seams = matte(0x769e36);
  const shorts = matte(0x494076);
  const cream = matte(0xfff1ca);
  const eyes = basic(0x261b32);
  const shine = basic(0xfff3d6);
  const smile = matte(0x793c38);

  function ellipsoid(material, width, height, depth, x, y, z) {
    const part = new THREE.Mesh(sphere, material);
    part.scale.set(width, height, depth);
    part.position.set(x, y, z);
    kid.add(part);
    return part;
  }

  // Hoodie, pocket, and drawstrings.
  ellipsoid(hoodie, 0.31, 0.34, 0.218, 0, 0.61, 0);
  ellipsoid(seams, 0.255, 0.2, 0.22, 0, 0.81, -0.1);
  ellipsoid(seams, 0.145, 0.07, 0.025, 0, 0.49, 0.2);
  ellipsoid(skin, 0.12, 0.15, 0.108, 0, 0.91, 0.016);

  for (const side of [-1, 1]) {
    const shoulder = ellipsoid(hoodie, 0.114, 0.21, 0.093, side * 0.301, 0.62, 0.01);
    shoulder.rotation.z = side * 0.27;
    ellipsoid(seams, 0.084, 0.054, 0.078, side * 0.347, 0.461, 0.015);
    ellipsoid(skin, 0.076, 0.084, 0.075, side * 0.36, 0.412, 0.025);
    box(kid, cream, 0.019, 0.126, 0.016, side * 0.054, 0.765, 0.195).rotation.z = side * 0.13;

    ellipsoid(shorts, 0.113, 0.154, 0.136, side * 0.135, 0.302, 0);
    ellipsoid(skin, 0.085, 0.125, 0.089, side * 0.136, 0.188, 0.012);
    ellipsoid(cream, 0.106, 0.08, 0.157, side * 0.139, 0.076, 0.05);
    box(kid, seams, 0.204, 0.033, 0.269, side * 0.139, 0.032, 0.057);
  }

  // The hair cap sits on the head, with four curls along the front.
  ellipsoid(skin, 0.345, 0.325, 0.285, 0, 1.178, 0.028);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, 1.54), hair);
  cap.scale.set(0.36, 0.30, 0.30);
  cap.position.set(0, 1.282, 0.011);
  kid.add(cap);
  ellipsoid(hair, 0.17, 0.116, 0.13, -0.176, 1.401, 0.16);
  ellipsoid(hair, 0.161, 0.124, 0.14, -0.044, 1.454, 0.205);
  ellipsoid(hair, 0.142, 0.105, 0.13, 0.096, 1.436, 0.195);
  ellipsoid(hair, 0.106, 0.112, 0.104, 0.233, 1.374, 0.147);

  for (const side of [-1, 1]) {
    ellipsoid(skin, 0.063, 0.085, 0.068, side * 0.328, 1.144, 0.032);
    ellipsoid(eyes, 0.031, 0.043, 0.015, side * 0.111, 1.201, 0.295);
    ellipsoid(shine, 0.008, 0.009, 0.006, side * 0.111 - 0.008, 1.216, 0.309);
  }
  ellipsoid(skin, 0.049, 0.043, 0.045, 0, 1.146, 0.307);
  const grin = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.053, 1.092, 0.3),
    new THREE.Vector3(0, 1.053, 0.312),
    new THREE.Vector3(0.061, 1.098, 0.3)
  );
  kid.add(new THREE.Mesh(new THREE.TubeGeometry(grin, 8, 0.011, 5, false), smile));
  kid.rotation.y = 0.18;
  return kid;
}

function buildTile(scene, topMaterial, railMaterial, row, col) {
  const tile = new THREE.Group();
  tile.position.set(tileX(col), tileY, tileZ(row));
  scene.add(tile);
  box(tile, matte(0x332249), tileWidth, tileHeight, tileWidth, 0, -tileHeight / 2, 0);
  const top = box(tile, topMaterial, tileWidth - 0.1, 0.055, tileWidth - 0.1, 0, 0, 0);
  top.userData = { row, col };
  const rail = new THREE.Mesh(new THREE.RingGeometry(1.31, 1.414, 4), railMaterial);
  rail.rotation.set(-Math.PI / 2, 0, -Math.PI / 4);
  rail.position.y = 0.039;
  tile.add(rail);
  return { top, rail };
}

function buildStars(scene) {
  const positions = [];
  let seed = 413;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 340; i++) {
    positions.push((random() - 0.5) * 82, random() * 26, -11 - random() * 36);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xbdaeef, size: 0.14, transparent: true, opacity: 0.64, depthWrite: false
  }));
  scene.add(stars);
}

function makeParticles(scene) {
  const capacity = 100;
  const slots = Array.from({ length: capacity }, () => ({ life: 0 }));
  const coords = new Float32Array(capacity * 3);
  const colors = new Float32Array(capacity * 3);
  const alphas = new Float32Array(capacity);
  const radii = new Float32Array(capacity);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(coords, 3).setUsage(THREE.DynamicDrawUsage));
  geom.setAttribute("tint", new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
  geom.setAttribute("strength", new THREE.BufferAttribute(alphas, 1).setUsage(THREE.DynamicDrawUsage));
  geom.setAttribute("radius", new THREE.BufferAttribute(radii, 1).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { resolution: { value: 1 } },
    vertexShader: `
      attribute vec3 tint;
      attribute float strength;
      attribute float radius;
      uniform float resolution;
      varying vec3 vTint;
      varying float vStrength;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = radius * resolution * clamp(16.0 / -viewPosition.z, 0.45, 1.6);
        vTint = tint;
        vStrength = strength;
      }
    `,
    fragmentShader: `
      varying vec3 vTint;
      varying float vStrength;
      void main() {
        float distanceToCenter = length(gl_PointCoord - 0.5);
        float halo = 1.0 - smoothstep(0.05, 0.5, distanceToCenter);
        float core = 1.0 - smoothstep(0.0, 0.19, distanceToCenter);
        gl_FragColor = vec4(mix(vTint, vec3(1.0), core * 0.6), halo * vStrength);
      }
    `
  });
  const points = new THREE.Points(geom, material);
  points.frustumCulled = false;
  geom.setDrawRange(0, 0);
  scene.add(points);
  let next = 0;

  function burst(x, y, z, kind, count) {
    const size = { explosion: 14, laser: 11, arrows: 10, step: 8 }[kind];
    const color = {
      explosion: [1.0, 0.32, 0.06], laser: [1.0, 0.08, 0.48],
      arrows: [1.0, 0.7, 0.19], step: [0.64, 1.0, 0.21]
    }[kind];
    const power = kind === "explosion" ? 4.5 : kind === "step" ? 1.5 : 2.6;
    for (let i = 0; i < count; i++) {
      const p = slots[next];
      next = (next + 1) % capacity;
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.35 + Math.random() * 0.65) * power;
      p.x = x + (Math.random() - 0.5) * 0.46;
      p.y = y;
      p.z = z + (Math.random() - 0.5) * 0.46;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.random() * power * 0.8 + 1.1;
      p.vz = Math.sin(angle) * speed;
      p.life = p.fullLife = 0.34 + Math.random() * 0.51;
      p.size = (0.56 + Math.random() * 0.9) * size;
      p.color = color;
    }
  }

  function update(dt, pixelRatio) {
    let live = 0;
    for (const p of slots) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 6 * dt;
      if (p.life <= 0 || p.y < tileY) { p.life = 0; continue; }
      const offset = live * 3;
      const fade = p.life / p.fullLife;
      coords[offset] = p.x;
      coords[offset + 1] = p.y;
      coords[offset + 2] = p.z;
      colors.set(p.color, offset);
      alphas[live] = Math.min(1, fade * 1.65);
      radii[live] = p.size * (0.55 + fade * 0.45);
      live++;
    }
    geom.setDrawRange(0, live);
    if (live) {
      for (const attribute of Object.values(geom.attributes)) attribute.needsUpdate = true;
    }
    material.uniforms.resolution.value = pixelRatio;
  }

  function clear() {
    for (const p of slots) p.life = 0;
    geom.setDrawRange(0, 0);
  }

  return { burst, update, clear };
}

function buildFinishLine(scene) {
  const across = boardColumns * 6;
  const width = (boardColumns - 1) * tileStep + tileWidth;
  const checkWidth = width / across;
  const checkDepth = 0.28;
  box(scene, matte(0x4b3d63), width, 0.16, 1.28, 0, tileY - 0.08, tileZ(-1) - 0.14);
  const finish = new THREE.InstancedMesh(
    new THREE.BoxGeometry(checkWidth, 0.04, checkDepth),
    basic(0xffffff),
    across * 2
  );
  const transform = new THREE.Matrix4();
  const white = new THREE.Color(0xf2e9ff);
  const purple = new THREE.Color(0x301e46);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < across; col++) {
      const index = row * across + col;
      const x = (col + 0.5) * checkWidth - width / 2;
      const z = tileZ(0) - tileWidth / 2 - 0.28 - (row + 0.5) * checkDepth;
      finish.setMatrixAt(index, transform.makeTranslation(x, tileY, z));
      finish.setColorAt(index, (row + col) % 2 === 0 ? white : purple);
    }
  }
  scene.add(finish);
}

function buildStrike(scene) {
  const group = new THREE.Group();
  scene.add(group);
  group.visible = false;
  const shock = ring(group, basic(0xffffff, { transparent: true, depthWrite: false }), 0, 0.065, 0);
  const beamProps = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.19, 10, 14, 1, true), basic(0xff36a5, beamProps));
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 10, 8), basic(0xffc4ed, beamProps));
  beam.position.y = beamCore.position.y = 5;
  group.add(beam, beamCore);

  const gold = matte(0xffcb71);
  const plum = matte(0xc25d64);
  const arrows = [];
  for (let i = -1; i <= 1; i++) {
    const arrow = new THREE.Group();
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), gold);
    tip.rotation.z = Math.PI;
    tip.position.y = 0.12;
    arrow.add(tip);
    box(arrow, gold, 0.045, 0.51, 0.045, 0, 0.47, 0);
    box(arrow, plum, 0.15, 0.15, 0.05, 0, 0.73, 0);
    arrow.position.set(i * 0.51, 0, i * 0.26);
    group.add(arrow);
    arrows.push(arrow);
  }
  return { group, shock, beam, beamCore, arrows, impactEmitted: false };
}

export function createArena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x25143c, 0.025);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 110);
  camera.position.set(3.3, 11.7, 21.2);
  scene.add(new THREE.HemisphereLight(0xfbe4ff, 0x644988, 2.2));
  const keyLight = new THREE.DirectionalLight(0xffedc4, 2.5);
  keyLight.position.set(-4, 8, 5);
  scene.add(keyLight);

  const floor = new THREE.GridHelper(90, 46, 0x674485, 0x624480);
  floor.position.y = -0.38;
  floor.material.transparent = true;
  floor.material.opacity = 0.35;
  floor.material.depthWrite = false;
  scene.add(floor);
  buildStars(scene);

  const normal = matte(0x3a2b58);
  const danger = matte(0x9c215b, { emissive: 0x971345, emissiveIntensity: 0.45 });
  const current = matte(0x494767);
  const occupied = matte(0x485b37);
  const normalRail = basic(lavender);
  const dangerRail = basic(pink);
  const currentRail = basic(0xd7c6ff);
  const occupiedRail = basic(lime);
  const tiles = Array.from({ length: boardRows }, (_, row) =>
    Array.from({ length: boardColumns }, (_, col) => buildTile(scene, normal, normalRail, row, col)));
  const tileTops = tiles.flat().map((tile) => tile.top);
  buildFinishLine(scene);
  const kid = buildKid(scene);
  const shield = new THREE.Mesh(
    new THREE.SphereGeometry(0.86, 22, 14),
    basic(0x8adfff, { transparent: true, opacity: 0.16, depthWrite: false })
  );
  shield.position.y = 0.81;
  shield.scale.set(0.82, 1, 0.8);
  kid.add(shield);
  ring(shield, basic(0xb6f3ff, { transparent: true, opacity: 0.76, depthWrite: false })).scale.setScalar(0.85);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.51, 26),
    basic(0x140d1e, { transparent: true, opacity: 0.49, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const particles = makeParticles(scene);
  const strike = buildStrike(scene);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pixelRatio = 1;
  let moveAmount = 1;
  let cameraFocusZ = cameraTarget(boardRows - 1);
  let cameraAimY = 1.55;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_180_000 / (width * height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const wide = THREE.MathUtils.clamp((camera.aspect - 1.05) / 0.4, 0, 1);
    cameraAimY = 1.55 - 0.3 * wide;
    camera.zoom = Math.min(0.95, camera.aspect / 0.99);
    camera.updateProjectionMatrix();
  }

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (clientX - rect.left) / rect.width * 2 - 1,
      (rect.top - clientY) / rect.height * 2 + 1
    );
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(tileTops)[0]?.object.userData;
  }

  function reset(row, col) {
    kid.position.set(tileX(col), tileY, tileZ(row));
    cameraFocusZ = cameraTarget(row);
    moveAmount = 1;
    particles.clear();
  }

  function step(row, col) {
    particles.burst(tileX(col), tileY + 0.06, tileZ(row), "step", 8);
    moveAmount = 0;
  }

  function impact(row, col) {
    kid.position.set(tileX(col), tileY, tileZ(row));
    moveAmount = 1;
    strike.impactEmitted = false;
  }

  function drawStrike(strike, row, col, kind, progress) {
    const x = tileX(col);
    const z = tileZ(row);
    const isArrow = kind === "arrows";
    const isLaser = kind === "laser";
    strike.group.visible = true;
    strike.group.position.set(x, tileY, z);
    strike.beam.visible = strike.beamCore.visible = isLaser;
    const fade = Math.max(0, 1 - progress);
    if (isLaser) {
      strike.beam.material.opacity = fade * 0.74;
      strike.beamCore.material.opacity = fade;
      strike.beam.scale.set(0.6 + fade * 0.6, 1, 0.6 + fade * 0.6);
    }
    for (const [index, arrow] of strike.arrows.entries()) {
      arrow.rotation.z = (index - 1) * 0.12 + Math.sin(progress * 32) * fade * fade * 0.15;
      arrow.visible = isArrow;
    }

    strike.shock.scale.setScalar(0.24 + progress * 1.62);
    strike.shock.material.color.setHex(isArrow ? 0xffd887 : isLaser ? 0xff7ec5 : 0xffb874);
    strike.shock.material.opacity = fade * 0.95;

    if (!strike.impactEmitted) {
      particles.burst(x, tileY + 0.16, z, kind, kind === "explosion" ? 34 : 22);
      strike.impactEmitted = true;
    }
  }

  function draw(game, now, dt) {
    const showDanger = ["impact", "settling", "between", "lost"].includes(game.phase);
    const flash = 0.76 + Math.sin(now * 0.009) * 0.19;
    danger.emissiveIntensity = flash;

    for (let row = 0; row < boardRows; row++) {
      const currentRow = game.row === row;
      for (let col = 0; col < boardColumns; col++) {
        const tile = tiles[row][col];
        const trapped = currentRow && showDanger && game.dangerCol === col;
        const selected = currentRow && game.col === col;
        tile.top.material = trapped ? danger : selected ? occupied : currentRow ? current : normal;
        tile.rail.material = trapped ? dangerRail : selected ? occupiedRail : currentRow ? currentRail : normalRail;
      }
    }
    if (game.phase === "impact") drawStrike(strike, game.row, game.dangerCol, game.trap.kind, game.impactProgress);
    else strike.group.visible = false;

    const ease = 1 - Math.exp(-dt * 26);
    kid.position.x += (tileX(game.col) - kid.position.x) * ease;
    kid.position.z += (tileZ(game.row) - kid.position.z) * ease;
    moveAmount = Math.min(1, moveAmount + dt * 5.9);
    kid.position.y = tileY + 0.07 + Math.sin(moveAmount * Math.PI) * 0.37 + Math.sin(now * 0.006) * 0.025;
    kid.rotation.z = (tileX(game.col) - kid.position.x) * -0.075;
    kid.visible = !game.hit || game.phase !== "lost";
    shield.visible = game.shieldActive;
    shadow.position.set(kid.position.x, tileY + 0.034, kid.position.z);
    shadow.visible = kid.visible;
    particles.update(dt, pixelRatio);
    cameraFocusZ = THREE.MathUtils.damp(cameraFocusZ, cameraTarget(game.row), 8, dt);
    camera.position.z = cameraFocusZ + 21.2;
    camera.lookAt(0, cameraAimY, cameraFocusZ);
    renderer.render(scene, camera);
  }

  return { draw, impact, pick, resize, reset, step };
}
