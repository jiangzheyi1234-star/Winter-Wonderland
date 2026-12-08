import * as THREE from "three";

const easeOut = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

// Original low-poly storybook characters inspired by the selected A reference.
// Built from Three.js geometry so the set is self-contained, mobile-friendly and fully interactive.
const makeMat = (color, roughness = .72, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true, ...extra });

function addMesh(parent, geometry, material, position = [0, 0, 0], scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function ball(parent, material, p, s, detail = 10) {
  return addMesh(parent, new THREE.SphereGeometry(1, detail, Math.max(6, detail - 2)), material, p, s);
}
function block(parent, material, p, s, bevel = 0) {
  const geometry = new THREE.BoxGeometry(...s);
  if (bevel) {
    // A low-poly chamfer is faked with bevelled-looking proportions; keep geometry inexpensive.
  }
  return addMesh(parent, geometry, material, p);
}
function rod(parent, material, a, b, rA, rB = rA, segments = 7) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const direction = new THREE.Vector3().subVectors(vb, va);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, direction.length(), segments), material);
  mesh.position.copy(va).add(vb).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function tube(parent, material, points, radius = .018, segments = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 6, false), material);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeSanta() {
  const root = new THREE.Group();
  root.name = "Cartoon Santa";
  root.userData.action = "santa";
  const red = makeMat(0xe53950, .34, .05, { emissive: 0x5b0b1c, emissiveIntensity: .12 });
  const redLight = makeMat(0xf05269, .30, .04, { emissive: 0x751426, emissiveIntensity: .10 });
  const white = makeMat(0xfffdf7, .82);
  const skin = makeMat(0xffd1aa, .62);
  const beard = makeMat(0xffffff, .86);
  const black = makeMat(0x252431, .48);
  const gold = makeMat(0xf1c56e, .26, .68);
  const belt = makeMat(0x35272b, .48);
  const boots = makeMat(0x49313a, .42);

  // Soft rounded coat, white fur hem, belt and buckle.
  ball(root, red, [0, .79, 0], [.34, .43, .29], 12);
  const hem = addMesh(root, new THREE.TorusGeometry(.29, .055, 7, 20), white, [0, .48, 0], [1, 1, .88], [Math.PI / 2, 0, 0]);
  hem.rotation.x = Math.PI / 2;
  block(root, belt, [0, .69, .255], [.53, .075, .045]);
  block(root, gold, [0, .69, .285], [.12, .105, .035]);
  block(root, makeMat(0xffe6a4, .25, .5), [0, .69, .307], [.045, .055, .018]);

  // Face, cheeks, beard, moustache and friendly eyes.
  ball(root, skin, [0, 1.34, .015], [.255, .275, .235], 14);
  ball(root, beard, [0, 1.12, .16], [.22, .235, .17], 12);
  ball(root, beard, [0, 1.01, .19], [.14, .16, .13], 10);
  for (const side of [-1, 1]) {
    ball(root, beard, [side * .105, 1.235, .205], [.12, .075, .09], 10);
    ball(root, black, [side * .083, 1.39, .222], [.022, .032, .018], 8);
    ball(root, white, [side * .076, 1.405, .238], [.007, .009, .006], 6);
    ball(root, skin, [side * .18, 1.29, .14], [.055, .045, .025], 8);
  }
  ball(root, skin, [0, 1.29, .285], [.047, .04, .045], 10);

  // Red cap with a plush brim, folded tip and pom-pom.
  const cap = addMesh(root, new THREE.ConeGeometry(.205, .38, 9), redLight, [-.025, 1.62, -.01], [1, 1, 1], [0, 0, -.18]);
  const brim = addMesh(root, new THREE.TorusGeometry(.205, .048, 7, 18), white, [0, 1.49, 0], [1, 1, .9], [Math.PI / 2, 0, 0]);
  ball(root, white, [-.105, 1.81, -.01], [.065, .065, .065], 9);

  // Legs and rounded boots.
  for (const side of [-1, 1]) {
    rod(root, red, [side * .13, .49, 0], [side * .15, .22, .015], .105, .09, 8);
    ball(root, boots, [side * .16, .13, .09], [.14, .095, .21], 9);
    block(root, white, [side * .13, .43, .015], [.2, .065, .19]);
  }

  // Arms are separate pivots so the right hand can wave.
  const leftArm = new THREE.Group();
  leftArm.position.set(-.29, 1.02, .015);
  root.add(leftArm);
  rod(leftArm, red, [0, 0, 0], [-.13, -.22, .035], .105, .085, 8);
  ball(leftArm, white, [-.14, -.23, .04], [.10, .075, .10], 8);
  ball(leftArm, skin, [-.15, -.29, .055], [.075, .075, .07], 8);

  const waveArm = new THREE.Group();
  waveArm.position.set(.29, 1.02, .015);
  root.add(waveArm);
  rod(waveArm, red, [0, 0, 0], [.13, .22, .04], .105, .085, 8);
  ball(waveArm, white, [.13, .23, .045], [.105, .075, .105], 8);
  ball(waveArm, skin, [.14, .30, .06], [.078, .078, .075], 8);
  waveArm.rotation.z = -.42;

  // A little toy sack peeks over Santa's shoulder.
  const sack = ball(root, makeMat(0x8f2942, .86), [-.25, .91, -.19], [.19, .25, .17], 10);
  ball(root, white, [-.25, 1.13, -.19], [.11, .055, .11], 8);
  const sackRibbon = tube(root, gold, [[-.37, 1.02, -.12], [-.26, 1.11, -.12], [-.14, 1.02, -.12]], .012, 10);

  return { root, waveArm, wave: 0, bob: 0 };
}

