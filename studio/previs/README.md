# 冬织 · 发束与跳跃动作代理

## 在 Cascadeur 里看动作

在空白的 60 帧场景中导入 `SnowJumpWind.fbx`，可同时观察原地跳和发梢回摆。如果时间轴从 0 起算，重点对照第 27 帧压身、第 49 帧最高点和第 74 帧落地缓冲。再打开 `SnowRunWind.fbx` 对照跑跳，动画保留约 9.94 米的向前位移。

| 用途 | T 姿 | 原地跳 | 持续跑跳 |
| --- | --- | --- | --- |
| 身体与发束，67 骨 | `SnowBindWind.fbx` | `SnowJumpWind.fbx` | `SnowRunWind.fbx` |
| 仅身体，22 骨 | `SnowBindFit.fbx` | `SnowJumpFit.fbx` | `SnowRunFit.fbx` |

切换动作时，在另存的副本里用 Animation 预设导入同一行的动作。冬织重新校准了发束的关节位置，请使用同版本绑定和动作。在 Cascadeur 中修改工程不会自动改动网页。网页使用 [Blender 导出的动作曲线](../motion-keys/README.md) 与实时发束求解。调整曲线后，按下文重新采样即可更新 FBX。

侧视图中可以在右侧展开 Armature，选中 Hips，按 T 将镜头对准骨盆，再滚动鼠标调整远近。可参考官方的 [视图控制](https://cascadeur.com/help/getting_started/main_controls)、[快速绑定说明](https://cascadeur.com/help/rigging/quick_rigging_tool)、[场景帧率设置](https://cascadeur.com/help/interface/scene_settings) 与 [从 Blender 导入](https://cascadeur.com/help/getting_started/import_fbxdae/import_from_blender)。

## 在 Blender 中检查发束

先打开 `SnowJumpWind.fbx` 看原地跳，或打开 `SnowRunWind.fbx` 看持续疾跑中的跳跃。两段都保留骨盆位移。需要静态 T 姿时用 `SnowBindWind.fbx`。同名 `.blend` 可以在 Blender 4.5 LTS 中编辑。

动作代理采用简化的蓝色服装和静态五官，便于观察关节。完整造型和逐帧表情可在[跳跃检查工程](../jump/README.md)中查看。Wind 版本可通过 `Head` 下的 `Hair` 骨链检查头部和头发的跟随。播放动画只需单个 FBX。所有动作都已烘焙到骨架，无需外部缓存、材质贴图、导出脚本或游戏运行时。冬织的表情、冬季外套、打底裤和平底鞋请在网页实机里观看。

| 动作节点 | 原地跳 | 持续跑跳 |
| --- | ---: | ---: |
| 按下跳跃 | 25 | 25 |
| 压身最低点 | 28 | 27 |
| 鞋底明显离地 | 30 | 29 |
| 骨盆最高点 | 50 | 49 |
| 首次落地 | 71 | 69 |
| 落地承重最低点 | 75 | 73 |
| 恢复 | 92 | 89 |

每秒 60 帧，共 133 个采样点，第一帧到末帧相隔 2.2 秒。表格按 Blender 第 1 帧起算。导入后如果软件从第 0 帧开始显示，请将表格帧号减 1。

## 发束层级

三份 Wind 文件共用一套绑定。以 `Hips` 为唯一根骨，保留 22 根原有身体骨和名称。14 条发链共有 45 根变形骨。每个顶点最多接受 4 根骨骼的权重。

| 骨链名称前缀 | 对应区域 | 链数 | 每链骨数 |
| --- | --- | ---: | ---: |
| `HairBang` | 额前刘海 | 3 | 2 |
| `HairEar` | 左右耳后碎发 | 2 | 3 |
| `HairSail` | 向外舒展的侧发 | 3 | 4 |
| `HairInner` | 后脑内层长发 | 3 | 3 |
| `HairOuter` | 后脑外层长发 | 3 | 4 |

游戏预热 60 步。每一步依次运行控制器、表情、头部姿态、发束与围巾的共享风场。采样器把头部变换、上身、双臂和骨盆的位置传给 `snowLocks`，使低头和侧倾时的重力方向与游戏一致，并保留抬肘、转身和落地时的衣物接触。再将三维控制点投到世界空间，逐帧核对头部缩放值（本版 0.77）。

发根固定在头骨。弯曲的发束长度保持不变，但跨过几个控制点的直线距离会变。为使两段动作共用一套骨架，采样器从原地跳和跑跳共 266 帧中求出各段的平均直线距离，作为耳侧及长发的固定骨长。发骨只记录旋转，邻近发束共用代表性骨链。前额的短刘海保留原始绑定长度。

## 预览与验证

- `-preview.png` 展示 T 姿三视图或七个动作节点。为便于观察，动作预览把各帧水平排开，第一张转到正面。
- `-hair.png` 展示压身、腾空、触地和后续回摆。取景跟随头骨位置。
- `-trace.csv` 记录每帧的骨盆世界坐标、鞋底最低点和支撑状态，长度单位为米。Wind 版本另含 14 个实际蒙皮发梢在头骨局部坐标中的位置。

六个 FBX 已在 Blender 4.5.18 LTS 的空白场景中重新导入。两段动作各 133 帧。Wind 发骨方向与实机采样段的最大偏差小于 0.0005°。按头部基点对齐后，原地跳的最大蒙皮发梢误差为 20.83 毫米（第 41 帧 `SailLow`），跑跳为 22.76 毫米（第 77 帧 `SailMid`）。`check.py` 逐帧核对头部比例，并要求发梢偏差低于 25 毫米、发骨方向偏差低于 0.01°。

支撑脚踝最大位置偏差小于 0.003 毫米。代理采用固定骨长，肘部和膝盖的位置与实机存在差异，实测最大偏差分别约为 45.88 和 31.16 毫米。衣物碰撞和手指细节请以实机为准。

## 从源码重建

在全新解压的源码中进入 `studio/previs`，将 `$blender` 改为 Blender 4.5 LTS 的实际路径。输出放在脚本所在目录。重做前先把已有输出移到别处，避免覆盖。`body.py` 遇到同名 FBX 会停止。

```powershell
node sample.cjs
$blender = 'blender'
& $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python body.py -- Jump
& $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python body.py -- Run
& $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python body-check.py
& $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python bake.py
& $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python check.py
foreach ($item in @('SnowBindWind', 'SnowJumpWind', 'SnowRunWind')) {
    & $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python preview.py -- $item
    if ($item -ne 'SnowBindWind') {
        & $blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python preview.py -- $item --hair
    }
}
```
