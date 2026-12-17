# 冰雪奇境 · Winter Wonderland

[进入极光王国](https://jiangzheyi1234-star.github.io/Winter-Wonderland/) · [童话绘本](https://jiangzheyi1234-star.github.io/Winter-Wonderland/storybook.html) · [圣诞雪村旧版](https://jiangzheyi1234-star.github.io/Winter-Wonderland/village.html)

首页是一个能步行、飞行和建造的第一人称冰雪世界。沿极光长桥直行，穿过敞开的城门，在大厅左侧读信，沿右侧楼梯上露台敲钟。转身去雪村找圣诞树，也可以从西侧湖岸走进藏有晶石的山洞。所有地点共用一张地图。

| 操作 | 电脑 |
| --- | --- |
| 走动、疾跑、跳跃 | WASD、Shift、空格 |
| 环视 | 拖动或方向键。L 锁定鼠标，Esc 释放，P 全屏（浏览器支持时） |
| 飞行 | F 开关，空格升高，C 降低 |
| 搭建 | 数字 2 至 8 或滚轮选材料，B 打开材料库，中键拾取同款材料。用准星对准 8 格内的表面，左键拆除，右键放置，Z 撤销 |
| 施法 | 数字 1 选法杖，左键放出冰花，右键种下发光冰晶 |
| 互动与导航 | E 互动，M 标记方向，R 回桥头，N 音乐，H 帮助 |

手机左侧摇杆移动，滑动画面环视，点羽翼开启飞行。物品栏最右侧打开材料库，点星星施法或放置方块。碎块按钮可拆除，回转箭头可撤销。

世界有 181 × 185 格，纵向从 −5 到 72。地基固定，其余方块可改造。建筑改动保存在当前浏览器的 localStorage，撤销记录只保留在本次游戏中。没有服务器同步。星光许愿台不保存愿望。

## Realm implementation

The original voxel engine in `realm/` generates terrain, a village, a palace and a raised bridge on one grid. It builds 16³ chunks with ambient occlusion and two light fields. WebGL 2 draws instanced faces. A Canvas 2D software rasterizer shares the same mesh, camera and collision system when WebGL is unavailable. All game assets and music are local.

Run `node realm-smoke.cjs` to check movement, interaction range, saved edits and undo. For a quick local preview from the repository root, run the following with Python 3.

```sh
mkdir -p example/dist
echo '<a href="./">Return</a>' > example/dist/index.html
(cd example && python3 ../install-castle.py)
python3 -m http.server 8000 --directory example/dist
```

Use a clean example directory. This preview substitutes a stub for the original Vite village. The full Pages build uses the upstream village. The installer preserves its compiled page at `village.html`, installs the previous illustrated experience at `storybook.html` and publishes `realm/index.html` as the root. The repository's legacy root HTML is unused. The deployment tests check all three pages on desktop and mobile, including the fallback renderer.

## 童话绘本旧版

在极光冰桥上按住鼠标拖动，或用手指在屏幕上划过，沿途会长出冰晶。点亮着金光的城门，走进水晶舞厅。轻触舞池里的恋人，光蝶会在他们身旁画出一颗心。登上星台，轻点夜空召唤流星，或把愿望写进星灯。

- **奇境地图**连接冰桥、舞厅、星台和原来的双人雪村。可从村庄工具栏返回城堡。
- **给小张的信**保留了原来藏在礼物里的那封信。相机能将当前画面保存为带题字的明信片。
- **音乐**默认关闭。三个城堡场景共用一首原创圆舞曲，各自有不同的速度与配器。按 M 开关音乐，按 C 拍照，空格施法，Esc 关闭对话框或退回上一景。
- **隐私** 仅在本机浏览器保存最近一次放飞的心愿。不会把愿望上传、写入链接或印在明信片上。在共用设备上，使用同一浏览器的人可以看到这条心愿。

## Castle implementation

The castle is an illustrated journey with locally bundled artwork, procedural Canvas 2D effects and Web Audio. Its first frame is a responsive HTML picture, independent of WebGL. The dance scene uses a posed character illustration with animated butterflies and light trails. The free-roaming 3D characters still live in the original village. If WebGL context creation fails, the village opens in picture-book mode. The gifts beneath the tree still reveal the same letter.

## Original 3D village and development history

A customized edition of the original interactive Christmas Snow Globe. This project deliberately preserves the original 3D winter village, the two walking characters, their animations, and their relationship interactions.

**Live village** · https://jiangzheyi1234-star.github.io/Winter-Wonderland/village.html

## What is preserved from the original scene

- Two fully animated 3D characters with their original clothing, walk cycles, footprints, breath and idle gestures
- Original character interactions: hand-holding, hugging, watching the tree together, dancing, and independent wandering
- Original snowy island, village houses, forest, lanterns, sled, reflective ice, gift targets and gift-opening interactions
- Continuous conical spruce canopy with detailed needle texture, 96 patterned baubles, icicles, candy canes, pinecones, bows, bells, gingerbread ornaments, snowflakes, 200+ colored bulbs and 300 fairy lights; additional snow on the branches and 18 icy-blue glass baubles
- An original low-poly cartoon Santa stands directly on the snow beside a red-and-gold sleigh; two cartoon reindeer stand harnessed in front, with a softly glowing Rudolph nose
- Santa waves and bobs; reindeer nod and step; the sleigh gently rocks; its three gifts bounce and open when tapped
- Tap Santa for a Christmas greeting, tap a reindeer for a bell-and-star surprise, tap the sleigh for a sparkle burst, or tap a sleigh gift to reveal a sweet message
- New ice-crystal clusters and cool moonlit fill lighting create an icy sapphire winter-kingdom atmosphere
- Original 13-second staged entrance animation: the island, tree, decorations, gifts, village details, characters and lights appear in sequence
- Original keyboard movement, mobile joystick, camera orbit/zoom, snow and scene controls

## Winter Wonderland customizations

- Default two-person autonomous stroll mode: both characters choose walkable destinations around the tree, pause and look toward the tree; keyboard/mobile joystick can still take over the lead character
- Tree dedication: **永远爱小张**
- Chinese greeting and romantic dedication are rendered on the tree-side neon sign
- The Santa / reindeer / sleigh set is built from original low-poly Three.js geometry; no external character model files are downloaded
- The physical spruce is reshaped from nine overlapping umbrella tiers into one continuous 128-segment conical canopy. The physical tree remains visible underneath the additive particle layer. Its place is taken by an independently implemented Three.js particle tree using the reference branch-whorl and needle-cloud distribution, additive star-core shaders, a 6.25-turn particle garland, coloured baubles and ground sparks. The particle group is attached during scene installation (before renderer compilation), and the canopy and spiral garland use native Three.js additive point sprites with per-particle emerald, mint and gold colours; a separate sparse sparkle layer adds larger glints. The Bilibili iframe is lazy-loaded after an explicit music action so it cannot obstruct initial scene rendering. Desktop: **21,193 particles** (18,070 foliage, 1,550 garland lights, 148 ornaments, 1,250 ground sparks and 175 fireflies). Touch devices: **15,268 particles** (12,570 foliage, 1,550 garland lights, 148 ornaments, 900 ground sparks and 100 fireflies). The host snow, star, island, village and character interactions remain in the original scene.
- Fairytale night-sky lighting, snowfall and optional slow camera rotation
- Settings panel folded initially to keep the scene unobstructed; reopen it with the **布置** button
- The optional entrance animation plays on demand

## Romantic Bilibili soundtrack

The project embeds the matching Bilibili video for Karencici — **爱你但说不出口**:

- Video: https://www.bilibili.com/video/BV1bS42197xd/
- Embedded player: https://player.bilibili.com/player.html?bvid=BV1bS42197xd

The original village loads the embedded player only on a music button click. Closing the player stops playback and unloads it. Audio depends on the browser and the video provider.

The tree dedication is **永远爱小张**.

The low-poly Santa set takes broad visual inspiration from the [Animated Low-Poly Santa's Sleigh with Reindeers reference](https://sketchfab.com/3d-models/animated-low-poly-santas-sleigh-with-reindeers-30382fc360644877927c647677150418). That Sketchfab model itself is not bundled or copied; the in-scene characters and props are original Three.js geometry.

## Gift surprise: a romantic letter

The first time a visitor clicks any gift beneath the Christmas tree, the gift keeps its original opening animation and a cream-and-gold letter unfolds above the scene. It contains the sweeter selected message:

> 给小张：你知道吗，你就是我收到过最好的礼物。和你在一起以后，连风都是甜的，连下雪的夜晚都像童话。如果圣诞老人真的会实现愿望，那我的愿望很简单：就是以后每一年，都能继续喜欢你、陪着你、爱着你。
>
> 永远爱小张。

The letter can be dismissed with its close button, by tapping the dark backdrop, or by pressing Escape. The other gift interactions and the original two-character scene remain intact.

## Controls

- Desktop: WASD / arrow keys to walk, Shift to run, drag to orbit, wheel to zoom
- Mobile: use the on-screen joystick to move the lead character; drag to rotate the camera; pinch to zoom
- The **布置** panel lets you change the two characters' appearance and choose hand-holding, hug, watching the tree, dancing or independent wandering
- The top controls replay the entrance, toggle rotation and open photo mode

## Build and deployment

GitHub Actions restores the upstream scene at a pinned source revision, applies the Winter Wonderland configuration and two-person stroll behavior, copies the self-contained low-poly Santa and high-density particle-tree modules, applies the continuous conical tree geometry patch, and runs the original Vite production build, and publishes `dist/` to GitHub Pages.

The scene source is pinned to:
- Upstream: https://github.com/talizen/christmas-snow-globe
- Revision: `6cdc31ad6b5934070ad3defa957cd719c46580c5`

To reproduce locally:

```bash
git clone https://github.com/talizen/christmas-snow-globe.git
cd christmas-snow-globe
npm ci
npm run dev
```

For the customized GitHub Pages build, see `.github/workflows/deploy.yml`.

## Credits and license

The original scene and its 3D character animation are by the authors of [talizen/christmas-snow-globe](https://github.com/talizen/christmas-snow-globe), licensed under MIT. This repository's customization workflow and documentation are also MIT-licensed. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).


## Aurora Ice Nebula Tree

The conventional fir tree is replaced by an original ice-blue and pale-violet nebula composition: a four-layer particle cloud, three translucent aurora ribbons, an ice spine, radial crystal branches, floating ice crystals and a six-armed snowflake energy core. Slow breathing and drifting motion replace rapid flashing. The original snow globe, village, Santa, reindeer, sleigh, gifts and wish interactions remain in the host scene.

Desktop particle target: 21,200 (12,000 nebula, 7,000 branch structure, 1,200 sparkles, 1,000 drifting motes). Touch profile: 12,700.


### Ice Nebula visibility pass

- Increased the three aurora ribbon widths and contrast, with different spiral pitches so cyan, blue and violet strands read as separate ribbons.
- Enlarged the floating ice crystals and the six-armed snowflake crown for clear visibility at the snow-globe camera distance.


### Cinematic nebula refinement (1.8)

- Rebalanced the nebula into fine low-opacity haze, restrained branch-structure points, sparse star glints and soft drifting dust; reduced the oversized crystal facets and rapid sparkle.
- Added two translucent volumetric aura veils behind the canopy and widened the aurora ribbons while lowering their peak opacity.
- Corrected the tree close-up camera to pan to the actual nebula-tree center. Mobile and desktop use separate close-up zooms; the full-island button resets the camera.
- The CI browser check now waits for stable frames, verifies the close-up pan/zoom, captures the centered tree and confirms the overview reset.

### Nebula volume pass

- Added six independent, softly masked aurora/nebula filaments with distinct helical pitches.
- Replaced one tall, thin aura with four overlapping low-opacity cloud banks to give the canopy a layered, volumetric silhouette.
- Increased fine haze density while reducing sharp crystal facets and star-glint dominance; particle breathing is slower and less contrasty.

### Cinematic framing pass

- Increased the nebula tree's physical footprint by scaling its complete particle/filament assembly, not just the camera zoom.
- Removed camera-facing aura blobs that read as soft circles in the sky; the tree now relies on depth-tested nebula filaments and the screen-space aurora shader.
- Refined the aurora shader into softer cyan/violet curtains with vertical folds and numerically stable Gaussian falloff.


## 2.0.0 — Photon Canopy Renderer

The previous wide mesh spirals have been replaced by a volumetric photon canopy:
- A tiered bough/whorl structure with drooping branch tips, filled by a shell-biased cloud of soft particles.
- A separate fine mist layer and two narrow dotted light trails instead of six broad ribbon meshes.
- A custom GLSL point shader with Gaussian falloff, a soft halo, rare diffraction flares and restrained twinkle.
- A smaller crown and fewer faceted crystals; no hard vertical trunk tube.
- Desktop profile: 22,800 points; touch profile: 12,960 points.

Visual references consulted: [simmszh/christmas_tree](https://github.com/simmszh/christmas_tree) for layered branch/needle-cloud composition (no source code copied; repository has no declared project license), and [danlex/particles](https://github.com/danlex/particles) for GPU-particle and soft-glow rendering concepts (MIT-licensed reference).

### Photon visibility / composition pass

- Increased the real tree footprint and the screen-space size/energy of soft photon points without adding more draw calls.
- Moved the two inner background firs out to the island's side perimeter so they no longer visually cut through the transparent photon canopy.
- Relaxed the tree close-up zoom (desktop 0.58 / mobile 0.42) so the snowflake crown and lower canopy stay in frame.

### Orthographic photon-size correction

The host scene uses an orthographic camera at a long fixed view distance. The previous perspective-style point-size attenuation made most photons render at roughly one pixel. The new pass raises the screen-space point scale, gives each radial bough a two-sided needle fan, biases fill particles toward the canopy shell, and strengthens the tiered outline without increasing the total particle budget.


## 2.1.0 — Multi-scale photon canopy

- Split the tree into independent fine-mist, bough, strand and hero-photon shader layers so point sizes match their visual roles.
- Added 700 desktop / 420 mobile hero photons, sparse larger light points placed on branch ridges and selected tips.
- Rebuilt each bough as a three-pronged fan with wider lateral spread to reveal tiered branch structure.
- Replaced two regular dotted spirals with three slower, offset light streams.
- Refined Gaussian core/halo balance to keep photon centers readable without turning the canopy into white haze.
- Desktop: 23,500 points; mobile: 13,380 points.