function makeReindeer(isRudolph = false) {
  const root = new THREE.Group();
  root.userData.action = "reindeer";
  const brown = makeMat(0x9b613d, .8);
  const tan = makeMat(0xc68a59, .76);
  const cream = makeMat(0xf4dfc5, .92);
  const dark = makeMat(0x2d2529, .4);
  const antler = makeMat(0x8b664a, .74);
  const gold = makeMat(0xe6bd68, .3, .6);
  const redNose = new THREE.MeshStandardMaterial({ color: 0xff435b, emissive: 0xb90c2d, emissiveIntensity: isRudolph ? 1.15 : .08, roughness: .2 });

  ball(root, brown, [0, .65, 0], [.205, .22, .42], 10);
  ball(root, cream, [0, .54, .34], [.13, .12, .17], 8);
  rod(root, brown, [0, .69, .22], [0, 1.03, .44], .13, .10, 8);
  const head = new THREE.Group();
  head.position.set(0, 1.04, .46);
  root.add(head);
  ball(head, tan, [0, .03, .08], [.18, .17, .22], 10);
  ball(head, cream, [0, -.045, .245], [.125, .09, .11], 9);
  ball(head, dark, [0, -.015, .34], [.045, .038, .045], 8);
  ball(head, redNose, [0, -.025, .36], [.055, .05, .05], 10);
  for (const side of [-1, 1]) {
    ball(head, dark, [side * .105, .075, .23], [.022, .028, .018], 8);
    ball(head, cream, [side * .11, .02, .04], [.075, .035, .13], 8);
    const ear = ball(head, tan, [side * .20, .12, -.015], [.13, .045, .075], 8);
    ear.rotation.z = side * -.28;
    // Branched antlers: main stem plus two small tines on each side.
    rod(head, antler, [side * .075, .16, .03], [side * .12, .39, .02], .027, .021, 6);
    rod(head, antler, [side * .11, .29, .02], [side * .22, .37, .01], .02, .015, 6);
    rod(head, antler, [side * .12, .37, .02], [side * .09, .49, 0], .018, .012, 6);
    rod(head, antler, [side * .19, .35, .01], [side * .24, .46, 0], .015, .01, 6);
  }

  // Collar and tiny bell.
  const collar = addMesh(root, new THREE.TorusGeometry(.13, .03, 7, 16), makeMat(0x315b4b, .6), [0, .87, .25], [1, 1, .85], [Math.PI / 2, 0, 0]);
  ball(root, gold, [0, .82, .39], [.045, .05, .035], 8);

  // Four animated legs with little dark hooves.
  const legs = [];
  for (const x of [-.13, .13]) for (const z of [-.26, .25]) {
    const leg = new THREE.Group();
    leg.position.set(x, .54, z);
    root.add(leg);
    rod(leg, brown, [0, 0, 0], [0, -.23, .015], .052, .038, 7);
    rod(leg, tan, [0, -.21, .015], [0, -.49, .045], .038, .026, 7);
    ball(leg, dark, [0, -.51, .09], [.055, .035, .09], 7);
    legs.push(leg);
  }
  const tail = ball(root, cream, [0, .73, -.42], [.055, .075, .09], 7);
  return { root, head, legs, nose: redNose, glow: isRudolph, phase: Math.random() * Math.PI * 2, kick: 0 };
}

