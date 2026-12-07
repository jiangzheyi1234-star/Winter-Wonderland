import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const modelUrl = (name) => import.meta.env.BASE_URL + "models/" + name + ".glb";
const easeOut = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

function centeredModel(source, scale, position, rotationY = 0) {
  const group = new THREE.Group();
  const model = source;
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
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

function addTreeFrost(treeRoot) {
  const snowMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7ff, roughness: .92, metalness: .02,
    clearcoat: .18, clearcoatRoughness: .72
  });
  const snowGeometry = new THREE.IcosahedronGeometry(.018, 1);
  const snow = new THREE.InstancedMesh(snowGeometry, snowMaterial, 360);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 360; i++) {
    const y = .34 + Math.random() * 2.04;
    const radius = Math.max(.045, (.76 * (1 - y / 2.52)) * (.88 + Math.random() * .12));
    const angle = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.scale.setScalar(.42 + Math.random() * .92);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    dummy.updateMatrix();
    snow.setMatrixAt(i, dummy.matrix);
  }
  snow.instanceMatrix.needsUpdate = true;
  snow.castShadow = true;
  treeRoot.add(snow);

  // Icy-blue glass baubles and hanging icicles complement the model's original ornaments.
  const iceGlass = new THREE.MeshPhysicalMaterial({
    color: 0x9edfff, metalness: .28, roughness: .12,
    clearcoat: 1, clearcoatRoughness: .05,
    emissive: 0x164a78, emissiveIntensity: .12
  });
  const silver = new THREE.MeshPhysicalMaterial({
    color: 0xddeeff, metalness: .72, roughness: .18, clearcoat: 1
  });
  for (let i = 0; i < 22; i++) {
    const y = .52 + Math.random() * 1.55;
    const radius = Math.max(.08, .73 * (1 - y / 2.55));
    const a = i * 2.399963 + Math.random() * .16;
    const r = radius * (.94 + Math.random() * .06);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.034 + Math.random() * .014, 16, 12), i % 3 ? iceGlass : silver);
    ball.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    ball.castShadow = true;
    treeRoot.add(ball);
  }
  const icicleMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xc8eeff, metalness: .12, roughness: .1,
    transparent: true, opacity: .82, clearcoat: 1,
    emissive: 0x1c5b86, emissiveIntensity: .08
  });
  for (let i = 0; i < 18; i++) {
    const y = .58 + Math.random() * 1.35;
    const radius = Math.max(.09, .73 * (1 - y / 2.55));
    const a = i * 2.399963 + .5;
    const r = radius * 1.02;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(.018 + Math.random() * .009, .11 + Math.random() * .09, 6), icicleMaterial);
    spike.position.set(Math.cos(a) * r, y - .075, Math.sin(a) * r);
    spike.rotation.x = Math.PI;
    treeRoot.add(spike);
  }
}

function makeIceCluster(parent, x, z, scale, material) {
  const cluster = new THREE.Group();
  cluster.position.set(x, 0, z);
  const shapes = [
    [0, .34, 0, .12, .76, .12],
    [-.15, .22, .07, .085, .48, .085],
    [.14, .25, -.06, .095, .54, .095],
    [.04, .18, .16, .065, .36, .065]
  ];
  for (const [px, py, pz, sx, sy, sz] of shapes) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6, 2), material);
    shard.position.set(px, py, pz);
    shard.scale.set(sx, sy, sz);
    shard.rotation.z = (Math.random() - .5) * .22;
    shard.rotation.x = (Math.random() - .5) * .18;
    shard.castShadow = true;
    cluster.add(shard);
  }
  const snowBase = new THREE.Mesh(
    new THREE.SphereGeometry(.36, 18, 10),
    new THREE.MeshStandardMaterial({ color: 0xdcecff, roughness: .96 })
  );
  snowBase.position.y = .06;
  snowBase.scale.set(1.25, .22, .88);
  cluster.add(snowBase);
  cluster.scale.setScalar(scale);
  parent.add(cluster);
  return cluster;
}

