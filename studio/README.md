# 白桦湾的机位与动画

## 风落的形体与动作

- [发束与围巾的物理实验](physics/README.md) 采用 Blender Cloth 离线模拟，导出跑跳、急停与展翼时的角度变化。

- [迎风提包](posed/README.md) 从实时角色取出单脚站姿，分开检查衣摆、手指和包带。

- [跳跃曲线](motion-keys/README.md) 用 Blender 编辑原地、行进和疾跑跳跃，导出给网页实时播放的动作数据。
- [实机模型逐帧检查](jump/README.md) 用 Blender 检查完整角色的姿势、衣物和发梢轨迹。
- [Cascadeur 工程和 FBX](previs/README.md) 提供人形代理和带 45 根发骨的简化模型。修改动作后需单独处理回传，下文中的旧版模型与镜头可按需要重建。

## 湖风的可编辑角色

用 Blender 4.5 LTS 打开 `湖风-女主模型.blend`。在「01 表情」的物体数据属性中，把一个形态键设为 1 就能预览该神态，归零回到自然。左右闭眼可独立调整。眼睛、嘴唇与肤色的贴图已经内嵌。一般神态单独使用，左右闭眼可以合用。选「02 发束」调整拂风或回落，围巾跟随。按 F12 渲染。可切换近景、全身、侧颜、背面与回望五台摄影机。

选「05 回望」并将输出尺寸改为 1920 × 1080，设「浅笑」为 1，可查看白桦湾近景的取景范围。单体使用摄影棚背景，完整的湖畔环境在动画场景里。

此工程保留静态站姿，面部和风姿都可编辑。完整走跑在游戏与下文的场景工程中。身体没有通用人形骨架。

从项目根目录重建时，使用 Python 3.10 或以上与 NumPy 编译面部网格。已附从 CC0 基础模型提取的数值文件 `studio/rig/base.npz`，无需联网。若需要从原始文件提取，可在第一条命令后附加 `--vrm` 和文件路径。编译器会检查原始文件的 SHA-256 和授权元数据。来源见 [授权说明](../THIRD_PARTY_NOTICES.md)。

```powershell
python studio/rig/sculpt.py
$env:WINTER_CHROME = '1'
node studio/rig/avatar.cjs
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python studio/rig/avatar.py
```

需要在本机安装 Node.js、Playwright、Chrome 和 Blender。角色文件默认生成在 `studio/build/avatar/Traveler.blend`。生成器重新打开工程，逐一检查形态键、贴图和闭眼状态。完整机位与场景的重建方法见下文。

## 直接编辑交付的 Blender 文件

使用 Blender 4.5 LTS 打开 `湖风-动画场景.blend`。贴图已经打包。工程按米建模，旅人起点为原点，正 Y 朝向湖面，正 Z 朝上。初次打开为轻量的实体视图，按 **F12** 可以查看材质、冰面反射、眼神与景深。打开工程和渲染都无需运行内置脚本。

选中默认 01 号机位，按空格预览。影片共 264 帧，24 帧每秒。时间轴上的标记可直接跳到关键动作。

| 帧 | 镜头或动作 |
| --- | --- |
| 1–54 | 湖畔全景，镜头缓慢推向冰宫 |
| 55–97 | 近景，旅人抬眼、回望、闭眼笑，再睁开双眼。镜头向双眼推进，焦距和焦点分别打键 |
| 98–106 | 侧面全身，预备起步 |
| 107–178 | 旅人和雪铃狐并行 |
| 179–236 | 提速奔跑，再放慢脚步 |
| 237–264 | 放下支撑脚，收步站稳 |

在集合 **90** 中选中另一台摄影机，按 Ctrl 加数字小键盘 0 可切换。02 到 06 号提供木船、白桦、人物、侧面和湖面机位。切回 01 号使用剪辑过的完整镜头。工程里还有一份中文说明，位于文本编辑器的「00 阅读说明」。

- **01–03** 是原生的岸边模型，包含白桦、芦苇、积雪和木船。修改前建议另存一份工程。要同步网页，手动运行工程中的 `export_shore.py`，将工程旁生成的 `shore.js` 覆盖到源码 `journey/`，再构建游戏。如果移动了树干、船体或雪堆，还要核对 `journey/icegarden.js` 中的碰撞与地形。
- **04** 包含旅人和雪铃狐。父物体的关键帧控制路径，网格形态键保存实际游戏的姿势。眼睑、视线、唇形和泛红由面部材质驱动。调整表情节奏可编辑 `studio/performance.cjs` 或 Blender 材质中的 `Portrait Tile` 关键帧，调整发型可编辑 `journey/locks.js`。修改步幅、手臂或服装联动时，从 `journey/footwork.js` 和 `journey/traveler.js` 着手，再重新采样姿势。
- **05–09** 是导入的场景网格，**10** 是远山天球。这些集合和角色的 Blender 内修改用于美术及影片，网页不会自动读取这些更改。