function makeSleigh() {
  const root = new THREE.Group();
  root.userData.action = "sleigh";
  const red = makeMat(0xa51f3c, .38, .18);
  const redLight = makeMat(0xd33b54, .35, .16);
  const gold = makeMat(0xe8bd69, .26, .72);
  const darkGold = makeMat(0x9c6d37, .35, .65);
  const fur = makeMat(0xfff0d9, .95);

  // Curved red sleigh hull.
  const shape = new THREE.Shape();
  shape.moveTo(-.55, .12);
  shape.lineTo(-.55, .38);
  shape.quadraticCurveTo(-.52, .53, -.34, .51);
  shape.lineTo(.34, .51);
  shape.quadraticCurveTo(.57, .49, .58, .25);
  shape.lineTo(.49, .12);
  shape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: .92, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .035, bevelThickness: .035, curveSegments: 5 });
  hullGeo.translate(0, 0, -.46);
  addMesh(root, hullGeo, red);
  // White padded rim and gold side trim.
  tube(root, fur, [[-.53, .42, -.45], [-.52, .48, -.2], [-.52, .48, .25], [-.36, .50, .46], [0, .51, .48], [.36, .50, .46], [.52, .48, .25], [.52, .48, -.2], [.53, .42, -.45]], .028, 28);
  for (const side of [-1, 1]) {
    tube(root, gold, [[side * .55, .05, -.48], [side * .58, .03, -.3], [side * .58, .03, .35], [side * .55, .05, .55], [side * .49, .25, .63]], .027, 26);
    tube(root, darkGold, [[side * .55, .065, -.35], [side * .55, .05, .25], [side * .53, .09, .49]], .012, 20);
  }
  block(root, redLight, [0, .58, -.36], [.76, .34, .10]);
  block(root, gold, [0, .43, -.36], [.82, .045, .12]);

  // Presents in the sleigh, each with its own action target and hinged lid.
  const giftData = [];
  const giftMats = [makeMat(0x315c83, .42, .12), makeMat(0x7d294c, .44, .08), makeMat(0x2e705e, .48, .05)];
  const ribbon = makeMat(0xf1cb7b, .3, .55);
  const giftPositions = [[-.22, .56, -.12], [.18, .55, -.25], [0, .60, .08]];
  giftPositions.forEach((p, i) => {
    const gift = new THREE.Group();
    gift.position.set(...p);
    gift.userData.action = "gift";
    gift.userData.baseY = p[1];
    const size = i === 2 ? .24 : .21;
    block(gift, giftMats[i], [0, size * .42, 0], [size, size * .82, size]);
    block(gift, ribbon, [0, size * .42, size * .505], [.045, size * .82, .012]);
    const lid = new THREE.Group();
    lid.position.set(0, size * .82, 0);
    gift.add(lid);
    block(lid, giftMats[i], [0, .025, 0], [size * 1.08, .055, size * 1.08]);
    block(lid, ribbon, [0, .056, 0], [.045, .012, size * 1.1]);
    const bow = ball(lid, ribbon, [0, .10, 0], [.06, .035, .04], 7);
    gift.add(lid);
    root.add(gift);
    giftData.push({ root: gift, lid, opened: false, bounce: 0, phase: i * 1.7 });
  });

  // Seat cushion and a sack of toys.
  block(root, makeMat(0x6b1f35, .75), [0, .61, -.43], [.42, .10, .26]);
  ball(root, makeMat(0x8f2942, .78), [-.32, .73, -.31], [.19, .24, .18], 9);
  ball(root, fur, [-.32, .94, -.31], [.11, .05, .11], 8);
  return { root, gifts: giftData, bounce: 0 };
}


