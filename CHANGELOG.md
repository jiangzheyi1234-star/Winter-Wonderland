# Changelog

## 雪衣 · 袖口修订

- 自然站立时，灰呢大衣和杏白大衣的袖口遮住掌根，夹克保留较短的袖长。走动时袖口根据前臂朝向和屈肘程度回落，提包时仍露出握柄的手。
- 收窄针织内袖的边缘，柔化落在手背上的袖影，保持手腕接缝和手指骨骼位置。
- 增加袖口覆盖长度和手、针织、毛呢三层之间的穿插检查。

## 雪衣 · 手势修订

- 按外套宽度与肩膀位置计算垂手落点。双臂保留前后差，手掌随前臂放松，手指从食指到小指逐渐弯曲。
- 插袋一侧跟随袋口，另一侧避开衣摆。提包时降低双手和提手的位置，保留手指与包柄的接触。
- 新增垂手角度、手臂长度及可见手掌和骨骼对齐检查。手指和袖口碰撞测试覆盖自然站姿与插袋时的空手。

## 雪衣 · 站姿修订

- 装扮默认展示自然站姿。微笑和人像转身不再给试穿动作叠加歪头。插袋时放松两肩，提包抬腿时保留躯干的平衡动作。
- 双脚分别贴合湖岸斜坡。桌面装扮窗口根据右侧面板宽度校正相机角度，重新拍摄三张搭配图。
- 新增实机眼线、肩胯扭转、重心投影、鞋底接触和衣摆碰撞检查。

## 雪衣

- 新增湖畔装扮窗口，支持试穿、对照原搭配、收藏、确认和撤销，保留随身衣橱的即穿方式。
- 调整放松站姿的肩肘、袖口及插袋时的支撑侧。将 PositionBasedDynamics 的 XPBD 距离约束移植到插袋处的局部布面，让手腕、袋口与周围衣料共用一套形变。

## 初绒

- 将 VRoid Studio 旧版 Base_Female 的全身骨架和蒙皮权重接入原有雪景，沿用定制的脸、手和发束。步行、跳跃与展翼共用骨盆、胸颈和四肢关节。
- 调整站立重心、下巴与围巾间距及肘腕姿态。灰绒打底贴合腿部蒙皮，裤腿在转身时相互避让，宽松大衣给回摆的手留出空间。

## 风落

- 用 Blender Cloth 模拟发束和围巾，导出跑跳、急停和展翼的瞬态角度。游戏叠加实时风、转身与碰撞，支持低帧率、半速和动作中断。
- 展开滑翔翼时保留上一刻的跳跃或步态，顺序抬臂、转腕、打开翼梁。手臂和肩部围巾持续避让，后发从两翼之间垂下。练习模式新增「展翼」。
- 重新裁出大衣肩线、偏襟、肘褶和下摆。袖口随腕部调整，内衫贴合手腕。减弱呢料的蓝紫偏色，显露更短的裤边。

## 冬织

- 无风时长发沿肩背落下，围巾从搭肩处自由悬垂。跑跳和转身时，发束与巾尾分别响应空气阻力、惯性和身体遮挡。
- 重做落肩短大衣的偏襟、袖口和口袋，调整灰色连裤袜的织纹、黑色平底鞋的鞋楦、包边与蝴蝶结。区分袜面、皮革和亮面鞋头，接触阴影随脚移动。
- 在湖岸穿搭里增加「鞋袜」和「无风」，加入垂落、急停、无风碰撞和近景构图测试。

## 融雪

- 调整头身比例、颈部连接、肩髋高低与双脚落点，重画膝、胫骨和脚踝之间的轮廓。提包时根据包柄位置求解肘部，袖口上沿搭在前臂上。
- 调整大衣下摆、肩部和袖褶。抬腿时衣摆沿膝盖展开，腰侧往下垂。站立时放松手肘，走跑时让前臂稍晚跟上上臂。
- 在 Blender 里重排原地、行进和疾跑跳跃。落地后髋部先吸收冲击，随后躯干和手臂跟上。保留原有跳跃高度和关卡判定。
- 头发和围巾共用风向与人物运动输入，分别处理惯性、回落和身体避让。增加风场时序、帧率差异、围巾长度与弯曲检查。更新用于 Blender 和 FBX 预演的采样脚本。

