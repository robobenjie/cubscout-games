import * as THREE from "three";
import { makeDragon } from "./dragon";
import { BURN_DURATION, FLIGHT_SPEED, MAX_ACTIVE_TREES, TREE_WIDTHS, newFlight, wingAngle } from "./flight";
import { makeFire } from "./fire";
import { FOREST_LENGTH, makeForest, makeObstacle } from "./forest";
import { DISMOUNT_TIME, DRAGON_REST, LANDING_TIME, type Village } from "./village";
import { makeVillageDisplay } from "./villageDisplay";

export function makeDisplay(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#9abda5", 0.019);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 170);
  scene.add(new THREE.HemisphereLight("#f8e2af", "#6a8d80", 2.05));
  const sun = new THREE.DirectionalLight("#ffe2ab", 2.2);
  sun.position.set(-9, 15, -12);
  scene.add(sun);
  const forest = makeForest();
  const { dragon, rider, wings, tail, scarf, jaw, mouth } = makeDragon();
  const villageDisplay = makeVillageDisplay();
  scene.add(...forest, dragon, villageDisplay.group);
  const fire = makeFire(scene);
  const obstacles = Array.from({ length: MAX_ACTIVE_TREES }, () => ({
    redwood: makeObstacle("redwood"),
    ponderosa: makeObstacle("ponderosa"),
    oak: makeObstacle("oak"),
  }));
  scene.add(...obstacles.flatMap(Object.values));

  let cameraX = 0;
  let bank = 0;
  let oldTime = 0;

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const width = Math.min(500, Math.round(bounds.width / 1.75));
    const height = Math.round(width * bounds.height / bounds.width);
    renderer.setSize(width, height, false);
    camera.aspect = bounds.width / bounds.height;
    camera.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  return {
    draw(flight: ReturnType<typeof newFlight>, ready: boolean, idleTime: number, steer: number, breathing: boolean, dt: number) {
      villageDisplay.group.visible = false;
      rider.visible = true;
      const time = ready ? idleTime : flight.time;
      if (flight.time < oldTime) {
        cameraX = 0;
        bank = 0;
        fire.reset();
      }
      const distance = (ready ? idleTime * 2.4 : time * FLIGHT_SPEED) + 21;
      forest.forEach((segment, index) => {
        segment.visible = true;
        const loop = FOREST_LENGTH * forest.length;
        segment.position.z = ((distance - index * FOREST_LENGTH) % loop + loop + FOREST_LENGTH - 18) % loop - FOREST_LENGTH + 18;
      });

      const targetX = ready ? 0 : flight.x * 0.85;
      cameraX = THREE.MathUtils.damp(cameraX, targetX, 5.3, dt);
      const portrait = camera.aspect < 1;
      camera.position.set(ready ? 3.4 : cameraX, ready ? 5.3 : 5.85, ready ? 7.7 : 8.6);
      camera.lookAt(ready ? (portrait ? 0.3 : -1.8) : cameraX, ready ? (portrait ? 1 : 2.45) : 3.55, ready ? -7 : -12);

      dragon.position.set(ready ? (portrait ? 1 : 2.7) : flight.x, 3.4 + Math.sin(time * 3) * 0.13, ready ? (portrait ? -2.5 : -0.6) : 0);
      bank = THREE.MathUtils.damp(bank, steer * -0.37, 8, dt);
      dragon.rotation.set(Math.sin(time * 3) * 0.034, ready ? 0.52 : -steer * 0.15, ready ? -0.1 : bank);
      for (const { wing, side } of wings) wing.rotation.z = side * wingAngle(time);
      tail.rotation.y = Math.sin(time * 4) * 0.12 - steer * 0.14;
      scarf.rotation.y = Math.sin(time * 11) * 0.28;
      scarf.rotation.x = Math.sin(time * 8) * 0.24;

      jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, breathing ? -0.51 : 0, 18, dt);
      obstacles.forEach((obstacle, index) => {
        obstacle.redwood.visible = false;
        obstacle.ponderosa.visible = false;
        obstacle.oak.visible = false;
        const tree = flight.trees[index];
        if (!tree) return;
        const burn = tree.burnedAt === null ? 0 : Math.min(1, (flight.time - tree.burnedAt) / BURN_DURATION);
        if (tree.burnedAt !== null && tree.burnedAt > oldTime) {
          fire.burst(tree.x, 2, tree.z, TREE_WIDTHS[tree.kind]);
        }
        const mesh = obstacle[tree.kind];
        mesh.visible = burn < 1;
        mesh.position.set(tree.x, -burn * 0.6, tree.z);
        mesh.scale.set(1 - burn * 0.5, 1 - burn, 1 - burn * 0.5);
      });
      oldTime = flight.time;
      fire.update(mouth, breathing, dt);
      renderer.render(scene, camera);
    },
    drawVillage(village: Village, arrivalX: number, arrivalTime: number) {
      if (!villageDisplay.group.visible) {
        fire.reset();
        fire.update(mouth, false, 0);
        for (const segment of forest) segment.visible = false;
        for (const pair of obstacles) {
          for (const tree of Object.values(pair)) tree.visible = false;
        }
      }
      villageDisplay.group.visible = true;
      const descent = Math.min(1, village.time / LANDING_TIME);
      const ease = 1 - (1 - descent) ** 2;
      dragon.position.set(
        THREE.MathUtils.lerp(arrivalX, DRAGON_REST.x, ease),
        THREE.MathUtils.lerp(3.4, DRAGON_REST.y, descent ** 1.3),
        THREE.MathUtils.lerp(18, DRAGON_REST.z, ease),
      );
      rider.visible = descent < 1;
      jaw.rotation.x = 0;
      dragon.rotation.set(-0.13 * Math.sin(Math.PI * descent), 0.12 * ease, 0);
      for (const { wing, side } of wings) {
        wing.rotation.z = side * THREE.MathUtils.lerp(wingAngle(arrivalTime + village.time), 0.87, descent ** 3);
      }
      tail.rotation.y = Math.sin(village.time * 2.5) * 0.09;
      villageDisplay.drawRider(village);

      const follow = THREE.MathUtils.smoothstep(village.time, LANDING_TIME, LANDING_TIME + DISMOUNT_TIME);
      camera.position.set(
        THREE.MathUtils.lerp(dragon.position.x * 0.56 + 3.2, village.x + 2.8, follow),
        THREE.MathUtils.lerp(8.4, 6.6, follow),
        THREE.MathUtils.lerp(dragon.position.z + 10, village.z + 8.6, follow),
      );
      camera.lookAt(
        THREE.MathUtils.lerp(dragon.position.x * 0.35, village.x, follow),
        THREE.MathUtils.lerp(2.1, 1, follow),
        THREE.MathUtils.lerp(dragon.position.z - 9.5, village.z - 2.4, follow),
      );
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      fire.dispose();
      villageDisplay.dispose();
      for (const mesh of [...forest, ...obstacles.flatMap(Object.values)]) mesh.dispose();
      renderer.dispose();
    },
  };
}
