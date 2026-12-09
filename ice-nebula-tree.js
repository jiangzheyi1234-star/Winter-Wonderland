import * as THREE from "three";
import { ICE_NEBULA_CONFIG as C } from "./ice-nebula-config.js";

const TAU = Math.PI * 2;
const GOLDEN = 2.399963229728653;
const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let v = Math.imul(s ^ (s >>> 15), s | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  };
}
function gaussian(random) {
  let spare = null;
  return () => {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (!u) u = random();
    while (!v) v = random();
    const m = Math.sqrt(-2 * Math.log(u)), a = TAU * v;
    spare = m * Math.sin(a);
    return m * Math.cos(a);
  };
}
function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.82)");
  g.addColorStop(.08, "rgba(255,255,255,.58)");
  g.addColorStop(.22, "rgba(218,244,255,.24)");
  g.addColorStop(.52, "rgba(154,205,255,.055)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(canvas);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  return t;
}
function radiusAt(u) {
  const tierWave = 0.90 + 0.10 * Math.cos(u * TAU * 9.0);
  return C.radius * Math.pow(Math.max(0, 1 - u), 0.84) * tierWave;
}
function paletteColor(u, r) {
  const c = new THREE.Color(C.palette.deep)
    .lerp(new THREE.Color(C.palette.blue), clamp(u * 1.25))
    .lerp(new THREE.Color(C.palette.cyan), clamp((u - 0.18) * 0.92));
  if (r < 0.16) c.lerp(new THREE.Color(C.palette.violet), 0.52);
  if (r > 0.988) c.lerp(new THREE.Color(C.palette.white), 0.72);
  return c;
}
function makeBuffer() {
  return { p: [], c: [], size: [], phase: [], alpha: [], flare: [] };
}
function addPoint(b, x, y, z, color, size, alpha, flare, phase) {
  b.p.push(x, y, z);
  b.c.push(color.r, color.g, color.b);
  b.size.push(size);
  b.phase.push(phase);
  b.alpha.push(alpha);
  b.flare.push(flare);
}
function geometryFrom(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
  g.setAttribute("aColor", new THREE.Float32BufferAttribute(b.c, 3));
  g.setAttribute("aSize", new THREE.Float32BufferAttribute(b.size, 1));
  g.setAttribute("aPhase", new THREE.Float32BufferAttribute(b.phase, 1));
  g.setAttribute("aAlpha", new THREE.Float32BufferAttribute(b.alpha, 1));
  g.setAttribute("aFlare", new THREE.Float32BufferAttribute(b.flare, 1));
  g.computeBoundingSphere();
  return g;
}

// A soft Gaussian photon shader: the particle has no hard disc edge.
// A small hot core sits inside a broad, low-energy halo; only rare particles get diffraction rays.
const PHOTON_VERTEX = `
precision highp float;
uniform float uTime;
uniform float uPixelRatio;
uniform float uPointScale;
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
attribute float aAlpha;
attribute float aFlare;
varying vec3 vColor;
varying float vAlpha;
varying float vFlare;
void main() {
  vec3 p = position;
  float phase = aPhase * 6.2831853;
  float sway = sin(uTime * 0.24 + phase + p.y * 0.31);
  p.x += sway * 0.012 * (0.35 + p.y * 0.06);
  p.z += cos(uTime * 0.19 + phase * 1.13 + p.y * 0.23) * 0.010;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float pulse = 0.94 + 0.06 * sin(uTime * 0.72 + phase);
  float dist = max(1.0, -mv.z);
  gl_PointSize = clamp(aSize * uPointScale * uPixelRatio * (58.0 / dist) * pulse, 1.0, 16.0);
  gl_Position = projectionMatrix * mv;
  vColor = aColor;
  vAlpha = aAlpha * (0.96 + 0.04 * sin(uTime * 0.58 + phase));
  vFlare = aFlare;
}`;
const PHOTON_FRAGMENT = `
precision highp float;
varying vec3 vColor;
varying float vAlpha;
varying float vFlare;
void main() {
  vec2 p = gl_PointCoord - vec2(0.5);
  float d = length(p) * 2.0;
  float core = exp(-d * d * 11.0);
  float halo = exp(-d * d * 2.7);
  float haze = exp(-d * d * 1.05);
  float rayX = exp(-abs(p.x) * 42.0) * exp(-abs(p.y) * 5.5);
  float rayY = exp(-abs(p.y) * 42.0) * exp(-abs(p.x) * 5.5);
  float flare = (rayX + rayY) * vFlare;
  float alpha = (core * 0.62 + halo * 0.27 + haze * 0.045 + flare * 0.20) * vAlpha;
  vec3 color = vColor * (0.72 + core * 1.75 + flare * 0.85);
  gl_FragColor = vec4(color, alpha);
}`;
function makePhotonMaterial(renderer, pointScale = 2.4) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio ? renderer.getPixelRatio() : 1 },
      uPointScale: { value: pointScale }
    },
    vertexShader: PHOTON_VERTEX,
    fragmentShader: PHOTON_FRAGMENT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
}
function makePoints(data, material, order) {
  const points = new THREE.Points(geometryFrom(data), material);
  points.frustumCulled = false;
  points.renderOrder = order;
  return points;
}

