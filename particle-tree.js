import * as THREE from "three";

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianRandom(random) {
  let spare = null;
  return () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    let u = 0, v = 0;
    while (u === 0) u = random();
    while (v === 0) v = random();
    const magnitude = Math.sqrt(-2 * Math.log(u));
    const angle = TAU * v;
    spare = magnitude * Math.sin(angle);
    return magnitude * Math.cos(angle);
  };
}

function makePointGeometry(record, attributes) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(record.position, 3));
  for (const [name, size] of attributes) {
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(record[name], size));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(.18, "rgba(255,255,255,.82)");
  gradient.addColorStop(.52, "rgba(255,255,255,.22)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const TREE_VERTEX = [
  "precision highp float;",
  "uniform float uTime;",
  "uniform float uPixelRatio;",
  "uniform float uPointScale;",
  "uniform float uBurst;",
  "uniform vec3 uLow;",
  "uniform vec3 uMid;",
  "uniform vec3 uHigh;",
  "uniform vec3 uAccent;",
  "attribute float aSize;",
  "attribute float aPhase;",
  "attribute float aMix;",
  "attribute float aAccent;",
  "attribute float aSpark;",
  "varying vec3 vColor;",
  "varying float vBright;",
  "varying float vFlare;",
  "void main() {",
  "  vec3 p = position;",
  "  float heightFactor = 0.35 + position.y * 0.065;",
  "  float phase = aPhase * 6.28318;",
  "  p.x += sin(uTime * 0.52 + phase + position.y * 0.42) * 0.020 * heightFactor;",
  "  p.z += cos(uTime * 0.44 + phase * 0.86 + position.y * 0.31) * 0.018 * heightFactor;",
  "  p.xz *= 1.0 + uBurst * 0.018;",
  "  p.y += uBurst * 0.025 * aSpark;",
  "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
  "  float twinkle = 0.72 + 0.28 * sin(uTime * 2.15 + phase * 2.0);",
  "  gl_PointSize = clamp(aSize * uPixelRatio * uPointScale * (0.82 + 0.36 * twinkle), 1.0, 9.0);",
  "  gl_Position = projectionMatrix * mv;",
  "  vec3 color = mix(uLow, uMid, smoothstep(0.0, 0.58, aMix));",
  "  color = mix(color, uHigh, smoothstep(0.42, 1.0, aMix));",
  "  color = mix(color, uAccent, aAccent);",
  "  color = mix(color, vec3(1.0, 0.985, 0.945), aSpark * 0.9);",
  "  vColor = color;",
  "  vBright = twinkle;",
  "  vFlare = aAccent * 0.85;",
  "}"
].join("\n");

const TREE_FRAGMENT = [
  "precision highp float;",
  "varying vec3 vColor;",
  "varying float vBright;",
  "varying float vFlare;",
  "void main() {",
  "  vec2 p = gl_PointCoord - 0.5;",
  "  float d = length(p) * 2.0;",
  "  if (d > 1.0) discard;",
  "  float core = pow(max(0.0, 1.0 - d), 2.7);",
  "  float halo = pow(max(0.0, 1.0 - d), 1.15) * 0.30;",
  "  float flare = 0.0;",
  "  if (vFlare > 0.01) {",
  "    float rx = (1.0 - smoothstep(0.0, 0.055, abs(p.x))) * (1.0 - smoothstep(0.0, 0.5, abs(p.y)));",
  "    float ry = (1.0 - smoothstep(0.0, 0.055, abs(p.y))) * (1.0 - smoothstep(0.0, 0.5, abs(p.x)));",
  "    flare = (rx + ry) * vFlare;",
  "  }",
  "  float alpha = (core + halo * 0.75 + flare * 0.72) * vBright;",
  "  vec3 color = vColor * (0.44 + 1.34 * core + 0.9 * flare);",
  "  gl_FragColor = vec4(color, alpha);",
  "}"
].join("\n");