## 雾灰

- 新增可旋转的穿搭机位。迎风姿势独立于行走和存档，可查看单脚支撑、双手握包和抬腿时的衣摆。24 秒内穿插小幅重心修正和六次呼吸，支撑脚固定。回望时视线先动，随后转头和微笑。支撑鞋的倾斜、踝高和落点根据湖岸雪面调整。
- 重建烟灰毛呢外套、藏青短裤、连脚打底裤与蝴蝶结平底鞋。细节模式加入纤维、细描边与边缘抗锯齿。
- 调整头身比例、肩线、站距和步态。肩髋反向摆动，头颈吸收起伏，跑动时手腕更及时地跟上对侧腿。
- 加入 15 关节手部蒙皮、指节动作和提带握持。补充实机的重心、摆臂、接地、衣物、指缝和握持测试，以及 Blender 全身与迎风工程的重建脚本。
- 修正导出 FBX 时的头部比例和肩部原点。导引发骨与实机发束使用相同的头部缩放。

## 新雪

- Blender 里分别编排原地跳、步跳和跑跳。三组动作各有 27 条曲线，控制下蹲、伸展、摆臂、抬腿、视线、眼睑和触地呼气。接地时间跟随实际高度。
- 慢走时在鞋跟落地前逐渐转移重心，减轻单帧下沉。调整疾跑摆腿、制动换脚和松开后立即转向的步序，减少支撑脚滑动和腿部超伸。急转时摆动脚绕开支撑靴，后脚离地后逐渐卸力。
- 调整运动期间的绘制间隔，使高刷新率屏幕更连贯地显示起跳、急停和发尾回摆。兼容渲染与减弱动态模式沿用原有间隔。
- 34 束长发按五段分别响应起落、转身和风。调整耳后、衣背、围巾边缘的发束避让。练习入口新增「看发梢」，支持慢放和手动打断。
- 补充表演时序、腿长、衣料与发束相交测试。保留 Blender 编排源、游戏网格烘焙与 Cascadeur 动作检查流程。

## 踏雪

- 空格和触控的短按能触发完整跳跃。站跳、步跳与跑跳都有压身、蹬伸、空中摆臂、伸腿和着地缓冲。连跳继承上一跳的受力状态。
- 根据足下高度和上层平台修正接地。侧面跟拍为头顶、靴底和下落留出画面空间。
- 发束按四组重量分段跟随头部转动、移动速度与风力，发根固定，发梢滞后。围巾、披肩与裙摆分别调整摆幅和落下时间。滑翔时围巾从手臂前方绕到翼下。
- 新增独立的 `?view=motion` 练习入口和 `--motion` 离线导出参数。增加控制器、实机、网格接触回归检查，附 Blender 逐帧烘焙脚本。

## 湖风

- Pages 的雪山远景改为分张预加载。三张图与加载脚本合计从 8,231,323 字节降到 863,565 字节。连接意外关闭时重试单张，保留已解码的另外两张。

- 调整耳后的卷发、刘海分缝和琥珀瞳的反光。按镜头焦距保留细发的宽度，低分辨率近景的发梢更连贯。
- 湖岸特写采用压缩远景的机位，调整真实冰面的反射、积雪、岸边柳丛与白桦枝条。退出特写后恢复探索视角。
- 模型导出直接记录各部件的三角面范围，围巾、披肩与发束分别检查。Blender 角色工程的第五台摄影机与网页横屏近景共用构图，动画场景逐帧检查近景对焦。
- 对照白桦湾的浅笑机位调整眼眶、眉梢、嘴角、耳轮和下颌弧线。眼睑随表情压低，侧脸保留唇线。
- 重新梳理发顶、耳后束发、长发的八束主卷和沿发束分开的细丝。各段沿自身弧线摆动，起跑时转往肩后。
- 调低围巾靠近下巴的部分，重做披肩折线、黄铜星夹的棱面和羊毛质感。加入近岸白桦、浅雪坡和冰面反光。景深单独采样远景，保留发梢的清晰度。
- `?view=portrait&scene=lake` 和离线开关 `--lake` 可直接看白桦湾的浅笑近景。轻点画面或按 P 叫出操作栏。近景期间暂停自动存档，退出时恢复原来的位置、朝向和镜头。