// The canopy is built as a real volume: radial branch whorls first, then a fine
// shell-biased photon cloud to fill the spaces between boughs.
function buildFoliage(random, gauss, count) {
  const data = makeBuffer();
  const tiers = 19;
  const branchDensity = Math.min(1, count / 16500);
  for (let tier = 0; tier < tiers; tier++) {
    const u = tier / (tiers - 1);
    const y = C.baseY + u * C.height;
    const rTier = radiusAt(u);
    const branchCount = Math.max(6, Math.round(9 + (1 - u) * 6));
    for (let branch = 0; branch < branchCount; branch++) {
      const baseAngle = tier * GOLDEN + branch * TAU / branchCount + (random() - 0.5) * 0.18;
      const length = rTier * (0.68 + random() * 0.34);
      const droop = (0.10 + 0.30 * length / C.radius) * (0.82 + random() * 0.34);
      const samples = Math.max(6, Math.round((14 + 12 * (1 - u)) * branchDensity));
      for (let j = 0; j < samples; j++) {
        const s = (j + random() * 0.7) / samples;
        const rr = 0.09 + s * length;
        const angle = baseAngle + Math.sin(s * 4.6 + branch * 0.7) * 0.042 + gauss() * 0.025;
        const yy = y - droop * Math.pow(s, 1.58) + Math.sin(s * Math.PI) * 0.045 + gauss() * 0.045;
        const mix = clamp(u * 0.66 + s * 0.26 + random() * 0.08);
        for (let needle = 0; needle < 3; needle++) {
          const fan = needle - 1;
          const side = fan * (0.085 + 0.15 * s);
          const radialOffset = fan * 0.035;
          const x = Math.cos(angle) * (rr + radialOffset) - Math.sin(angle) * side + gauss() * 0.035;
          const z = Math.sin(angle) * (rr + radialOffset) + Math.cos(angle) * side + gauss() * 0.035;
          const c = paletteColor(mix + fan * 0.025, random());
          const tip = s > 0.76 && random() < 0.18;
          const flare = tip ? 0.28 + random() * 0.30 : (random() < 0.004 ? 0.38 : 0);
          addPoint(data, x, Math.max(C.baseY - 0.05, yy + fan * 0.025), z, c,
            0.92 + random() * 0.78, 0.40 + random() * 0.28, flare, random());
        }
      }
    }
  }
  let current = data.size.length;
  while (current < count) {
    const u = Math.pow(random(), 0.76);
    const y = C.baseY + u * C.height;
    const rim = radiusAt(u);
    const radial = rim * (0.48 + 0.52 * Math.sqrt(random()));
    const a = random() * TAU;
    const x = Math.cos(a) * radial + gauss() * 0.032;
    const z = Math.sin(a) * radial + gauss() * 0.032;
    const yy = y + gauss() * 0.065;
    const c = paletteColor(u * 0.88 + random() * 0.12, random());
    const flare = random() < 0.004 ? 0.55 + random() * 0.45 : 0;
    addPoint(data, x, yy, z, c,
      0.82 + random() * 0.90, 0.30 + random() * 0.30, flare, random());
    current++;
  }
  return data;
}
function buildHeroLights(random, gauss, count) {
  const data = makeBuffer();
  for (let i = 0; i < count; i++) {
    const u = 0.07 + Math.pow(random(), 0.88) * 0.88;
    const tier = Math.round(u * 18), tierU = tier / 18;
    const branchCount = Math.max(6, Math.round(9 + (1 - tierU) * 6));
    const branch = Math.floor(random() * branchCount);
    const a = tier * GOLDEN + branch * TAU / branchCount + (random() - 0.5) * 0.20;
    const s = 0.58 + random() * 0.40, rr = radiusAt(u) * s;
    const x = Math.cos(a) * rr + gauss() * 0.055;
    const z = Math.sin(a) * rr + gauss() * 0.055;
    const y = C.baseY + u * C.height - 0.16 * Math.pow(s, 1.6) + gauss() * 0.055;
    const c = paletteColor(u, random()).lerp(new THREE.Color(C.palette.white), 0.24 + random() * 0.32);
    const star = random() < 0.12;
    addPoint(data, x, y, z, c, star ? 2.8 + random() * 1.5 : 2.0 + random() * 1.35,
      star ? 0.56 + random() * 0.20 : 0.42 + random() * 0.22,
      star ? 0.55 + random() * 0.30 : 0.06, random());
  }
  return data;
}
function buildMist(random, gauss, count) {
  const data = makeBuffer();
  for (let i = 0; i < count; i++) {
    const u = Math.pow(random(), 0.82);
    const rim = radiusAt(u);
    const a = random() * TAU;
    const radial = rim * (0.10 + 0.88 * Math.sqrt(random()));
    const shell = 0.86 + random() * 0.22;
    const x = Math.cos(a) * radial * shell + gauss() * 0.075;
    const z = Math.sin(a) * radial * shell + gauss() * 0.075;
    const y = C.baseY + u * C.height + gauss() * 0.10;
    const c = paletteColor(u * 0.9 + random() * 0.1, random()).lerp(new THREE.Color(C.palette.white), 0.12);
    addPoint(data, x, y, z, c, 0.42 + random() * 0.60, 0.10 + random() * 0.18, 0, random());
  }
  return data;
}
function buildLightStrands(random, count) {
  const data = makeBuffer();
  const strands = 3;
  const each = Math.floor(count / strands);
  for (let strand = 0; strand < strands; strand++) {
    const phase = strand * TAU / strands + 0.25;
    const turns = [4.65, 5.25, 3.75][strand];
    const strandCount = each + (strand < count % strands ? 1 : 0);
    for (let i = 0; i < strandCount; i++) {
      const u = i / Math.max(1, each - 1);
      const angle = u * TAU * turns + phase + Math.sin(u * TAU * 3.0 + strand) * 0.08;
      const rr = radiusAt(u) * (1.015 + 0.018 * Math.sin(u * TAU * 8 + strand));
      const y = C.baseY + u * C.height + Math.sin(u * TAU * 2.0 + strand) * 0.035;
      const c = new THREE.Color(strand === 0 ? C.palette.cyan : C.palette.violet)
        .lerp(new THREE.Color(C.palette.white), 0.22 + random() * 0.28);
      addPoint(data, Math.cos(angle) * rr, y, Math.sin(angle) * rr,
        c, 1.12 + random() * 0.82, 0.36 + random() * 0.26,
        random() < 0.018 ? 0.55 : 0, random());
    }
  }
  return data;
}
function buildGround(random, count) {
  const data = makeBuffer();
  const gy = (0.23 - (0.62 - C.baseY * C.scale)) / C.scale;
  for (let i = 0; i < count; i++) {
    const a = random() * TAU, r = 1.0 + Math.sqrt(random()) * 2.85;
    const c = new THREE.Color(random() < 0.18 ? C.palette.violet : C.palette.blue)
      .lerp(new THREE.Color(C.palette.white), random() * 0.42);
    addPoint(data, Math.cos(a) * r, gy + random() * 0.06, Math.sin(a) * r,
      c, 0.55 + random() * 0.58, 0.14 + random() * 0.20, 0, random());
  }
  return data;
}
function makeCrystal(random) {
  const group = new THREE.Group();
  const size = 0.045 + random() * 0.07;
  const material = new THREE.MeshBasicMaterial({
    color: random() < 0.25 ? C.palette.violet : C.palette.cyan,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
    toneMapped: false
  });
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), material);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(size * 0.30, 0),
    new THREE.MeshBasicMaterial({ color: C.palette.white, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false }));
  group.add(mesh, core);
  return group;
}
function makeSnowflakeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.translate(128, 128);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.shadowColor = "#8cefff"; ctx.shadowBlur = 16;
  ctx.strokeStyle = "#effcff"; ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx * 104, dy * 104); ctx.stroke();
    for (const sign of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dx * 58, dy * 58);
      ctx.lineTo(dx * 58 + (dx * 0.35 + px * sign * 0.94) * 32, dy * 58 + (dy * 0.35 + py * sign * 0.94) * 32);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  return texture;
}
function makeCrown(texture) {
  const group = new THREE.Group();
  const y = C.baseY + C.height + 0.42;
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1),
    new THREE.MeshBasicMaterial({ color: C.palette.cyan, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
  gem.position.y = y;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: C.palette.blue, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
  halo.position.y = y; halo.scale.set(1.25, 1.25, 1);
  const stamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: C.palette.white, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }));
  const snowflakeTexture = makeSnowflakeTexture();
  stamp.material.map = snowflakeTexture; stamp.material.needsUpdate = true;
  stamp.position.y = y; stamp.scale.set(1.02, 1.02, 1); stamp.renderOrder = 10;
  group.add(gem, halo, stamp);
  return { group, gem, halo, stamp, snowflakeTexture };
}
export function makeIceNebulaTree(renderer) {
  const mobile = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  const profile = mobile ? C.mobile : C.desktop;
  const random = rng(20261209), gauss = gaussian(random);
  const group = new THREE.Group();
  group.name = "Cinematic Photon Nebula Tree";
  group.userData.action = "photonTree";
  group.scale.setScalar(C.scale);
  group.position.set(0, 0.62 - C.baseY * C.scale, C.z);

  const foliageMaterial = makePhotonMaterial(renderer, 3.35);
  const mistMaterial = makePhotonMaterial(renderer, 1.85);
  const strandMaterial = makePhotonMaterial(renderer, 3.65);
  const heroMaterial = makePhotonMaterial(renderer, 5.15);
  const foliageData = buildFoliage(random, gauss, profile.foliage);
  const mistData = buildMist(random, gauss, profile.mist);
  const strandData = buildLightStrands(random, profile.strands);
  const groundData = buildGround(random, profile.ground);
  const heroData = buildHeroLights(random, gauss, profile.hero);

  const foliage = makePoints(foliageData, foliageMaterial, 4);
  const mist = makePoints(mistData, mistMaterial, 3);
  const strands = makePoints(strandData, strandMaterial, 7);
  const ground = makePoints(groundData, mistMaterial, 2);
  const hero = makePoints(heroData, heroMaterial, 8);
  group.add(mist, ground, foliage, strands, hero);

  const crystalGroup = new THREE.Group();
  for (let i = 0; i < profile.crystals; i++) {
    const u = 0.12 + Math.pow(random(), 0.82) * 0.78;
    const a = random() * TAU, rr = radiusAt(u) * (0.98 + random() * 0.08);
    const item = makeCrystal(random);
    item.position.set(Math.cos(a) * rr, C.baseY + u * C.height, Math.sin(a) * rr);
    item.rotation.set(random() * TAU, random() * TAU, random() * TAU);
    crystalGroup.add(item);
  }
  group.add(crystalGroup);

  const crown = makeCrown(glowTexture());
  group.add(crown.group);

  const hit = new THREE.Mesh(new THREE.ConeGeometry(C.radius, C.height, 24, 1, true),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false }));
  hit.position.y = C.baseY + C.height * 0.5;
  group.add(hit);

  const stats = {
    foliage: foliageData.size.length,
    mist: mistData.size.length,
    strands: strandData.size.length,
    ground: groundData.size.length,
    crystals: profile.crystals,
    hero: heroData.size.length,
    ribbons: 3,
    totalParticles: foliageData.size.length + mistData.size.length + strandData.size.length + groundData.size.length + heroData.size.length
  };
  group.userData.particleStats = stats;
  let burstPower = 0;
  return {
    group, stats, baseScale: C.scale,
    burst() { burstPower = 1; },
    update(time, dt = 1 / 60) {
      burstPower = Math.max(0, burstPower - dt * 0.65);
      for (const material of [foliageMaterial, mistMaterial, strandMaterial, heroMaterial]) {
        material.uniforms.uTime.value = time;
        material.uniforms.uPixelRatio.value = renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
      }
      heroMaterial.uniforms.uPointScale.value = 5.15 + burstPower * 0.08;
      strands.rotation.y = time * 0.006;
      hero.rotation.y = time * 0.0025;
      mist.rotation.y = Math.sin(time * 0.10) * 0.004;
      crystalGroup.rotation.y = -time * 0.012;
      crystalGroup.children.forEach((item, i) => { item.rotation.x = Math.sin(time * 0.22 + i) * 0.018; });
      crown.gem.scale.setScalar(1 + Math.sin(time * 0.48) * 0.018 + burstPower * 0.025);
      crown.halo.material.opacity = 0.28 + 0.06 * (0.5 + 0.5 * Math.sin(time * 0.42));
      crown.stamp.material.opacity = 0.84 + 0.06 * (0.5 + 0.5 * Math.sin(time * 0.36));
    },
    dispose() {
      for (const item of [foliage, mist, strands, ground, hero]) item.geometry.dispose();
      for (const material of [foliageMaterial, mistMaterial, strandMaterial, heroMaterial]) material.dispose();
      crystalGroup.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
      crown.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
      crown.snowflakeTexture.dispose();
      hit.geometry.dispose(); hit.material.dispose();
    }
  };
}
