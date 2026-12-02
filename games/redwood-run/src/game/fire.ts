import * as THREE from "three";

const EMISSION_RATE = 100;
const MAX_PARTICLES = 128;
const flameCore = new THREE.Color("#fff0a1");
const flameMiddle = new THREE.Color("#ff932e");
const flameTip = new THREE.Color("#e63920");

type Spark = {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  size: number;
  lifetime: number;
  age: number;
};

export function makeFire(scene: THREE.Scene) {
  const geometry = new THREE.BoxGeometry();
  const material = new THREE.MeshBasicMaterial({ fog: false });
  const mesh = new THREE.InstancedMesh(geometry, material, MAX_PARTICLES);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);

  const sparks: Spark[] = [];
  const position = new THREE.Vector3();
  const facing = new THREE.Quaternion();
  const block = new THREE.Object3D();
  const color = new THREE.Color();
  let nextSpark = 0;

  return {
    burst(x: number, y: number, z: number, width: number) {
      for (let i = 0; i < 40 && sparks.length < MAX_PARTICLES; i++) {
        sparks.push({
          position: new THREE.Vector3(x + (Math.random() - 0.5) * width, y + Math.random() * 3.2, z + Math.random() * 1.2),
          velocity: new THREE.Vector3((Math.random() - 0.5) * 8, 1 + Math.random() * 7, 3 + Math.random() * 9),
          size: 0.33 + Math.random() * 0.56,
          lifetime: 0.24 + Math.random() * 0.44,
          age: 0,
        });
      }
    },
    update(mouth: THREE.Object3D, breathing: boolean, dt: number) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i];
        spark.age += dt;
        if (spark.age >= spark.lifetime) {
          sparks.splice(i, 1);
        } else {
          spark.velocity.y += 7.5 * dt;
          spark.position.addScaledVector(spark.velocity, dt);
        }
      }
      if (breathing) {
        mouth.getWorldPosition(position);
        mouth.getWorldQuaternion(facing);
        nextSpark -= dt;
        while (nextSpark <= 0 && sparks.length < MAX_PARTICLES) {
          sparks.push({
            position: position.clone(),
            velocity: new THREE.Vector3(
              (Math.random() - 0.5) * 6.4,
              Math.random() * 4.7,
              -11 - Math.random() * 10,
            ).applyQuaternion(facing),
            size: 0.24 + Math.random() * 0.38,
            lifetime: 0.3 + Math.random() * 0.36,
            age: 0,
          });
          nextSpark += 1 / EMISSION_RATE;
        }
      } else {
        nextSpark = 0;
      }

      for (let i = 0; i < sparks.length; i++) {
        const spark = sparks[i];
        const age = spark.age / spark.lifetime;
        block.position.copy(spark.position);
        block.scale.setScalar(spark.size * (1 + age * 2) * (1 - age));
        block.updateMatrix();
        if (age < 0.4) color.copy(flameCore).lerp(flameMiddle, age / 0.4);
        else color.copy(flameMiddle).lerp(flameTip, (age - 0.4) / 0.6);
        mesh.setMatrixAt(i, block.matrix);
        mesh.setColorAt(i, color);
      }
      mesh.count = sparks.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    reset() {
      sparks.length = 0;
      nextSpark = 0;
    },
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
