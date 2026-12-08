from pathlib import Path

def replace_once(path, old, new, label):
    p = Path(path)
    s = p.read_text(encoding="utf-8")
    count = s.count(old)
    if count != 1:
        raise SystemExit(f"{path}: expected exactly one match for {label}, found {count}")
    p.write_text(s.replace(old, new, 1), encoding="utf-8")

# Replace the nine overlapping umbrella tiers with one continuous conical canopy.
replace_once(
    "src/lib/demos/xmas/xmas.js",
    """export const TREE = { x: 0, z: -0.4, bedY: BED.fill + 0.04, tiers: [
  { y0: 0.62, y1: 1.86, rb: 2.0, rt: 0.48, seg: 44 },
  { y0: 1.28, y1: 2.44, rb: 1.78, rt: 0.43, seg: 40 },
  { y0: 1.92, y1: 3.0, rb: 1.55, rt: 0.38, seg: 36 },
  { y0: 2.52, y1: 3.54, rb: 1.32, rt: 0.32, seg: 32 },
  { y0: 3.08, y1: 4.04, rb: 1.1, rt: 0.27, seg: 28 },
  { y0: 3.6, y1: 4.5, rb: 0.88, rt: 0.21, seg: 24 },
  { y0: 4.08, y1: 4.94, rb: 0.67, rt: 0.15, seg: 20 },
  { y0: 4.52, y1: 5.36, rb: 0.47, rt: 0.09, seg: 16 },
  { y0: 4.94, y1: 5.9, rb: 0.28, rt: 0, seg: 12 },
], star: 6.12 };""",
    """export const TREE = { x: 0, z: -0.4, bedY: BED.fill + 0.04, tiers: [
  // One continuous, high-segment canopy. Branch texture and serrated tips provide the fir silhouette.
  { y0: 0.62, y1: 5.9, rb: 2.0, rt: 0.012, seg: 128 },
], star: 6.12 };""",
    "replace nine-tier tree with continuous cone"
)

# Make the continuous canopy profile a true cone rather than a stack of umbrella profiles.
replace_once(
    "src/lib/demos/xmas/tree.js",
    "const prof = (t) => { const ym = t.y0 + (t.y1 - t.y0) * 0.42, rm = t.rt + (t.rb - t.rt) * 0.64; return [[t.rb, t.y0], [rm, ym], [t.rt, t.y1]]; };",
    "const prof = (t) => { const ym = t.y0 + (t.y1 - t.y0) * 0.42, rm = t.rt + (t.rb - t.rt) * 0.58; return [[t.rb, t.y0], [rm, ym], [t.rt, t.y1]]; };",
    "use a continuous linear conical profile"
)

# Replace per-tier garlands with evenly spaced loops that work on the single canopy.
replace_once(
    "src/lib/demos/xmas/tree.js",
    """  for (let ti = 0; ti < tiers.length - 2; ti++) {
    const [ya, yb] = visBand(ti), y = ya + (yb - ya) * 0.42, n = Math.max(4, Math.round(2 * Math.PI * envR(tiers, y) / 1.05));
    const bd = { n: 0, ti };      // 一圈珠链是一段（n 颗，每颗一样多的顶点）：入场时顺着绕上去
    mark("beads", bd, () => swag(y, n, 0.16 * Math.min(1, tiers[ti].rb), rnd() * 6.28, 0.042, (p, a, s, j) => { const b = 0.016; bd.n++; TG.box(p[0] - b, p[0] + b, p[1] - b, p[1] + b, p[2] - b, p[2] + b, { all: j % 5 === 0 ? BEAD2 : BEAD }, {}); }));
  }""",
    """  for (let band = 0; band < 6; band++) {
    const y = 0.94 + band * 0.78, radius = envR(tiers, y), n = Math.max(8, Math.round(2 * Math.PI * radius / 0.78));
    const bd = { n: 0, ti: band };      // 六圈金色珠链沿连续锥面均匀分布
    mark("beads", bd, () => swag(y, n, 0.075, rnd() * 6.28, 0.042, (p, a, s, j) => { const b = 0.016; bd.n++; TG.box(p[0] - b, p[0] + b, p[1] - b, p[1] + b, p[2] - b, p[2] + b, { all: j % 5 === 0 ? BEAD2 : BEAD }, {}); }));
  }""",
    "make garlands independent of tier count"
)

replace_once(
    "src/lib/demos/xmas/tree.js",
    """  for (let ti = 0; ti < tiers.length - 1; ti++) {
    const [ya, yb] = visBand(ti), y = ya + (yb - ya) * 0.78, n = Math.max(3, Math.round(2 * Math.PI * envR(tiers, y) / 1.25)), a0 = rnd() * 6.28;
    let prev = null;
    swag(y, n, 0.2 * Math.min(1, tiers[ti].rb), a0, 0.19, (p, a, s, j) => {
      const i = bulbs.length, q = [p[0] + Math.sin(a) * 0.015, p[1] - 0.02, p[2] + Math.cos(a) * 0.015];
      bulbs.push({ p: q, c: BULB_COL[(i + ti) % 5], seed: (i % 2) * 0.5 + rnd() * 0.49, ph: clamp(q[1] / 6, 0, 1) + a * 0.002, s: 1.1 });
      if (prev) wire.push(prev, p); prev = p;
    });
  }""",
    """  for (let band = 0; band < 7; band++) {
    const y = 0.82 + band * 0.72, radius = envR(tiers, y), n = Math.max(6, Math.round(2 * Math.PI * radius / 1.12)), a0 = rnd() * 6.28;
    let prev = null;
    swag(y, n, 0.12 * Math.min(1, radius), a0, 0.18, (p, a, s, j) => {
      const i = bulbs.length, q = [p[0] + Math.sin(a) * 0.015, p[1] - 0.02, p[2] + Math.cos(a) * 0.015];
      bulbs.push({ p: q, c: BULB_COL[(i + band) % 5], seed: (i % 2) * 0.5 + rnd() * 0.49, ph: clamp(q[1] / 6, 0, 1) + a * 0.002, s: 1.1 });
      if (prev) wire.push(prev, p); prev = p;
    });
  }""",
    "make fairy light garlands independent of tier count"
)

print("Photon Tree 6.0: continuous conical tree, high-detail needle surface, six gold garlands and seven light rings patched.")