const ORNAMENT_VERTEX = [
  "precision highp float;",
  "uniform float uTime;",
  "uniform float uPixelRatio;",
  "uniform float uPointScale;",
  "attribute vec3 aColor;",
  "attribute float aSize;",
  "attribute float aPhase;",
  "varying vec3 vColor;",
  "varying float vAlpha;",
  "void main() {",
  "  vec3 p = position;",
  "  float phase = aPhase * 6.28318;",
  "  p.x += sin(uTime * 0.52 + phase + position.y * 0.42) * 0.018;",
  "  p.z += cos(uTime * 0.44 + phase * 0.86) * 0.015;",
  "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
  "  float twinkle = 0.78 + 0.22 * sin(uTime * 1.8 + phase * 2.0);",
  "  gl_PointSize = clamp(aSize * uPixelRatio * uPointScale * (0.9 + 0.16 * twinkle), 3.0, 14.0);",
  "  gl_Position = projectionMatrix * mv;",
  "  vColor = aColor;",
  "  vAlpha = twinkle;",
  "}"
].join("\n");

const ORNAMENT_FRAGMENT = [
  "precision highp float;",
  "varying vec3 vColor;",
  "varying float vAlpha;",
  "void main() {",
  "  vec2 p = gl_PointCoord - 0.5;",
  "  float d = length(p) * 2.0;",
  "  if (d > 1.0) discard;",
  "  float core = pow(max(0.0, 1.0 - d), 3.6);",
  "  float halo = pow(max(0.0, 1.0 - d), 1.25) * 0.16;",
  "  float rx = (1.0 - smoothstep(0.0, 0.035, abs(p.x))) * (1.0 - smoothstep(0.0, 0.5, abs(p.y)));",
  "  float ry = (1.0 - smoothstep(0.0, 0.035, abs(p.y))) * (1.0 - smoothstep(0.0, 0.5, abs(p.x)));",
  "  float flare = (rx + ry) * 0.42;",
  "  float alpha = (core + halo + flare) * vAlpha;",
  "  vec3 color = vColor * (0.8 + 1.7 * core) + vec3(1.0, 0.96, 0.86) * flare * 0.8;",
  "  gl_FragColor = vec4(color, alpha);",
  "}"
].join("\n");

const GROUND_VERTEX = [
  "precision highp float;",
  "uniform float uTime;",
  "uniform float uPixelRatio;",
  "uniform float uPointScale;",
  "attribute vec3 aColor;",
  "attribute float aSize;",
  "attribute float aPhase;",
  "varying vec3 vColor;",
  "varying float vAlpha;",
  "void main() {",
  "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
  "  float pulse = 0.55 + 0.45 * sin(uTime * 1.35 + aPhase * 6.28318);",
  "  gl_PointSize = clamp(aSize * uPixelRatio * uPointScale * (0.75 + 0.3 * pulse), 1.0, 7.0);",
  "  gl_Position = projectionMatrix * mv;",
  "  vColor = aColor;",
  "  vAlpha = 0.38 + 0.62 * pulse;",
  "}"
].join("\n");

const GROUND_FRAGMENT = [
  "precision highp float;",
  "varying vec3 vColor;",
  "varying float vAlpha;",
  "void main() {",
  "  vec2 p = gl_PointCoord - 0.5;",
  "  float d = length(p) * 2.0;",
  "  if (d > 1.0) discard;",
  "  float core = pow(max(0.0, 1.0 - d), 2.4);",
  "  float halo = pow(max(0.0, 1.0 - d), 1.25) * 0.18;",
  "  gl_FragColor = vec4(vColor * (0.5 + 1.1 * core), (core + halo) * vAlpha * 0.72);",
  "}"
].join("\n");

function makeTreeMaterial(renderer) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(1.5, renderer.getPixelRatio()) },
      uPointScale: { value: 2.25 },
      uBurst: { value: 0 },
      uLow: { value: new THREE.Color(0x05261c) },
      uMid: { value: new THREE.Color(0x0b9f68) },
      uHigh: { value: new THREE.Color(0x6cf5bd) },
      uAccent: { value: new THREE.Color(0xffc35a) }
    },
    vertexShader: TREE_VERTEX,
    fragmentShader: TREE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
}

/**
 * Independent native-Three.js implementation of the reference particle-tree
 * composition. The solid host tree is hidden by the caller; this point cloud
 * becomes the visible canopy and uses the host scene's camera and renderer.
 */