## 回眸

- 使用 [VRoid Project 旧版 CC0 女性基础模型](THIRD_PARTY_NOTICES.md) 的局部面网格和原始变形数据。重塑眼眶、下颌、嘴唇和耳朵，区分近景与探索时的网格密度。
- 为眼睛增加随视线移动的琥珀色虹膜和雪面反光。眉梢、眼睑、口型、脸颊和肩膀会配合抬眼、闭眼笑和垂眸。
- 为旅人设计侧分刘海、耳前碎发、迎风发束、黄铜星形发夹、酒红围巾与米白披肩。白桦湾近景朝向湖面和雪山，退出后恢复原来的机位。
- 增加可编辑的 Blender 角色导出与 `--portrait` 离线入口，并扩展面部网格、头发动态、转身与近景交互的回归检查。

## 风与雪

- 人物近景增加自然表演和六种可选神态。视线、左右眼睑、眉毛、下颌、唇形和红晕可以分别变化。支持数字键 1–7、触屏和带 `?view=portrait` 的入口。
- 前额、脸侧与背部以不同的引导曲线重建发束。发根贴近头皮，长发保持每段引导线长度，发梢随风、步态和转向延迟摆动。调整头发的暖光、肤色和近景构图。
- 实机与 Blender 使用同一套表情时序和三维动作，增加表情采样、形态键校验、键鼠及触屏近景测试。

## 星铃物语 · 雪晴

- 从白桦湾开始旅程。新增雪山环景、白桦、芦苇、系在岸边的木船和清晨的湖面倒影，调整冰宫、村镇、雪地、阴影和界面留白。
- 重做旅人与村民的比例、眉眼、发束和服饰，增加眨眼、风吹发丝、围巾和裙摆的跟随动作。
- 按脚掌着地点计算迈步与屈膝，衔接走跑、急停、转身、跳跃和上下冰阶。V 查看人物，J 打开侧面跟拍，P 隐藏界面。
- 新增步态、冰阶与浏览器检查，以及 Blender 编辑、渲染和实机录制脚本。构建仍支持原有书签与本地存档。

## 1.0.0 — 2026-12-07

- Rebuilt Winter Wonderland as an original, single-file interactive 3D snow globe.
- Added procedural tree branches, instanced needles, foliage particles, spiral fairy lights and glossy ornaments.
- Added transparent glass, miniature winter village, gifts, dynamic snowfall and star-dust wishes.
- Bundled Three.js r128 and Unreal Bloom modules inline for offline WebGL rendering.
- Added a Canvas fallback and touch-friendly camera controls.
- Replaced the upstream clone/build pipeline with a direct static GitHub Pages deployment.


## 1.1.0 — 2026-12-08

- Reduced final-pass Bloom, global exposure and night environment exposure to prevent highlight clipping.
- Softened the instanced LightTree core, glass shell, particle trails and wish burst while preserving its particle and trail counts.
- Reduced Santa's local fill lights so character details remain visible in the snowy scene.


## 1.2.0 — 2026-12-08

- Replaced the 1,000-instance LightTree with a native high-density particle canopy aligned to the original conical tree.
- Added 18,070 foliage points, 1,550 animated spiral lights, 1,250 ground sparks and 175 fireflies on desktop (21,045 points total); mobile uses a lighter 17,020-point profile.
- Kept the original textured tree mesh, baubles, star, garlands, snow village, Santa, reindeer, sleigh and interactions.
- Used GPU shader animation and a small number of point-cloud draw calls to keep the dense tree efficient.


