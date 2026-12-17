"""Wide Ice Nebula composition. Applied after existing source patches."""
from pathlib import Path
import json
import os
PAIRS = json.loads(r'''{"xmas.js":[["export const ISL = { r: 6.9, y1: -0.7 };","export const ISL = { r: 8.25, y1: -0.88 };"],["const HA = { cx: -3.9, cz: -3.4,","const HA = { cx: -4.65, cz: -3.85,"],["const HB = { cx: 3.9, cz: -3.5,","const HB = { cx: 4.65, cz: -3.95,"],["export const LAMPS = [[-3.1, 1.95], [3.05, -1.85], [0.7, 3.85]];","export const LAMPS = [[-3.6, 2.1], [3.55, -2.05], [-0.45, 4.55]];"],["export const POND = { x: 3.25, z: 3.15, rx: 1.15, rz: 0.75 };","export const POND = { x: 4.05, z: 4.2, rx: 1.35, rz: 0.86 };"],["export const SNOWMAN = [-3.9, 3.35];","export const SNOWMAN = [-4.8, 3.65];"],["const PATHS = [[[-3.85, -2.55], [-1.9, -1.55]], [[3.9, -2.6], [1.9, -1.5]], [[0, 2.0], [0.2, 4.1]], [[0.2, 4.1], [0.1, 7]]];","const PATHS = [[[-4.60, -3.0], [-1.9, -1.55]], [[4.65, -3.05], [1.9, -1.5]], [[0, 2.0], [0.2, 4.3]], [[0.2, 4.3], [0.1, 8.2]], [[2.15, 1.0], [4.3, 1.0]]];"],["const pl = [[-3.8, -2.5], [-3.25, -1.2], [-3.35, 0.4], [-3.6, 1.9], [-3.6, 2.75]]","const pl = [[-4.55, -2.95], [-3.7, -1.2], [-3.9, 0.4], [-4.3, 2.1], [-4.8, 3.05]]"],["k.bench(-5.45, 0.4, Math.PI / 2)","k.bench(-6.45, 0.4, Math.PI / 2)"],["k.sled(1.25, 4.4, -0.35)","k.sled(1.55, 5.3, -0.35)"],["k.fence([[-1.9, -6.15], [-1.0, -6.45], [0, -6.55], [1.0, -6.45], [1.9, -6.15]])","k.fence([[-2.2, -7.05], [-1.1, -7.45], [0, -7.55], [1.1, -7.45], [2.2, -7.05]])"],["k.woodpile(5.55, -1.75)","k.woodpile(6.55, -2.05)"],["[[-6.0, -1.3, 1.2], [6.1, 0.9, 1.25], [-0.6, -5.6, 1.05], [5.3, 3.9, 0.95], [-5.6, 2.4, 1.1], [-2.5, -5.9, 0.9], [2.4, -5.9, 0.95], [-4.8, 4.6, 0.8], [6.2, -2.9, 0.9], [-6.2, -3.0, 0.95]]","[[-7.1, -1.4, 1.2], [7.05, 0.9, 1.2], [-4.3, -5.8, 0.88], [6.1, 4.3, 0.95], [-6.6, 2.8, 1.1], [-2.8, -6.75, 0.9], [4.4, -5.8, 0.88], [-5.65, 5.15, 0.85], [7.05, -3.35, 0.9], [-7.0, -3.4, 0.95]]"],["const N = 128, x0 = -8, z0 = -8, S = 16, d = new Float32Array(N * N);","const N = 160, x0 = -10, z0 = -10, S = 20, d = new Float32Array(N * N);"],["const SH = 9.6, NEAR = 1, FAR = 80, TAN = 0.058;","const SH = 11.5, NEAR = 1, FAR = 80, TAN = 0.058;"],["{ n: o.flakes || 2400, col: 0xb7cbe0 }","{ n: o.flakes || 2800, col: 0xb7cbe0, box: { x0: -10, x1: 10, y0: -4, y1: 11, z0: -10, z1: 10 } }"],["c: c.map((v, q) => v * 0.7 + [1, 0.66, 0.36][q] * 0.3)","c: [0.28, 0.62, 1.0]"]],"tree.js":[["const TD = 64;","const TD = 28;"],["for (let i = 0; i < 96; i++) {","for (let i = 0; i < 32; i++) {"]],"hd/scene.js":[["for (let it = 0; it < 220; it++) {","const iterations = free.some(v => v !== 0) ? 220 : 0;\n  for (let it = 0; it < iterations; it++) {"]],"main.js":[["const VK = +(q.get(\"k\") || 0.6), YAW0 = (+(q.get(\"yaw\") ?? 25)) * Math.PI / 180, PITCH0 = +(q.get(\"pitch\") || 16), CY = +(q.get(\"cy\") || 2.85);","const fullViewK = () => Math.max(0.79, 9.15 / (aspect() >= 1024 / 960 ? 7.5 * aspect() : 8));\nconst VK = +(q.get(\"k\") || fullViewK()), YAW0 = (+(q.get(\"yaw\") ?? 12)) * Math.PI / 180, PITCH0 = +(q.get(\"pitch\") || 25), CY = +(q.get(\"cy\") || 2.40);"],["dof: +(q.get(\"dof\") ?? 1)","dof: +(q.get(\"dof\") ?? 0)"],["if (q.get(\"intro\") !== \"0\") playIntro();","if (q.get(\"intro\") === \"1\") playIntro();"],["spin: q.get(\"spin\") === null ? cfg.scene.spin : q.get(\"spin\") === \"1\"","spin: q.get(\"spin\") === \"1\""],["const hero = makeHero(world, { idx: 0, x: 1.22, z: 2.95, yaw: YAW0, look: cfg.people[0] }), hero2 = makeHero(world, { idx: 1, x: 1.56, z: 2.8, yaw: YAW0, look: cfg.people[1] });","const hero = makeHero(world, { idx: 0, x: -1.45, z: 3.55, yaw: YAW0, look: cfg.people[0] }), hero2 = makeHero(world, { idx: 1, x: -1.04, z: 3.4, yaw: YAW0, look: cfg.people[1] });"],["std: coarse ? [2.25, 1.6e6] : [1.5, 2.4e6]","std: coarse ? [1.75, 1.2e6] : [1.35, 1.8e6]"],["<button data-k=\"shot\" title=\"C\">📷 拍照</button>","<button data-k=\"wide\" title=\"完整雪岛\">全景</button><button data-k=\"treeView\" title=\"近看冰雪星云\">观树</button><button data-k=\"shot\" title=\"C\">📷 拍照</button>"],["const cv = renderer.domElement;\n  cv.style.touchAction","const cv = renderer.domElement;\n  let treeFocusMode = false;\n  const setComposition = (mode) => {\n    cam.spin = false; treeFocusMode = mode === \"tree\"; PAN.anchor = null; PAN.F = null;\n    if (mode === \"tree\") {\n      cam.want = cam.yaw; cam.wantP = cam.pitch;\n      const pr = cam.pitch * Math.PI / 180, c = Math.cos(pr), sn = Math.sin(pr);\n      const Rv = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];\n      const B = [Math.sin(cam.yaw) * c, sn, Math.cos(cam.yaw) * c];\n      const Uv = [B[1] * Rv[2] - B[2] * Rv[1], B[2] * Rv[0] - B[0] * Rv[2], B[0] * Rv[1] - B[1] * Rv[0]];\n      const tree = world.iceNebulaTree;\n      const focus = tree ? [tree.position.x, tree.position.y + 5.15 * tree.scale.y, tree.position.z] : [0, 3.25, -0.4];\n      const dot = (P, V) => P[0] * V[0] + (P[1] - CY) * V[1] + P[2] * V[2];\n      PAN.x = dot(focus, Rv); PAN.y = dot(focus, Uv);\n      ZK.want = aspect() < 0.9 ? 0.42 : 0.58;\n    } else {\n      cam.yaw = cam.want = YAW0; cam.pitch = cam.wantP = PITCH0;\n      PAN.x = PAN.y = 0; ZK.want = fullViewK();\n    }\n    drawHud();\n  };\n  env.on($(\"wide\"), \"click\", () => setComposition(\"wide\"));\n  env.on($(\"treeView\"), \"click\", () => setComposition(\"tree\"));\n  cv.style.touchAction"],[".xm-root .xm-bar{display:flex;gap:6px}",".xm-root .xm-bar{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-width:min(96vw,720px)}"],["const t0 = performance.now();\n  // 右边面板","root.dataset.winterVersion = \"wide-ice-v2\"; root.dataset.winterReady = \"loading\";\n  const t0 = performance.now();\n  // 右边面板"],["    draw(g, L, t);\n    window.HDV.frames","    draw(g, L, t);\n    if (root.dataset.winterReady !== \"true\") { root.dataset.winterReady = \"true\"; root.dataset.winterRenderer = renderer.getContext().isContextLost() ? \"lost\" : \"webgl\"; }\n    window.HDV.winterCamera = { zoom: ZK.k, zoomTarget: ZK.want, panX: PAN.x, panY: PAN.y, yaw: cam.yaw, pitch: cam.pitch };\n    window.HDV.frames"],["main().catch((e) => { console.error(e); say(\"出错：\" + (e && e.message || e)); });","main().catch((e) => { root.dataset.winterReady = \"error\"; root.dataset.winterError = String(e && e.message || e); console.error(e); say(\"出错：\" + (e && e.message || e)); });"],["const lead = couple.lead; if (lead.moving && ZK.k < 0.5 && !pinch && !PAN.drag) {","const lead = couple.lead; if (lead.moving && ZK.k < 0.5 && !pinch && !PAN.drag && !treeFocusMode) {"]],"fx.js":[["  vec3 c = mix(uHor, uMid, smoothstep(0., .5, y)); c = mix(c, uTop, smoothstep(.5, 1., y)); c *= 1. - uDark;","  vec3 c = mix(uHor, uMid, smoothstep(0., .5, y)); c = mix(c, uTop, smoothstep(.5, 1., y)); c *= 1. - uDark;\n  // Cinematic aurora curtains: layered, soft and slow; kept behind foreground snow.\n  float sx = fc.x / max(1., uRes.x);\n  float waveA = .70 + .075 * sin(sx * 5.2 + uTime * .075) + .018 * sin(sx * 17.0 - uTime * .045);\n  float waveB = .59 + .055 * sin(sx * 4.1 - uTime * .055 + 1.7);\n  float folds = .62 + .38 * sin(sx * 42.0 + 2.2 * sin(sx * 7.0 + uTime * .06) + uTime * .11);\n  float dA = (y - waveA) / .105; float dB = (y - waveB) / .075;\n  float curtainA = exp(-dA * dA) * folds;\n  float curtainB = exp(-dB * dB) * (.55 + .45 * sin(sx * 31.0 - uTime * .08));\n  float verticalFolds = pow(max(0., sin(sx * 29.0 + 2.1 * sin(sx * 6.0 + uTime * .055))), 3.0);\n  curtainA *= .48 + .52 * verticalFolds;\n  float auroraFade = smoothstep(.34, .54, y) * (1. - smoothstep(.88, .99, y));\n  vec3 auroraCyan = vec3(.075, .34, .58);\n  vec3 auroraViolet = vec3(.25, .105, .42);\n  vec3 aurora = mix(auroraCyan, auroraViolet, smoothstep(.18, .86, sx + .12 * sin(uTime * .04)));\n  c += aurora * (curtainA * .34 + curtainB * .18) * auroraFade * (1. - uDark);"]]}''')
# Reuse the deployed commit in the fallback URL so a cached, earlier
# castle that predates the illustrated village cannot intercept this trip.
release = os.environ.get("GITHUB_SHA", "")[:12]
castle_url = "./?v=" + release if release and all(c in "0123456789abcdef" for c in release) else "./"