export function makeReferenceParticleTree(renderer) {
  const mobile = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  const foliageTarget = mobile ? 12500 : 18000;
  const garlandCount = 1550;
  const ornamentCount = 148;
  const groundCount = mobile ? 900 : 1250;
  const fireflyCount = mobile ? 100 : 175;

  const BASE_Y = 0.32;
  const TREE_H = 9.66;
  const BASE_RADIUS = 4.0;
  const scale = 0.547;
  const group = new THREE.Group();
  group.name = "Reference-style photon Christmas tree";
  group.userData.action = "photonTree";
  group.scale.setScalar(scale);
  group.position.set(0, 0.62 - BASE_Y * scale, -0.4);

  const random = seededRandom(20261224);
  const gaussian = gaussianRandom(random);
  const glowTexture = makeGlowTexture();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const radiusAt = (u) => BASE_RADIUS * Math.pow(Math.max(0, 1 - u), 1.08) + 0.075;

  // Branch whorls + volumetric needle cloud. A cone-only scatter loses this shape.
  const foliage = { position: [], mix: [], accent: [], spark: [], size: [], phase: [] };
  const addFoliage = (x, y, z, mix, accent, spark, size, phase) => {
    foliage.position.push(x, y, z);
    foliage.mix.push(clamp01(mix));
    foliage.accent.push(accent ? 1 : 0);
    foliage.spark.push(spark ? 1 : 0);
    foliage.size.push(size);
    foliage.phase.push(phase);
  };

  for (let tier = 0; tier < 19; tier++) {
    const u = tier / 18;
    const y = BASE_Y + u * TREE_H;
    const tierRadius = radiusAt(u);
    const branchCount = Math.max(5, Math.round(15 - 7 * u));
    for (let branch = 0; branch < branchCount; branch++) {
      const baseAngle = tier * goldenAngle + branch * TAU / branchCount + random() * 0.34 - 0.17;
      const length = tierRadius * (0.68 + random() * 0.365) + 0.07;
      const droop = (0.10 + 0.42 * length / BASE_RADIUS) * (0.82 + random() * 0.36);
      const samples = Math.round(16 + 24 * (1 - u));
      for (let j = 0; j < samples; j++) {
        const s = (j + random()) / samples;
        const radius = 0.10 + s * length;
        const angle = baseAngle + Math.sin(s * 4.2 + branch) * 0.032 + gaussian() * 0.032;
        const x = Math.cos(angle) * radius + gaussian() * 0.045;
        const z = Math.sin(angle) * radius + gaussian() * 0.045;
        const yy = Math.max(0.06, y - droop * Math.pow(s, 1.7) + Math.sin(s * Math.PI) * 0.035 + gaussian() * 0.045);
        const mix = 0.05 + 0.70 * u + 0.30 * s + gaussian() * 0.065;
        const accent = random() < 0.0055;
        const spark = !accent && random() < 0.016;
        const size = (1.05 + random() * 1.2) * (1 + 0.20 * s) * (1 - 0.20 * u);
        addFoliage(x, yy, z, mix, accent, spark, size, random());
      }
    }
  }

  while (foliage.size.length < foliageTarget) {
    const u = Math.pow(random(), 0.74);
    const y = BASE_Y + u * TREE_H;
    const rim = radiusAt(u);
    const radial = rim * (0.20 + 0.83 * Math.sqrt(random()));
    const angle = random() * TAU;
    const x = Math.cos(angle) * radial + gaussian() * 0.035;
    const z = Math.sin(angle) * radial + gaussian() * 0.035;
    const yy = y + gaussian() * 0.075;
    const mix = 0.08 + 0.67 * u + 0.27 * random() + gaussian() * 0.045;
    const accent = random() < 0.0035;
    const spark = !accent && random() < 0.013;
    const size = (0.95 + random() * 1.05) * (1 - 0.18 * u);
    addFoliage(x, yy, z, mix, accent, spark, size, random());
  }

  for (let i = 0; i < 70; i++) {
    const angle = random() * TAU;
    const radius = random() * 0.16;
    addFoliage(
      Math.cos(angle) * radius,
      BASE_Y + TREE_H + random() * 0.26 - 0.04,
      Math.sin(angle) * radius,
      0.88 + random() * 0.12,
      false,
      true,
      1.5 + random() * 1.3,
      random()
    );
  }

  const treeMaterial = makeTreeMaterial(renderer);
  const foliagePoints = new THREE.Points(
    makePointGeometry(foliage, [["aMix", 1], ["aAccent", 1], ["aSpark", 1], ["aSize", 1], ["aPhase", 1]]),
    treeMaterial
  );
  foliagePoints.frustumCulled = false;
  foliagePoints.renderOrder = 4;
  group.add(foliagePoints);

  // Robust fallback layer: the same foliage positions are also rendered with
  // Three.js' built-in PointsMaterial. If a custom GLSL program fails on a
  // particular GPU/browser, the tree silhouette still remains visible.
  const foliageFallbackMaterial = new THREE.PointsMaterial({
    map: glowTexture,
    color: 0x36e6a0,
    size: mobile ? 2.1 : 2.8,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const foliageFallback = new THREE.Points(foliagePoints.geometry, foliageFallbackMaterial);
  foliageFallback.frustumCulled = false;
  foliageFallback.renderOrder = 3;
  group.add(foliageFallback);

  // The 6.25-turn garland is made of individual glowing points, not a solid tube.
  const garland = { position: [], mix: [], accent: [], spark: [], size: [], phase: [] };
  for (let i = 0; i < garlandCount; i++) {
    const u = i / (garlandCount - 1);
    const y = BASE_Y + 0.10 + u * (TREE_H - 0.24);
    const angle = u * TAU * 6.25 + 0.45;
    const radius = radiusAt(u) * 1.012 + 0.055 + Math.sin(u * Math.PI * 7) * 0.018;
    const x = Math.cos(angle) * radius + gaussian() * 0.022;
    const z = Math.sin(angle) * radius + gaussian() * 0.022;
    const yy = y + gaussian() * 0.022;
    const spark = random() < 0.24;
    const size = spark ? 2.2 + random() * 2.0 : 1.6 + random() * 1.7;
    garland.position.push(x, yy, z);
    garland.mix.push(0.82);
    garland.accent.push(1);
    garland.spark.push(spark ? 1 : 0);
    garland.size.push(size);
    garland.phase.push(random());
  }

  const garlandPoints = new THREE.Points(
    makePointGeometry(garland, [["aMix", 1], ["aAccent", 1], ["aSpark", 1], ["aSize", 1], ["aPhase", 1]]),
    treeMaterial
  );
  garlandPoints.frustumCulled = false;
  garlandPoints.renderOrder = 6;
  group.add(garlandPoints);

  const garlandFallbackMaterial = new THREE.PointsMaterial({
    map: glowTexture,
    color: 0xffd28b,
    size: mobile ? 2.3 : 3.0,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const garlandFallback = new THREE.Points(garlandPoints.geometry, garlandFallbackMaterial);
  garlandFallback.frustumCulled = false;
  garlandFallback.renderOrder = 5;
  group.add(garlandFallback);

  // Cranberry, amber, ivory and rose ornaments.
  const ornaments = { position: [], color: [], size: [], phase: [] };
  const ornamentPalette = [
    [1.00, 0.10, 0.08],
    [1.00, 0.54, 0.10],
    [1.00, 0.90, 0.68],
    [1.00, 0.18, 0.42]
  ];
  for (let i = 0; i < ornamentCount; i++) {
    const u = Math.pow(random(), 0.82) * 0.94 + 0.018;
    const y = BASE_Y + u * TREE_H + gaussian() * 0.05;
    const rim = radiusAt(u) * (0.95 + random() * 0.08);
    const angle = random() * TAU;
    const x = Math.cos(angle) * rim;
    const z = Math.sin(angle) * rim;
    const choice = random();
    const color = choice < 0.4 ? ornamentPalette[0] : choice < 0.7 ? ornamentPalette[1] : choice < 0.9 ? ornamentPalette[2] : ornamentPalette[3];
    const brightness = 0.82 + random() * 0.18;
    ornaments.position.push(x, y, z);
    ornaments.color.push(color[0] * brightness, color[1] * brightness, color[2] * brightness);
    ornaments.size.push(6.0 + random() * 5.5);
    ornaments.phase.push(random());
  }

  const ornamentMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(1.5, renderer.getPixelRatio()) },
      uPointScale: { value: 0.92 }
    },
    vertexShader: ORNAMENT_VERTEX,
    fragmentShader: ORNAMENT_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const ornamentPoints = new THREE.Points(
    makePointGeometry(ornaments, [["aColor", 3], ["aSize", 1], ["aPhase", 1]]),
    ornamentMaterial
  );
  ornamentPoints.frustumCulled = false;
  ornamentPoints.renderOrder = 6;
  group.add(ornamentPoints);

  // Ground sparks are positioned just above the host snow island.
  const ground = { position: [], color: [], size: [], phase: [] };
  const localGroundY = (0.16 - group.position.y) / scale;
  for (let i = 0; i < groundCount; i++) {
    const angle = random() * TAU;
    const radius = i % 3 === 0 ? 2.3 + random() * 2.4 : 2.2 + 5.4 * Math.sqrt(random());
    const x = Math.cos(angle) * radius + gaussian() * 0.10;
    const z = Math.sin(angle) * radius + gaussian() * 0.10;
    const y = localGroundY + random() * 0.10 + gaussian() * 0.015;
    const warmth = random();
    const color = warmth < 0.16 ? [1.0, 0.70, 0.34] : warmth < 0.55 ? [0.58, 0.84, 1.0] : [0.86, 0.94, 1.0];
    const fade = clamp01(1 - (radius - 2.2) / 6.2) * 0.75 + 0.25;
    ground.position.push(x, y, z);
    ground.color.push(color[0] * fade, color[1] * fade, color[2] * fade);
    ground.size.push(1.1 + random() * 2.0);
    ground.phase.push(random());
  }

  const groundMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(1.5, renderer.getPixelRatio()) },
      uPointScale: { value: 1.65 }
    },
    vertexShader: GROUND_VERTEX,
    fragmentShader: GROUND_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const groundPoints = new THREE.Points(
    makePointGeometry(ground, [["aColor", 3], ["aSize", 1], ["aPhase", 1]]),
    groundMaterial
  );
  groundPoints.frustumCulled = false;
  groundPoints.renderOrder = 2;
  group.add(groundPoints);

  // Fireflies add depth without duplicating the host snowfall.
  const motePositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    const angle = random() * TAU;
    const radius = 4.2 + random() * 2.0;
    motePositions[i * 3] = Math.cos(angle) * radius;
    motePositions[i * 3 + 1] = 0.5 + random() * 9.6;
    motePositions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteMaterial = new THREE.PointsMaterial({
    map: glowTexture,
    color: 0xffd995,
    size: 3.2,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const fireflies = new THREE.Points(moteGeometry, moteMaterial);
  fireflies.frustumCulled = false;
  fireflies.renderOrder = 7;
  group.add(fireflies);

  let burstPower = 0;
  const stats = {
    foliage: foliage.size.length,
    garland: garlandCount,
    ornaments: ornamentCount,
    ground: groundCount,
    fireflies: fireflyCount,
    total: foliage.size.length + garlandCount + ornamentCount + groundCount + fireflyCount
  };
  group.userData.particleStats = stats;

  return {
    group,
    stats,
    baseScale: scale,
    burst() { burstPower = 1; },
    update(time, delta = 1 / 60) {
      burstPower = Math.max(0, burstPower - delta * 1.1);
      const pixelRatio = Math.min(1.5, renderer.getPixelRatio());
      treeMaterial.uniforms.uTime.value = time;
      treeMaterial.uniforms.uBurst.value = burstPower;
      treeMaterial.uniforms.uPixelRatio.value = pixelRatio;
      ornamentMaterial.uniforms.uTime.value = time;
      ornamentMaterial.uniforms.uPixelRatio.value = pixelRatio;
      groundMaterial.uniforms.uTime.value = time;
      groundMaterial.uniforms.uPixelRatio.value = pixelRatio;
      fireflies.rotation.y = time * 0.025;
    },
    dispose() {
      for (const object of [foliagePoints, garlandPoints, ornamentPoints, groundPoints, fireflies]) {
        object.geometry?.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material?.dispose?.();
      }
      foliageFallbackMaterial.dispose();
      garlandFallbackMaterial.dispose();
      treeMaterial.dispose();
      ornamentMaterial.dispose();
      groundMaterial.dispose();
      moteMaterial.dispose();
      glowTexture.dispose();
    }
  };
}