## 1.3.0 — 2026-12-08

- Fixed particle visibility: the original foliage particles were mostly hidden behind the opaque tree canopy.
- Added a dedicated outer particle shell (7,000 desktop / 3,500 mobile) positioned just beyond the conical tree surface.
- Increased point size and contrast moderately, added more visible twinkle and a slow animated flow along the spiral lights.
- Increased the desktop composition to 28,045 points while keeping a 20,520-point mobile profile; Bloom settings remain restrained to avoid the previous overexposure.


## 1.4.0 — 2026-12-08

- Rebuilt the tree from the reference branch-whorl and volumetric needle-cloud distribution rather than a separate outer-shell approximation.
- Made the particle cloud the visible canopy by hiding the opaque host tree mesh and its broad glow layer; replaced the old tree bulb/fairy/wire layers with additive particle garlands and baubles.
- Added the reference-style star-core / halo / flare point shader, 6.25-turn particle garland, 148 coloured ornaments, 1,250 ground sparks and 175 fireflies on desktop.
- Kept the host snow, star, island, village, Santa, reindeer, sleigh, gifts, music and interactions. Desktop particle count is 21,193; touch profile is 15,268.
- Raised the host bloom slightly to 0.30 while keeping exposure restrained.


## 1.4.1 — 2026-12-08

- Fixed the missing-canopy failure mode by attaching the particle group during scene installation, before renderer compilation and the first animation frame.
- Removed the particle tree's dependency on the host intro timeline for its scale; the canopy now starts at its fitted world scale and remains visible.
- Added built-in Three.js PointsMaterial fallback layers for foliage and spiral lights, alongside the custom star-core GLSL shaders.
- Increased the foliage point scale for the host orthographic camera and exposed runtime diagnostics at `window.HDV.photonTree`.


## 1.5.0 — 2026-12-08

- Reshaped the physical spruce itself: replaced nine overlapping umbrella tiers with a continuous 128-segment conical canopy, retaining detailed needle texture, trunk, tree skirt and ornaments.
- Retained the physical canopy under the particle system; additive foliage and ornament particles render over it with depth testing disabled.
- Matched the particle-tree radius to the physical canopy and recalibrated point size for the host orthographic camera.
- Removed duplicate PointsMaterial fallback layers that doubled the same point geometry and muddied the visual appearance.
- Kept the snow globe, village, star, Santa, reindeer, sleigh, gifts and interactions.


## 1.5.1 — 2026-12-08

- Replaced the foliage and spiral-garland custom shader path with native Three.js PointsMaterial point sprites, preserving additive blending and depth-test-disabled overlay.
- Added explicit per-particle RGB colours for emerald foliage, mint highlights and warm-gold spiral lights.
- Added a sparse, larger sparkle subset so individual glints remain distinguishable from the foliage cloud.
- Added gentle opacity pulsing and subtle garland drift.
- Deferred the Bilibili iframe until the visitor explicitly enables music, keeping the initial 3D canvas unobstructed.


## 1.6.0 — 2026-12-08

- Replaced the conventional fir tree and reference-style particle overlay with an original Aurora Ice Nebula Tree.
- Added four particle layers, three cyan/blue/violet aurora ribbons, an ice spine, radial crystal branches, floating ice crystals and a six-armed snowflake energy core.
- Removed the original physical tree, tree glow, warm bulb/fairy/wire decorations and conventional top star from the active scene.
- Preserved the snow globe, village, Santa, reindeer, sleigh, gifts, music and wish interactions.
- Desktop particle target: 21,200; touch target: 12,700.


## 1.6.1 — 2026-12-08

- Increased aurora ribbon separation, width and contrast; each ribbon now uses a distinct spiral pitch.
- Enlarged floating ice crystals and the six-armed snowflake energy core so they remain legible at the scene camera distance.
- Added subtle crystal shimmer motion.


## 1.8.0 — 2026-12-09