export async function loadWinterAssets(renderer) {
  try {
    const ktx2 = new KTX2Loader()
      .setTranscoderPath(import.meta.env.BASE_URL + "basis/")
      .detectSupport(renderer);
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    const [treeGLTF, santaGLTF, deerGLTF, sleighGLTF] = await Promise.all([
      loader.loadAsync(modelUrl("christmas-tree")),
      loader.loadAsync(modelUrl("santa")),
      loader.loadAsync(modelUrl("reindeer")),
      loader.loadAsync(modelUrl("sleigh"))
    ]);

    const tree = centeredModel(treeGLTF.scene, 2.4, [0, .18, -.4]);
    addTreeFrost(tree.group);

    const santa = centeredModel(santaGLTF.scene, .78, [2.72, 0, .52], -.12);
    const sleigh = centeredModel(sleighGLTF.scene, .66, [4.22, 0, -.18], 0);
    const deerModels = [
      centeredModel(cloneSkinned(deerGLTF.scene), .66, [3.78, 0, 2.05], 0),
      centeredModel(cloneSkinned(deerGLTF.scene), .66, [4.65, 0, 2.05], 0),
      centeredModel(cloneSkinned(deerGLTF.scene), .66, [4.22, 0, 3.42], 0)
    ];

    const stage = new THREE.Group();
    stage.name = "Winter Wonderland ground Santa and reindeer";
    stage.add(santa.group, sleigh.group, ...deerModels.map((item) => item.group));

    const reinMaterial = new THREE.MeshStandardMaterial({
      color: 0xb38a52, metalness: .48, roughness: .34
    });
    const rein = (points, radius = .012) => {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, radius, 7, false), reinMaterial);
      mesh.castShadow = true;
      stage.add(mesh);
    };
    rein([[4.02, .36, 1.05], [3.95, .42, 1.42], [3.78, .50, 1.55]]);
    rein([[4.42, .36, 1.05], [4.50, .42, 1.42], [4.65, .50, 1.55]]);
    rein([[3.78, .50, 2.65], [3.95, .56, 2.94], [4.22, .58, 2.78]]);
    rein([[4.65, .50, 2.65], [4.48, .56, 2.94], [4.22, .58, 2.78]]);

    const ruby = new THREE.Mesh(
      new THREE.SphereGeometry(.052, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xff3d5b, emissive: 0xf00035,
        emissiveIntensity: 1.65, roughness: .18
      })
    );
    ruby.position.set(4.22, .86, 4.12);
    stage.add(ruby);
    const rubyLight = new THREE.PointLight(0xff526e, .48, 1.7, 2);
    rubyLight.position.copy(ruby.position);
    stage.add(rubyLight);

    const iceMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x9bdcff, metalness: .18, roughness: .13,
      transparent: true, opacity: .82, clearcoat: 1,
      emissive: 0x164a78, emissiveIntensity: .16
    });
    const frostStage = new THREE.Group();
    frostStage.name = "Frozen kingdom crystal formations";
    makeIceCluster(frostStage, -4.85, .9, .92, iceMaterial);
    makeIceCluster(frostStage, 5.05, -.9, .78, iceMaterial);
    makeIceCluster(frostStage, -4.65, -2.7, .72, iceMaterial);
    makeIceCluster(frostStage, 4.9, 4.1, .68, iceMaterial);

    const moonFill = new THREE.DirectionalLight(0x9acfff, .42);
    moonFill.position.set(-5, 8, 5);
    const iceRim = new THREE.PointLight(0x79caff, .62, 10, 2);
    iceRim.position.set(-3.4, 3.2, 2.8);
    const treeRim = new THREE.PointLight(0xb0e7ff, .38, 8, 2);
    treeRim.position.set(2.8, 3.4, -1.2);

    const mixers = [];
    playClip(santaGLTF, santa.model, "wave", mixers);
    for (const item of deerModels) playClip(deerGLTF, item.model, "idle", mixers);

    return {
      install(world) {
        // Replace only the old tree mesh and its procedural bulb overlays; keep the bed, gifts, sign and interaction targets.
        world.treeMesh.visible = false;
        if (world.bulbs?.mesh) world.bulbs.mesh.visible = false;
        if (world.fairy?.mesh) world.fairy.mesh.visible = false;
        if (world.wire) world.wire.visible = false;
        if (world.treeGlow) world.treeGlow.visible = false;
        if (world.star?.mesh) world.star.mesh.visible = false;

        world.scene.add(tree.group, stage, frostStage, moonFill, iceRim, treeRim);

        // Use the new detailed models in the baked shadow pass, not the hidden procedural tree.
        const originalCasters = world.level.casters;
        const modelGeometries = [];
        for (const root of [tree.group, stage, frostStage]) {
          root.traverse((object) => {
            if (object.isMesh && object.geometry) modelGeometries.push(object.geometry);
          });
        }
        world.level.casters = () => [
          ...originalCasters().filter((geometry) => geometry !== world.treeMesh.geometry),
          ...modelGeometries
        ];

        // Keep the original 13-second entrance choreography: tree first, then Santa's winter procession.
        world.introExtras ||= [];
        world.introExtras.push({
          t0: 2.4, dur: 3.25,
          show(u) {
            const k = .001 + .999 * easeOut(u);
            tree.group.scale.setScalar(2.4 * k);
            tree.group.position.y = .18 - .24 * (1 - k);
          }
        });
        world.introExtras.push({
          t0: 6.45, dur: 1.15,
          show(u) { stage.scale.setScalar(.001 + .999 * easeOut(u)); }
        });
        world.introExtras.push({
          t0: 6.45, dur: 1.0,
          show(u) { frostStage.scale.setScalar(.001 + .999 * easeOut(u)); }
        });
      },
      update(dt, time) {
        for (const mixer of mixers) mixer.update(dt);
        tree.group.rotation.z = Math.sin(time * .48) * .0025;
        tree.group.rotation.x = Math.cos(time * .37) * .0015;
        rubyLight.intensity = .38 + .12 * (0.5 + 0.5 * Math.sin(time * 2.1));
      }
    };
  } catch (error) {
    console.error("Winter Wonderland model assets failed to load; keeping the original scene.", error);
    return null;
  }
}