# Keep the castle reachable from the village toolbar even if WebGL setup fails.
PAIRS["main.js"].extend([
    # Keep the real WebGL failure visible to the existing smoke test. Browsers
    # without a GL context can still visit the illustrated village.
    ('root.dataset.winterError = String(e && e.message || e);',
     'root.dataset.winterError = String(e && e.message || e); '
     'if (/creating WebGL context/i.test(root.dataset.winterError)) { '
     f'location.replace("{castle_url}#snow-village"); return; }}'),
    ('<div class="xm-bar">',
     '<div class="xm-bar"><a href="./" class="xm-castle">返回城堡</a>'),
    ('.xm-root button{',
     '.xm-root .xm-castle{text-decoration:none;display:inline-flex;align-items:center}\n'
     '.xm-root .xm-castle,.xm-root button{'),
    ('.xm-root button:hover{', '.xm-root .xm-castle:hover,.xm-root button:hover{'),
])

ROOT = Path("src/lib/demos/xmas")

# Replace the generated player's click handler. Loading and replaying the
# village should not request a video or cover the scene with an empty card.
music = ROOT / "love-music.js"
source = music.read_text(encoding="utf-8")
start = source.index("  let soundRequested = false;")
end = source.index("\n}", start)
source = source[:start] + '''  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "关闭";
  close.setAttribute("aria-label", "关闭播放器并停止音乐");
  card.querySelector(".xm-love-player-title").append(close);
  style.textContent += `
    .xm-root .xm-love-player[hidden]{display:none}
    .xm-root .xm-love-player-title{padding-right:62px;min-height:36px}
    .xm-root .xm-love-player-title button{position:absolute;top:6px;right:6px;min-height:34px}
  `;
  function setPlaying(play) {
    card.hidden = frame.hidden = !play;
    if (play) frame.src = playerUrl(false);
    else frame.removeAttribute("src"); // Unload the embedded video, including its audio.
    button.textContent = play ? "♫ 关闭音乐" : "♫ 开启爱情音乐";
    button.classList.toggle("on", play);
    button.setAttribute("aria-expanded", String(play));
  }
  setPlaying(false);
  button.addEventListener("click", () => setPlaying(card.hidden));
  close.addEventListener("click", () => {
    setPlaying(false);
    button.focus({ preventScroll: true });
  });
  return { play: () => setPlaying(true) };''' + source[end:]
music.write_text(source, encoding="utf-8")

for name, edits in PAIRS.items():
    path = ROOT / name
    text = path.read_text(encoding="utf-8")
    for old, new in edits:
        n = text.count(old)
        if n != 1:
            raise SystemExit(f"{name}: expected one composition anchor, found {n}: {old[:100]}")
        text = text.replace(old, new, 1)
    path.write_text(text, encoding="utf-8")
print("Wide Ice Nebula composition applied.")

# npm runs this after Vite has emitted the village and its hashed assets.
package = Path("package.json")
manifest = json.loads(package.read_text(encoding="utf-8"))
manifest["scripts"]["postbuild"] = "python3 ../install-castle.py"
package.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