- Rebalanced the Ice Nebula into fine haze, subtle branch structure, restrained sparkles and soft drifting star dust; softened the point-sprite texture and reduced crystal size/count.
- Added two low-opacity volumetric aura veils behind the canopy and three wider, softer aurora ribbons with slower breathing.
- Subdued the central ice spine and radial branch lines to remove the hard vertical wireframe appearance.
- Fixed the tree-view camera: it now pans to the actual tree center, with independent desktop/mobile close-up framing; the overview control restores the full-island composition.
- Expanded browser verification to wait for stable frames, verify the camera pan/zoom and capture centered tree close-ups on desktop and mobile.

## 1.9.0 — 2026-12-09

- Expanded the Ice Nebula to six distinct soft aurora filaments with different spiral pitches.
- Replaced the tall central aura veil with four overlapping, low-opacity nebula cloud banks to create a fuller canopy without enlarging individual particles.
- Increased fine haze density, reduced sharp sparkle dominance and softened the snowflake crown pulse.

## 1.9.1 — 2026-12-09

- Increased the Ice Nebula tree scale and canopy radius for stronger presence in the wide snow-island composition.
- Removed camera-facing aura sprites that looked like detached blobs; retained the six depth-tested ribbons and fine haze.
- Strengthened the cinematic sky aurora with soft vertical folds and stable Gaussian falloff, while preserving the dark starry night palette.


## 2.0.0 — 2026-12-09

- Replaced the six broad aurora ribbon meshes with a genuine volumetric photon canopy: tiered radial boughs, drooping branch tips and a shell-biased needle cloud.
- Replaced PointsMaterial discs with a custom GLSL Gaussian point shader: soft halo, bright core, rare diffraction flare and low-amplitude twinkle.
- Added a fine mist layer and two narrow dotted light trails; removed the hard central trunk tube and broad stacked ribbon silhouette.
- Increased the tree's actual radius/scale while reducing the desktop point budget to 22,800 and mobile to 12,960.
- Reduced crystal count/size and slowed all motion to retain a cinematic, non-flashing appearance.
- Visual references: simmszh/christmas_tree (geometry concept only; no code copied due absent project license) and danlex/particles (MIT-licensed shader/rendering reference).

## 2.0.1 — 2026-12-09

- Increased tree radius/scale and photon point size/energy while retaining Gaussian edges and the existing particle budget.
- Repositioned the two inner background firs to the island perimeter to stop them intersecting the transparent tree silhouette in the camera view.
- Adjusted close-up zoom to keep the entire crown and canopy in frame on desktop and mobile.

## 2.0.2 — 2026-12-09

- Corrected photon point sizing for the host's orthographic camera (2.4x screen-space point scale; 11px cap) instead of assuming a short perspective camera distance.
- Added paired needle-fan points along every bough and biased the cloud toward the outer canopy to make the tree silhouette and tiered branches read clearly.
- Increased the canopy radius slightly without increasing the particle count or draw-call count.


## 2.1.0 — 2026-12-09

- Added a dedicated hero-photon layer (700 desktop / 420 mobile) with larger, brighter but sparse photons on branch ridges and tips.
- Split fine mist, branch canopy, spiral streams and hero photons into independent shader materials with separate point scales.
- Rebuilt radial boughs as three-pronged fans with more lateral spread and clearer tier separation.
- Changed two regular dotted spirals into three slower, offset light streams.
- Balanced Gaussian core/halo energy to reduce noisy glitter while retaining visible photon glow.
- Updated verified point budgets to 23,500 desktop and 13,380 mobile.


## 2.1.1 — 2026-12-09

- Scaled branch sampling to the mobile foliage budget so three-pronged boughs cannot silently exceed the configured mobile particle count.
- Distributed remainder particles across the three light streams so mobile uses the full configured strand budget.
- Changed diagnostics to report actual generated buffer counts rather than configured targets.


## 2.1.2 — 2026-12-09

- Fixed the hero-photon generator to receive the seeded Gaussian sampler; this prevents fallback to the legacy tree and restores the new canopy on desktop and mobile.
