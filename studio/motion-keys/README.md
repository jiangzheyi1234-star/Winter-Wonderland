# 冬织跳跃的 Blender 动作曲线

此目录提供三组跳跃的动作源文件。Blender 4.5.18 LTS 用 60 帧/秒的时间轴编排关键姿势，游戏读取从真实 F 曲线采样生成的 `journey/leap.js`。游戏运行时只需要浏览器。

## 打开与修改

1. 打开随工程交付的动作曲线 `.blend`，按空格预览。场景中的简化人偶分别显示原地起跳、行进起跳、疾跑起跳的关节节奏。游戏角色的衣物、发丝和面部由游戏绘制。
2. 在大纲视图展开 `02 • EDIT ACTIONS HERE`，选择 `Leap.Stand`、`Leap.Stride` 或 `Leap.Sprint`。将鼠标移到视图区，按 `Shift F6` 打开曲线编辑器，按 `Home` 查看全部通道。
3. 先在帧 1、6、9、15、26、39、46、51、61、67 查看按键、压身、蹬伸、摆臂、滞空、伸腿、触地、吸收、回弹和回稳。三个动作的峰值有意错开。选择控制点，按 `G` 移动。三个人偶通过原生驱动表达式立即跟随，无需允许自动运行脚本。
4. 另存为 `leap-edit.blend`，保留动作、控制器与字段名称。执行下方导出命令，将手工修改带回游戏。

| 通道组 | 作用 |
| --- | --- |
| 01 Weight | `drop` 是身体相对碰撞体的下沉量，`sit` 是髋部后移，`lean` 是胸口前倾位移，`shift` 控制横向移重，`hip` 与 `twist` 控制髋肩反向扭转 |
| 02 / 03 | 前摆臂与后摆臂各有上臂后摆角、肘关节弯曲角、侧向张开与手腕滞后角 |
| 04 / 05 | 前腿与后腿各自的脚底抬升、前后位置及鞋尖俯角。前方为负 Z，向上为正 Y |
| 06 Timing | `blend` 控制手臂如何衔接步态，`drive` 带动衣摆，`tuck` 驱动腿部收拢与脚掌外展 |
| 07 Acting | `sight` 是眼睛的抬落，`chin` 是抬头角，`brace` 让眼睑稍收紧，`exhale` 控制承重后呼气时的口型 |
| 08 Guide only | 场内人偶的平地腾空高度参考，游戏以实地碰撞求解高度 |

距离使用米，角度使用弧度。控制器自定义属性 `push_seconds` 指从输入到蹬伸结束的时长，单位为秒。游戏将它与起步速度混合，并按相同的 1.32 米目标高度计算起跳速度。起跳时捕获前脚方向，落地前根据实际剩余时间对齐第 46 帧，坡地、屋顶和连续按跳由控制器处理。

## 从已编辑的工程导出

以下命令在仓库根目录运行。将 `blender` 换成本机 Blender 可执行文件路径，`leap-edit.blend` 换成手工另存的文件路径。

```sh
blender --background --factory-startup --disable-autoexec -t 3 --python-exit-code 1 leap-edit.blend --python studio/motion-keys/export.py -- journey/leap.js
blender --background --factory-startup --disable-autoexec -t 3 --python-exit-code 1 leap-edit.blend --python studio/motion-keys/verify.py -- journey/leap.js
node test/jump.cjs
node test/leap-acting.cjs
node test/gait.cjs
node test/reach.cjs
node test/scarf.cjs --all
node test/scarf.cjs --all --calm
node test/gravity-hair.cjs
node test/scarf-gravity.cjs --all
node test/clearance.cjs --modes jump,leap,turnJump --samples 80 --strict
```

`export.py` 对 3 组动作各 27 个通道调用 `FCurve.evaluate`，以每秒 120 次、每通道 133 个数值导出，精度为 0.0001。导出的动作随 `playback.js` 一起写入游戏脚本。浏览器按运行帧率插值。`verify.py` 会检查原生驱动、比较导出字节，并临时移动站跳的上臂关键帧，检查手腕与导出结果是否真的跟随。验证不回写工程。

## 用原始关键帧重建

`score.py` 保存三套初始设计。`build.py` 用这些控制点创建可编辑的 Blender 动作、姿态人偶和镜头，再从该工程导出脚本。手工修改过的工程直接使用上一节的命令导出即可。重建时请使用新的工程文件名，以保留现有编辑。

```sh
blender --background --factory-startup --disable-autoexec -t 3 --python-exit-code 1 --python studio/motion-keys/build.py -- leap-study.blend journey/leap.js
```
