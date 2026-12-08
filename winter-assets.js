import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const modelUrl = (name) => import.meta.env.BASE_URL + "models/" + name + ".glb";
const easeOut = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

function fitModel(source, targetHeight, position, rotationY = 0) {
  const group = new THREE.Group();
  const model = source;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const scale = targetHeight / Math.max(size.y, 0.001);
  model.position.set(-center.x, -bounds.min.y, -center.z);
  group.add(model);
  group.scale.setScalar(scale);
  group.position.set(position[0], position[1], position[2]);
  group.rotation.y = rotationY;
  model.traverse((object) => {
    if (!object.isMesh) return;
    object.castShadow = true;
    object.receiveShadow = true;
    object.frustumCulled = false;
  });
  return { group, model, scale };
}

function playClip(gltf, model, name, mixers) {
  const clip = gltf.animations.find((item) => item.name.toLowerCase().includes(name.toLowerCase()));
  if (!clip) return;
  const mixer = new THREE.AnimationMixer(model);
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopRepeat, Infinity);
  action.play();
  mixers.push(mixer);
}

function makeIceCluster(parent, x, z, scale, material) {
  const cluster = new THREE.Group();
  cluster.position.set(x, 0, z);
  const shards = [
    [0, .37, 0, .12, .82, .12],
    [-.16, .25, .06, .085, .55, .085],
    [.14, .27, -.07, .09, .62, .09],
    [.04, .19, .16, .065, .42, .065],
    [-.08, .16, -.15, .052, .34, .052]
  ];
  for (const [px, py, pz, sx, sy, sz] of shards) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 7, 2), material);
    shard.position.set(px, py, pz);
    shard.scale.set(sx, sy, sz);
    shard.rotation.z = (Math.random() - .5) * .18;
    shard.rotation.x = (Math.random() - .5) * .16;
    shard.castShadow = true;
    cluster.add(shard);
  }
  const snowBase = new THREE.Mesh(
    new THREE.SphereGeometry(.36, 18, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6f1fb, roughness: .96 })
  );
  snowBase.position.y = .055;
  snowBase.scale.set(1.35, .2, .92);
  cluster.add(snowBase);
  cluster.scale.setScalar(scale);
  parent.add(cluster);
}

export async function loadWinterAssets(renderer) {
  let ktx2;
  try {
    // Tevy GLBs use both EXT_meshopt_compression and KHR_texture_basisu.
    // Meshopt alone is not enough: without KTX2Loader GLTFLoader rejects the model
    // and the previous all-or-nothing catch silently removed Santa, the sleigh and all deer.
    ktx2 = new KTX2Loader()
      .setTranscoderPath(import.meta.env.BASE_URL + "basis/")
      .detectSupport(renderer);
    const loader = new GLTFLoader()
      .setKTX2Loader(ktx2)
      .setMeshoptDecoder(MeshoptDecoder);

    const [santaGLTF, deerGLTF, sleighGLTF] = await Promise.all([
      loader.loadAsync(modelUrl("santa")),
      loader.loadAsync(modelUrl("reindeer")),
      loader.loadAsync(modelUrl("sleigh"))
    ]);

    // Tevy's source dimensions: Santa 1.80 m tall; reindeer 1.15 m at shoulder
    // (2.01 m including antlers); sleigh 4.32 m long. Preserve human-scale proportions.
    const santa = fitModel(santaGLTF.scene, 1.78, [3.28, 0, .05], -.24);
    const sleigh = fitModel(sleighGLTF.scene, 1.20, [4.72, 0, -1.45], 0);
    // One reindeer matches this sleigh's twin shafts; all three models use real-world dimensions.
    const reindeer = fitModel(deerGLTF.scene, 1.95, [4.72, 0, 2.02], 0);
    const stage = new THREE.Group();
    stage.name = "Grounded Santa, sleigh and reindeer";
    stage.add(santa.group, sleigh.group, reindeer.group);

    const leather = new THREE.MeshStandardMaterial({ color: 0x8e633d, roughness: .72 });
    const addRein = (points, radius = .014) => {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, radius, 6, false), leather);
      mesh.castShadow = true;
      stage.add(mesh);
    };
    // Twin reins follow the sleigh shafts to the reindeer's harness.
    addRein([[4.40, .34, .42], [4.43, .43, .88], [4.48, .52, 1.48]]);
    addRein([[5.04, .34, .42], [5.01, .43, .88], [4.96, .52, 1.48]]);

    // Ruby nose on the centre reindeer; low-intensity glow so it does not wash out the snow.
    const ruby = new THREE.Mesh(
      new THREE.SphereGeometry(.055, 16, 12),
      new THREE.MeshStandardMaterial({
        color: 0xff536d, emissive: 0xd51d43,
        emissiveIntensity: .72, roughness: .22
      })
    );
    ruby.position.set(0, 1.02, .62);
    deerModels[1].group.add(ruby);
    const rubyLight = new THREE.PointLight(0xff667c, .18, 1.3, 2);
    rubyLight.position.set(4.72, .9, 1.75);
    stage.add(rubyLight);

    const iceMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xb9e4fb, metalness: .12, roughness: .18,
      transparent: true, opacity: .76, clearcoat: .9,
      clearcoatRoughness: .1, emissive: 0x16466b, emissiveIntensity: .055
    });
    const frostStage = new THREE.Group();
    frostStage.name = "Subtle frozen crystal clusters";
    makeIceCluster(frostStage, -4.85, -.55, .82, iceMaterial);
    makeIceCluster(frostStage, 5.85, -1.25, .66, iceMaterial);
    makeIceCluster(frostStage, -4.75, -3.75, .64, iceMaterial);
    makeIceCluster(frostStage, 5.7, 3.75, .56, iceMaterial);

    const moonFill = new THREE.DirectionalLight(0xa9d5f5, .16);
    moonFill.position.set(-5, 8, 5);
    const iceRim = new THREE.PointLight(0x8acfff, .22, 8, 2);
    iceRim.position.set(4.9, 2.2, 1.1);
    const santaFill = new THREE.PointLight(0xffd4a2, .34, 4.2, 2);
    santaFill.position.set(3.35, 1.65, .35);

    const mixers = [];
    playClip(santaGLTF, santa.model, "wave", mixers);
    playClip(deerGLTF, reindeer.model, "idle", mixers);

    return {
      install(world) {
        // Keep the original nine-tier tree, bulbs, garlands, topper, gift targets and couple untouched.
        world.scene.add(stage, frostStage, moonFill, iceRim, santaFill);

        const originalCasters = world.level.casters;
        const modelGeometries = [];
        for (const root of [stage, frostStage]) {
          root.traverse((object) => {
            if (object.isMesh && object.geometry) modelGeometries.push(object.geometry);
          });
        }
        world.level.casters = () => [...originalCasters(), ...modelGeometries];

        world.introExtras ||= [];
        world.introExtras.push({
          t0: 7.15, dur: 1.1,
          show(u) { stage.scale.setScalar(.001 + .999 * easeOut(u)); }
        });
        world.introExtras.push({
          t0: 7.35, dur: .9,
          show(u) { frostStage.scale.setScalar(.001 + .999 * easeOut(u)); }
        });
      },
      update(dt) {
        for (const mixer of mixers) mixer.update(dt);
        rubyLight.intensity = .14 + .06 * Math.sin(performance.now() * .002);
      }
    };
  } catch (error) {
    console.error("Winter Wonderland Santa/reindeer GLB loading failed; original tree scene remains available.", error);
    return null;
  }
}