function makePhotonTree() {
  const group = new THREE.Group();
  group.name = "Photon Aurora Christmas Tree";
  group.userData.action = "photonTree";
  group.position.set(0, 0, -.4);

  const palette = [0x72f4ff, 0xffd27a, 0xff83c7, 0x9caeff, 0xc7fbff, 0xa5ffdf];
  const paletteColors = palette.map(c => new THREE.Color(c));
  const count = 12570;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const seeds = new Float32Array(count);

  // A bright outer shell plus a finer inner cloud: the old version used only
  // 1,850 uniformly scattered points, which looked like a few extra fairy lights.
  for (let i = 0; i < count; i++) {
    const t = Math.pow(Math.random(), .78);
    const y = .62 + t * 5.28;
    const coneRadius = 2.0 * (1 - t);
    const angle = Math.random() * Math.PI * 2;
    // Fill the complete canopy volume while scalloping the outer contour into soft branch clusters.
    const branchWave = .90 + .065 * Math.sin(angle * 8 + t * 25) + .035 * Math.sin(angle * 17 - t * 31);
    const radial = coneRadius * branchWave * Math.sqrt(Math.random());
    positions[i * 3] = Math.cos(angle) * radial;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(angle) * radial;

    const glint = Math.random();
    const c = glint < .13
      ? paletteColors[(Math.floor(t * 9) + i * 5) % paletteColors.length].clone().multiplyScalar(.9 + Math.random() * .7)
      : new THREE.Color().setHSL(.37 + .055 * Math.sin(angle * 3 + t * 8), .78, .30 + Math.random() * .20);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
    sizes[i] = i < 10000 ? 1.2 + Math.random() * 2.1 : .8 + Math.random() * 1.4;
    phases[i] = Math.random() * Math.PI * 2;
    seeds[i] = Math.random();
  }

  const canopyCore = new THREE.Mesh(
    new THREE.ConeGeometry(1.98, 5.28, 96, 28, true),
    new THREE.MeshBasicMaterial({
      color: 0x0b5843,
      transparent: true,
      opacity: .15,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false
    })
  );
  canopyCore.position.y = 3.26;
  canopyCore.renderOrder = 0;
  group.add(canopyCore);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.65) },
      uBurst: { value: 0 }
    },
    vertexShader: [
      "attribute vec3 color;",
      "attribute float aSize;",
      "attribute float aPhase;",
      "attribute float aSeed;",
      "varying vec3 vColor;",
      "varying float vPulse;",
      "varying float vSeed;",
      "uniform float uTime;",
      "uniform float uPixelRatio;",
      "uniform float uBurst;",
      "void main(){",
      "  vColor = color;",
      "  vSeed = aSeed;",
      "  vPulse = .68 + .32 * sin(uTime * (1.8 + aSeed * 2.0) + aPhase);",
      "  vec3 p = position;",
      "  vec3 radial = normalize(vec3(position.x, .18, position.z) + vec3(.0001));",
      "  p += radial * uBurst * (.32 + aSeed * 1.12);",
      "  p.x += sin(uTime * 1.05 + aPhase + position.y * 1.8) * .026;",
      "  p.z += cos(uTime * .92 + aPhase * 1.3) * .026;",
      "  p.y += sin(uTime * 1.7 + aPhase) * .018;",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  gl_PointSize = clamp(aSize * uPixelRatio * (128.0 / max(1.0, -mv.z)), 1.0, 42.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vColor;",
      "varying float vPulse;",
      "varying float vSeed;",
      "void main(){",
      "  vec2 uv = gl_PointCoord - vec2(.5);",
      "  float d = length(uv);",
      "  float halo = exp(-d * d * 17.0);",
      "  float core = 1.0 - smoothstep(.025, .20, d);",
      "  float crossA = exp(-abs(uv.x) * 55.0) * exp(-abs(uv.y) * 8.0);",
      "  float crossB = exp(-abs(uv.y) * 55.0) * exp(-abs(uv.x) * 8.0);",
      "  float twinkle = .76 + .24 * sin(vSeed * 51.0 + vPulse * 5.0);",
      "  float alpha = (halo * .50 + core * .95 + (crossA + crossB) * .13) * vPulse * twinkle;",
      "  vec3 color = vColor * (1.0 + core * 2.25 + halo * .65);",
      "  gl_FragColor = vec4(color, alpha);",
      "}"
    ].join("\n")
  });

  const shell = new THREE.Points(geometry, material);
  shell.frustumCulled = false;
  group.add(shell);

  // 1,550 bright photon beads travel along a multi-turn spiral.
  const spiralCount = 1550;
  const spiralPositions = new Float32Array(spiralCount * 3);
  const spiralColors = new Float32Array(spiralCount * 3);
  const spiralPalette = [0x8cf5ff, 0xffd27a, 0xff8fc7, 0xb5a8ff].map(c => new THREE.Color(c));
  for (let i = 0; i < spiralCount; i++) {
    const t = i / spiralCount;
    const angle = t * Math.PI * 2 * 7.2;
    const radius = .08 + 1.94 * (1 - t);
    spiralPositions[i * 3] = Math.cos(angle) * radius;
    spiralPositions[i * 3 + 1] = .62 + t * 5.28;
    spiralPositions[i * 3 + 2] = Math.sin(angle) * radius;
    const c = spiralPalette[Math.floor(t * 4) % 4];
    spiralColors.set([c.r, c.g, c.b], i * 3);
  }
  const spiralGeometry = new THREE.BufferGeometry();
  spiralGeometry.setAttribute("position", new THREE.BufferAttribute(spiralPositions, 3));
  spiralGeometry.setAttribute("color", new THREE.BufferAttribute(spiralColors, 3));
  const spiralMaterial = new THREE.PointsMaterial({
    size: .075,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: .95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const spiralBeads = new THREE.Points(spiralGeometry, spiralMaterial);
  spiralBeads.frustumCulled = false;
  group.add(spiralBeads);

  // 148 jewel-like ornaments, instanced for mobile-friendly rendering.
  const ornamentColors = [0xffd47a, 0x79eaff, 0xff86c8, 0xb5a8ff, 0xfff0ce];
  const ornamentGeometry = new THREE.SphereGeometry(.043, 10, 8);
  const ornamentMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: .72,
    metalness: .24,
    roughness: .2,
    toneMapped: false
  });
  const ornaments = new THREE.InstancedMesh(ornamentGeometry, ornamentMaterial, 148);
  const ornamentDummy = new THREE.Object3D();
  for (let i = 0; i < 148; i++) {
    const t = .08 + Math.random() * .88;
    const angle = i * 2.399963 + Math.random() * .22;
    const envelope = 1.96 * (1 - t) * (.90 + .045 * Math.sin(angle * 8 + t * 25));
    const radius = envelope * (.94 + Math.random() * .05);
    ornamentDummy.position.set(Math.cos(angle) * radius, .62 + t * 5.28, Math.sin(angle) * radius);
    ornamentDummy.scale.setScalar(.72 + Math.random() * .62);
    ornamentDummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    ornamentDummy.updateMatrix();
    ornaments.setMatrixAt(i, ornamentDummy.matrix);
    ornaments.setColorAt(i, new THREE.Color(ornamentColors[i % ornamentColors.length]));
  }
  ornaments.instanceMatrix.needsUpdate = true;
  if (ornaments.instanceColor) ornaments.instanceColor.needsUpdate = true;
  group.add(ornaments);

  // Six luminous spiral filaments wrap the continuous photon canopy.
  const ribbonColors = [0x83f3ff, 0xffd47c, 0xff86c8, 0xb4a8ff, 0x8fffe1, 0xfff1d1];
  const ribbons = [];
  for (let strand = 0; strand < 6; strand++) {
    const points = [];
    const turns = 5.7 + strand * .16;
    const phase = strand * Math.PI / 3;
    for (let i = 0; i <= 420; i++) {
      const t = i / 420;
      const angle = t * Math.PI * 2 * turns + phase;
      const radius = .06 + 2.0 * (1 - t);
      const y = .62 + t * 5.28;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    const ribbonMaterial = new THREE.MeshBasicMaterial({
      color: ribbonColors[strand],
      transparent: true,
      opacity: strand % 2 === 0 ? .66 : .48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 500, strand % 2 === 0 ? .022 : .015, 7, false),
      ribbonMaterial
    );
    ribbon.frustumCulled = false;
    group.add(ribbon);
    ribbons.push(ribbon);
  }

  // Moving photon beads create actual traveling trails rather than static neon wires.
  const trailStrands = 6;
  const trailLength = 76;
  const trailCount = trailStrands * trailLength;
  const trailPositions = new Float32Array(trailCount * 3);
  const trailColors = new Float32Array(trailCount * 3);
  const trailSizes = new Float32Array(trailCount);
  const trailFade = new Float32Array(trailCount);
  for (let strand = 0; strand < trailStrands; strand++) {
    const c = new THREE.Color(ribbonColors[strand]);
    for (let j = 0; j < trailLength; j++) {
      const index = strand * trailLength + j;
      trailColors.set([c.r, c.g, c.b], index * 3);
      trailSizes[index] = 1.1 + (1 - j / trailLength) * 2.7;
      trailFade[index] = 1 - j / trailLength;
    }
  }
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3).setUsage(THREE.DynamicDrawUsage));
  trailGeometry.setAttribute("color", new THREE.BufferAttribute(trailColors, 3));
  trailGeometry.setAttribute("aSize", new THREE.BufferAttribute(trailSizes, 1));
  trailGeometry.setAttribute("aFade", new THREE.BufferAttribute(trailFade, 1));
  const trailMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.65) } },
    vertexShader: [
      "attribute vec3 color;",
      "attribute float aSize;",
      "attribute float aFade;",
      "varying vec3 vColor;",
      "varying float vFade;",
      "uniform float uPixelRatio;",
      "void main(){",
      "  vColor = color;",
      "  vFade = aFade;",
      "  vec4 mv = modelViewMatrix * vec4(position, 1.0);",
      "  gl_Position = projectionMatrix * mv;",
      "  gl_PointSize = clamp(aSize * uPixelRatio * (135.0 / max(1.0, -mv.z)), 1.0, 34.0);",
      "}"
    ].join("\n"),
    fragmentShader: [
      "varying vec3 vColor;",
      "varying float vFade;",
      "void main(){",
      "  float d = length(gl_PointCoord - vec2(.5));",
      "  float glow = exp(-d * d * 18.0);",
      "  float core = 1.0 - smoothstep(.02, .2, d);",
      "  float alpha = (glow * .55 + core) * pow(vFade, .72);",
      "  gl_FragColor = vec4(vColor * (1.2 + core * 2.0), alpha);",
      "}"
    ].join("\n")
  });
  const trailPoints = new THREE.Points(trailGeometry, trailMaterial);
  trailPoints.frustumCulled = false;
  group.add(trailPoints);

  // Star crown: three rotating halos, a radial sparkle sprite and a stronger cyan-gold light.
  const halos = [];
  for (let i = 0; i < 3; i++) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(.30 + i * .12, .012 + (i === 0 ? .004 : 0), 8, 96),
      new THREE.MeshBasicMaterial({
        color: [0xffedbd, 0x86f1ff, 0xffa8d2][i],
        transparent: true,
        opacity: .78 - i * .12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    halo.position.set(0, 6.06, 0);
    halo.rotation.set(Math.PI / 2 + i * .58, i * .38, 0);
    group.add(halo);
    halos.push(halo);
  }

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 128;
  const ctx = glowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gradient.addColorStop(0, "rgba(255,255,240,1)");
  gradient.addColorStop(.12, "rgba(255,225,155,.95)");
  gradient.addColorStop(.36, "rgba(126,235,255,.42)");
  gradient.addColorStop(1, "rgba(126,235,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffe8ae,
    transparent: true,
    opacity: .92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  }));
  starGlow.position.set(0, 6.08, .03);
  starGlow.scale.set(1.45, 1.45, 1);
  group.add(starGlow);

  // A thin rotating aurora ring circles the tree foot.
  const baseRings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.86 + i * .12, .012, 7, 128),
      new THREE.MeshBasicMaterial({
        color: [0x76eaff, 0xffd27a, 0xff8fc7][i],
        transparent: true,
        opacity: .42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    ring.position.y = .66 + i * .035;
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    baseRings.push(ring);
  }

  const cyanLight = new THREE.PointLight(0x76eaff, .62, 9, 2);
  cyanLight.position.set(-.8, 3.0, 1.0);
  group.add(cyanLight);
  const goldLight = new THREE.PointLight(0xffc66f, .38, 7, 2);
  goldLight.position.set(.85, 4.6, .3);
  group.add(goldLight);

  let burstPower = 0;
  function burst() { burstPower = 1.15; }

  return {
    group,
    burst,
    update(time, dt = 1 / 60) {
      material.uniforms.uTime.value = time;
      burstPower = Math.max(0, burstPower - dt * 1.05);
      material.uniforms.uBurst.value = burstPower;

      const trailAttr = trailGeometry.attributes.position;
      for (let strand = 0; strand < trailStrands; strand++) {
        const turns = 5.7 + strand * .16;
        const phase = strand * Math.PI / 3;
        const head = (time * (.075 + strand * .004) + strand / trailStrands) % 1;
        for (let j = 0; j < trailLength; j++) {
          const t = Math.max(0, head - (j / trailLength) * .13);
          const angle = t * Math.PI * 2 * turns + phase + time * .12;
          const radius = .06 + 2.0 * (1 - t);
          const y = .62 + t * 5.28;
          const index = strand * trailLength + j;
          trailAttr.setXYZ(index, Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        }
      }
      trailAttr.needsUpdate = true;

      ribbons.forEach((ribbon, i) => {
        ribbon.rotation.y = Math.sin(time * .38 + i * 1.35) * .065;
        ribbon.material.opacity = (i % 2 === 0 ? .58 : .42) + .18 * (.5 + .5 * Math.sin(time * 1.8 + i));
      });
      halos.forEach((halo, i) => {
        halo.rotation.z = time * (i % 2 === 0 ? .34 : -.28);
        halo.rotation.y = Math.sin(time * .8 + i) * .12;
      });
      baseRings.forEach((ring, i) => {
        ring.rotation.z = time * (i % 2 === 0 ? .18 : -.22);
        ring.material.opacity = .30 + .20 * (.5 + .5 * Math.sin(time * 2 + i));
      });
      starGlow.material.opacity = .76 + .2 * (.5 + .5 * Math.sin(time * 2.4));
      starGlow.scale.setScalar(1.35 + .18 * Math.sin(time * 2.4) + burstPower * .45);
      cyanLight.intensity = .48 + .22 * (.5 + .5 * Math.sin(time * 1.5)) + burstPower * .22;
      goldLight.intensity = .28 + .18 * (.5 + .5 * Math.sin(time * 1.8 + 1)) + burstPower * .16;
    }
  };
}

export async function loadWinterAssets(renderer, host) {
  const photonTree = makePhotonTree();
  const stage = new THREE.Group();
  stage.name = "Original low-poly Santa, reindeer and sleigh set";
  stage.position.set(2.85, 0, .22);
  stage.rotation.y = .24;

  const santa = makeSanta();
  santa.root.position.set(-.72, .07, -.16);
  santa.root.scale.setScalar(1.20);
  stage.add(santa.root);

  const sleigh = makeSleigh();
  sleigh.root.position.set(.30, .107, -.68);
  stage.add(sleigh.root);

  const reindeer = [
    makeReindeer(false),
    makeReindeer(true)
  ];
  reindeer[0].root.position.set(.12, .11, .98);
  reindeer[1].root.position.set(.96, .11, .98);
  stage.add(reindeer[0].root, reindeer[1].root);

  // Twin leather reins connect the sleigh to both reindeer.
  const leather = makeMat(0x815a3d, .78);
  tube(stage, leather, [[.04, .40, -.18], [.06, .47, .18], [.15, .48, .62]], .014, 20);
  tube(stage, leather, [[.55, .40, -.18], [.76, .47, .18], [.99, .48, .62]], .014, 20);

  // Bells and harness straps.
  const gold = makeMat(0xe8c16f, .28, .72);
  for (const x of [.12, .96]) {
    tube(stage, leather, [[x - .16, .83, .76], [x, .88, .85], [x + .16, .83, .76]], .022, 12);
    ball(stage, gold, [x, .82, .87], [.045, .05, .04], 8);
  }

  // No display pedestal: Santa, the reindeer and sleigh stand directly on the snow.
  // Small fir sprigs and snow accents blend the set into the existing island.
  const green = makeMat(0x2e654f, .9);
  const snowWhite = makeMat(0xf3f8ff, .95);
  for (const [x, z] of [[-.92, .38], [1.18, .18], [.10, 1.48]]) {
    const sprig = new THREE.Group();
    sprig.position.set(x, .12, z);
    for (let i = 0; i < 3; i++) {
      const cone = addMesh(sprig, new THREE.ConeGeometry(.12 - i * .02, .28, 6), green, [0, .12 + i * .09, 0]);
      cone.rotation.z = (i - 1) * .12;
    }
    ball(sprig, snowWhite, [0, .28, 0], [.12, .035, .12], 7);
    stage.add(sprig);
  }

  // Warm local fill keeps the red coat and faces readable in the blue snow night.
  const warmFill = new THREE.PointLight(0xffd4a6, 1.65, 5.2, 2);
  warmFill.position.set(-.62, 1.85, 1.55);
  stage.add(warmFill);
  const faceFill = new THREE.PointLight(0xffe3c2, .72, 3.4, 2);
  faceFill.position.set(-.95, 1.42, 1.95);
  stage.add(faceFill);
  const coolRim = new THREE.PointLight(0x9bdcff, .34, 4.8, 2);
  coolRim.position.set(.55, 2.25, 1.75);
  stage.add(coolRim);

  const toast = document.createElement("div");
  toast.className = "xm-winter-toast";
  toast.setAttribute("aria-live", "polite");
  toast.textContent = "圣诞老人和他的麋鹿";
  const style = document.createElement("style");
  style.textContent = [
    ".xm-root .xm-winter-toast{position:absolute;z-index:75;left:50%;top:17%;transform:translate(-50%,-8px);opacity:0;pointer-events:none;max-width:min(88vw,360px);padding:10px 17px;border:1px solid rgba(244,210,155,.68);border-radius:999px;background:rgba(16,28,48,.82);backdrop-filter:blur(10px);box-shadow:0 8px 28px rgba(0,0,0,.25),0 0 18px rgba(130,197,238,.15);color:#fff2dc;font:600 13px/1.5 -apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif;text-align:center;transition:opacity .25s ease,transform .25s ease}",
    ".xm-root .xm-winter-toast.show{opacity:1;transform:translate(-50%,0)}",
    ".xm-root .xm-winter-toast:before{content:'✦';color:#f3d28d;margin-right:8px}",
    "@media(max-width:520px){.xm-root .xm-winter-toast{top:13%;font-size:12px;padding:9px 13px}}"
  ].join("\n");
  host?.appendChild(style);
  host?.appendChild(toast);

  let scene = null;
  const raycaster = new THREE.Raycaster();
  const particles = [];
  let toastTimer = 0;
  let sleighRock = 0;
  const flashToast = (message) => {
    toast.textContent = message;
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };
  const burst = (position, color = 0xf5c9df) => {
    if (!scene) return;
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false });
    for (let i = 0; i < 18; i++) {
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(.035 + Math.random() * .035, 0), material.clone());
      mesh.position.copy(position);
      const velocity = new THREE.Vector3((Math.random() - .5) * 1.8, .5 + Math.random() * 1.8, (Math.random() - .5) * 1.8);
      scene.add(mesh);
      particles.push({ mesh, velocity, life: .85 + Math.random() * .45, maxLife: 1.3 });
    }
  };
  const actionTargets = [photonTree.group, santa.root, sleigh.root, ...reindeer.map(d => d.root), ...sleigh.gifts.map(g => g.root)];
  const pick = (ray) => {
    if (!scene) return null;
    raycaster.ray.copy(ray);
    const hits = raycaster.intersectObjects(actionTargets, true);
    for (const hit of hits) {
      let node = hit.object;
      while (node) {
        if (node.userData.action) return node;
        node = node.parent;
      }
    }
    return null;
  };
  const activate = (target) => {
    if (!target) return;
    const action = target.userData.action;
    const p = new THREE.Vector3();
    target.getWorldPosition(p);
    if (action === "photonTree") {
      photonTree.burst();
      flashToast("光子圣诞树回应了你的愿望 ✨");
      burst(p.clone().add(new THREE.Vector3(0, 2.4, .25)), 0x83f3ff);
    } else if (action === "santa") {
      santa.wave = 2.6;
      flashToast("Merry Christmas，小张！圣诞老人祝你永远幸福 ♥");
      burst(p.clone().add(new THREE.Vector3(0, 1.35, .25)), 0xf4d28d);
    } else if (action === "reindeer") {
      for (const d of reindeer) d.kick = 1.4;
      flashToast("鲁道夫：叮叮当，给小张送来一颗星星！");
      burst(p.clone().add(new THREE.Vector3(0, 1.2, .25)), 0xff7890);
    } else if (action === "sleigh") {
      sleighRock = 1.4;
      sleigh.gifts.forEach(g => g.bounce = 1.1);
      flashToast("雪橇里的礼物，都是送给小张的惊喜！");
      burst(p.clone().add(new THREE.Vector3(0, .7, 0)), 0xf4d28d);
    } else if (action === "gift") {
      const item = sleigh.gifts.find(g => g.root === target);
      if (item) {
        item.opened = !item.opened;
        item.bounce = 1.0;
      }
      flashToast("你就是我收到过最好的圣诞礼物。永远爱小张 ♥");
      burst(p.clone().add(new THREE.Vector3(0, .5, 0)), 0xf28eb5);
    }
  };

  return {
    install(world) {
      scene = world.scene;

      // This is a true replacement, not a particle overlay:
      // hide the old opaque tree geometry and every old tree-only glow layer.
      // The snow village, gifts, couple, Santa, sleigh and reindeer remain untouched.
      if (world.treeMesh) world.treeMesh.visible = false;
      if (world.treeGlow) world.treeGlow.visible = false;
      if (world.bulbs?.mesh) world.bulbs.mesh.visible = false;
      if (world.fairy?.mesh) world.fairy.mesh.visible = false;
      if (world.wire) world.wire.visible = false;
      if (world.star?.mesh) world.star.mesh.visible = false;

      // The hidden opaque tree must not continue to cast its old solid shadow.
      if (world.level?.casters && world.treeMesh?.geometry) {
        const previousCasters = world.level.casters;
        world.level.casters = () => previousCasters().filter(geometry => geometry !== world.treeMesh.geometry);
      }

      scene.add(stage, photonTree.group);
      photonTree.group.scale.setScalar(1);
      world.introExtras ||= [];
      world.introExtras.push({
        t0: 2.4, dur: 3.25,
        show(u) { photonTree.group.scale.setScalar(.001 + .999 * easeOut(u)); }
      });
      world.introExtras.push({
        t0: 7.0, dur: 1.0,
        show(u) { stage.scale.setScalar(.001 + .999 * (1 - Math.pow(1 - u, 3))); }
      });
    },
    pick,
    activate,
    update(dt, time) {
      photonTree.update(time, dt);
      // Santa's idle wave; tapping makes him wave more enthusiastically.
      santa.wave = Math.max(0, santa.wave - dt);
      const wave = santa.wave > 0 ? 1 : .22;
      santa.waveArm.rotation.z = -.42 + Math.sin(time * (santa.wave > 0 ? 12 : 2.2)) * (santa.wave > 0 ? .72 : .10);
      santa.root.position.y = Math.sin(time * 1.7) * .018;
      santa.root.rotation.y = -.24 + Math.sin(time * .55) * .035;

      // Reindeer breathe, nod and make a gentle alternating hoof-step.
      for (const d of reindeer) {
        d.kick = Math.max(0, d.kick - dt);
        d.head.rotation.x = Math.sin(time * 1.4 + d.phase) * .045 - d.kick * .18;
        d.root.position.y = Math.sin(time * 2.2 + d.phase) * .018;
        d.legs.forEach((leg, i) => {
          const phase = time * (d.kick > 0 ? 9 : 3.2) + d.phase + (i % 2 ? Math.PI : 0);
          leg.rotation.x = Math.sin(phase) * (d.kick > 0 ? .42 : .12);
        });
        d.nose.emissiveIntensity = d.kick > 0 ? 1.8 : (d.glow ? .9 : .08);
      }
      sleighRock = Math.max(0, sleighRock - dt);
      sleigh.root.rotation.x = Math.sin(time * 1.2) * .018 + sleighRock * .12;
      sleigh.root.position.y = Math.sin(time * 2.0) * .012;
      for (const gift of sleigh.gifts) {
        gift.bounce = Math.max(0, gift.bounce - dt);
        gift.root.position.y = (gift.root.userData.baseY || gift.root.position.y) + Math.sin(time * 5 + gift.phase) * .012 + gift.bounce * .12;
        gift.lid.rotation.x += ((gift.opened ? -.95 : 0) - gift.lid.rotation.x) * Math.min(1, dt * 8);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.velocity.y -= dt * 1.2;
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife);
        p.mesh.rotation.x += dt * 2.4;
        p.mesh.rotation.y += dt * 3.1;
        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          p.mesh.material.dispose();
          particles.splice(i, 1);
        }
      }
    }
  };
}