## 从源码重建

在源码根目录执行。制作时使用 Blender 4.5.18 LTS、Node.js、Python 3、Playwright 和 Chrome。下例假设 `blender` 可从命令行启动。运行前请保存自行修改的 `journey/shore.js` 和 `studio/build/` 中的工程。

```powershell
npm install --no-save --no-package-lock playwright@1.58.2
$env:WINTER_CHROME = '1'
python studio/pack_sky.py
blender --background --factory-startup --python-exit-code 1 --python studio/shore.py
node studio/stage.cjs
node studio/paint.cjs
blender --background --factory-startup --python-exit-code 1 --python studio/film_scene.py
blender --background studio/build/AfterSnow.blend --python-exit-code 1 --python studio/check_scene.py
```

1. `pack_sky.py` 用 [三张原图](paintings/PROMPTS.md) 重建 `journey/horizon.js`。游戏已附封装好的文件。
2. `shore.py` 重建 `studio/build/shore.blend` 与 `journey/shore.js`。从现有 Blender 工程手动导出岸边时，可省略这一步并用自定义的岸边工程替代 `shore.blend`。
3. `stage.cjs` 采样游戏中的城镇、树木、宫殿和角色三角网格。跑步动作按每秒 120 次的模拟频率计算，走跑段每两帧采样一次，形态键在相邻采样之间插值。`paint.cjs` 从网页提取 6144 × 804 的远山天球和 6144 × 6144 的表情图集。图集有 36 格，每格 1024 × 1024，边缘预留 4 像素防止串色。近景使用 25 个表情采样，快速闭眼和睁眼时逐帧采样。
4. `film_scene.py` 生成可独立打开的 `studio/build/AfterSnow.blend`。`check_scene.py` 重新打开工程，核查内嵌图片、镜头、姿态、角色间距和路径连续性。

## 用 Cycles 渲染 11 秒短片

渲染默认使用 CPU 和 Open Image Denoise。支持 OptiX 的 NVIDIA 显卡可设置 `$env:STAR_DEVICE = 'OPTIX'`。也可以设置 `CUDA`。本次导出的 11 秒版同时使用 `$env:STAR_DEVICE = 'OPTIX'` 和 `$env:STAR_DENOISER = 'OPTIX'`，编码时加 `--neutral` 保留工程中的着色。下列示例使用 16 采样和降噪，以 1920 × 1080 渲染，FFmpeg 输出无声 H.264 视频。

```powershell
$env:STAR_SAMPLES = '16'
$env:STAR_FRAMES = 'studio/build/cycles'
blender --background studio/build/AfterSnow.blend -t 4 --python-exit-code 1 --python studio/render.py
python studio/encode.py blender AfterSnow.mp4
```

合成时用 FFmpeg 的曲线保留淡暖色的天光与肤色，并给深色倒影添一点蓝。加上 `--neutral` 可输出未调色的版本。若 FFmpeg 未加入系统路径，可通过 `--ffmpeg` 提供可执行文件路径。使用自定义帧目录时，编码命令加上 `--frames` 和目录路径。

渲染脚本支持断点续渲，会跳过输出目录中已有的完整大图。更改过场景时，给 `STAR_FRAMES` 指定新目录。只想重渲几帧，可设置 `$env:STAR_KEYS = '1,55,98,194'`。恢复全片之前执行 `Remove-Item Env:STAR_KEYS`。

## 重新录制 40 秒实机预览

```powershell
python export-offline.py
$env:WINTER_CHROME = '1'
node studio/capture.cjs movie Starbell.html
python studio/encode.py game Starbell.mp4
```

录制使用独立浏览器环境，锁定时间步长、起点和随机种子。实机视频隐藏操作界面，分镜采用预设镜头路径，人物近景保留 10 秒自然表演，侧面行走与冰阶使用游戏内的 J 和 T 机位。各段动作、衣物、光影和反射来自游戏。帧号、镜头和移动数据保存在 `studio/build/movie/shotlist.json`。视频的 24 帧每秒是成片格式，实际游玩帧率随设备变化。

实机使用 WebGL 2 的分段着色和屏幕空间效果，Blender 使用 Cycles 材质与摄影机景深，两段视频的反光、肤色和雪地色调会略有区别。
