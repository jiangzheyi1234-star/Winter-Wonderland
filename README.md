# 星铃物语 · 雪晴 | 雪衣

## 湖畔装扮

进入装扮后默认是「自然」。双脚随湖岸坡度落地，肩胯轻微反向转动。「插袋」会交叠脚踝，「提包」是单脚站立。三种姿态都保留眼神和呼吸变化。垂手时手腕随外套的宽度调整，掌心朝向腿侧。单手插袋时另一只手留在衣摆外，双手提包时手指合拢握住提手。

在雪景中按 **U**，或打开随身衣橱点「装扮」。也能直接打开 `index.html?view=dress`。桌面右侧和手机底部是同一个试穿窗口。

1. 选择一套搭配，或按外套、裤装、鞋履、围巾分别试穿。拖动人物可以环视，支持滚轮和双指缩放。
2. 点「插袋」观察手臂和羊毛的牵拉，点「提包」看重心变化，也能看背面、近景、鞋履。风的开关控制发梢和围巾。
3. 点「看原搭配」临时比较，再点「看试穿」继续。点爱心可单独收藏当前组合。「我的收藏」可以重穿或移除收藏。
4. 点「穿上这套」写入当前穿搭。返回或按 Esc 放弃试穿，收藏仍保留。衣橱原有的即穿模式不变。

试穿与收藏只保存在浏览器本地。离线文件的存储范围由浏览器决定，跨文件或跨设备可能不共享。原地按 U 试穿后回到原来的地点。运动练习可恢复镜头和半速设置，进入试衣间时正在播放的动作会停止。

```sh
python -B export-offline.py --dress dressing-room.html
node test/pocket.cjs --all --samples 2
node test/dressing.cjs
node test/eyeline.cjs
node test/stance.cjs --all
node test/relaxed-arms.cjs --samples 24
node test/cuffs.cjs --samples 15 --extra
node test/wool-sleeve.cjs --all
node test/hands.cjs --samples 64 --strict
node test/pose.cjs --strict --cycle 3
node test/outfit.cjs --modes front --arms --strict
```

浏览器检查需要 Playwright 和 Chrome。改动衣服或姿态后，用 `node studio/rig/plates.cjs` 从游戏里重新拍摄三张套装图。

本地打开 `index.html` 即可进入雪景。下方线上链接指向已发布版本，可能和本地版本不同。

[在白桦湾看她浅笑](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=portrait&scene=lake)　·　[开始旅程](https://jiangzheyi1234-star.github.io/Winter-Wonderland/)　·　[看她抬头望雪](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=portrait)

和雪铃狐从白桦湾出发，穿过冰湖上的晨光。向西北沿尖塔的倒影走，可以抵达星霜城。按 **G** 则能直接回到铃风镇。

角色、建筑和近景均为实时三维模型。三张原创远山绘景由内置图像生成工具生成，原图、提示词及封装方法见 [绘景记录](studio/paintings/PROMPTS.md)。

## 初绒 · 全身骨架

角色采用 VRoid Studio 旧版 **Base_Female** 的骨架、身体网格和蒙皮权重。原有步态、跳跃、展翼和试衣动作驱动同一组关节。试穿灰绒打底时，布面跟随腿部蒙皮。宽松衣裤按各自版型保留余量，围巾和发束继续使用原有的动态解算。脸部表情与手部细节仍由同一来源的定制模型绘制。

本版适配衣橱里的单品。新款仍需制作版型并标定接缝。构建方式、数据来源和验证命令见 [全身骨架说明](studio/rig/README.md) 和 [第三方许可](THIRD_PARTY_NOTICES.md)。

## 换装模式

[打开换装衣橱](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=wardrobe)　·　[插袋试穿](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=wardrobe&look=pocket)　·　[试跑、跳跃和展翼](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=motion)

进入换装模式，点一件单品即可试穿，其他部位保持原样。四个部位能自由搭出 **144 种组合**。试穿套装后还可以单独换裤子、鞋或围巾。

[焦糖奶油](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=wardrobe&style=cocoa)　·　[湖蓝学院](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=wardrobe&style=lake)　·　[灰呢酒红](https://jiangzheyi1234-star.github.io/Winter-Wonderland/?view=wardrobe&style=berry)

打开套装链接先预览。点套装名或任一单品即可保存。预览时直接退出会恢复自己的穿搭。

| 部位 | 款式 |
| --- | --- |
| 外套 | 灰呢偏襟、杏白双排、焦糖夹克 |
| 裤装 | 灰绒打底、靛蓝牛仔、卡其锥裤、奶油阔腿 |
| 鞋履 | 蝴蝶结鞋、栗棕乐福、奶白系带、切尔西靴 |
| 围巾 | 酒红、湖蓝、不戴 |

点「看鞋」时可以直接换鞋和裤子，比较鞋面和裤脚。拖动画面可环视，滚轮或双指缩放。点「全身」看整体比例。

在冒险中点右上角的衣架或按 **I**，可在原地换装。点「湖畔全身试穿」看正面，退出后回到原来的冒险地点。轻点面板外可收起衣橱。

### 试穿与画质

[灰呢偏襟的 Blender 工程说明](studio/wool/README.md)　·　[杏白双排的独立解算](studio/wool/oat/README.md)

全身穿搭里点「插袋」，或打开 `?view=outfit&look=pocket`。袖口、腕部和袋唇随两件大衣各自的袋口定位。拖动旋转时保留姿势。站姿里的手肘与掌指分时跟随重心，衣身侧面的阴影根据弯曲后的袖子位置计算。围巾下端沿风向轻微退捻。

在探索指南的画面精细度旁可检查版本名「冬笺」。自动模式会在持续卡顿时降低分辨率，恢复流畅后提高分辨率。反复卡顿会延后再次尝试。手动选择「高清」或「流畅」时保持所选模式。单文件和网站的渲染逻辑相同，网站用 WebP 远山图，单文件使用 PNG。

### 换装与动作

湖岸穿搭和动作练习左上角都有「衣橱」。进入冒险后可在菜单选择「换装模式」，换好衣服按「退出」返回原位置。灰呢偏襟与杏白双排使用不同的衣长、袖量、口袋、翻领和扣子布局，围巾可选酒红长款、湖蓝短款或不戴。选择自动存入 `starbell.wardrobe.1`，与冒险进度分开。旧存档保留原来的外套和围巾，裤装和鞋履默认沿用灰绒打底和蝴蝶结鞋。离线单文件的存储范围取决于浏览器，各文件可能各自记忆。

`journey/traveler.js` 中的 `snowWardrobe` 管理服装选项。添加相近版型时，可沿用肩部和手腕的定位、衣身分片、衣领以及袖口的接触约束。版型变化较大时，需要重新适配网格和动作。两款分别读取 `journey/wool-cache.js` 和 `journey/oat-cache.js`。两款大衣的低分辨率布料网格独立跟随同一组运动输入。切换大衣只选择当前帧的对应结果，保留速度和运动相位。长裤根据膝盖弯曲、两腿间距和脚踝姿态收放，牛仔和卡其有各自的裤型与织纹。四双鞋共用脚跟和前掌着地点，鞋面按款式单独建模。短夹克复用原有羊毛大衣的动态输入，改用独立的收口、领口和口袋轮廓。浏览器没有加载任意第三方衣服的接口。

### 换装时怎样处理交叠

- 每帧先算同一套身体动作和脚底接触点。裤管跟随髋、膝、踝，鞋面跟随脚掌滚动。阔腿裤用另一只脚的前掌和脚跟位置校正内侧裤脚，抬脚和转向时仍保留裤口余量。
- 每次换装时由 `resolveLayers` 根据款式确定哪些部位需要衔接。短夹克露出的腰部使用所选裤装的材质。围巾覆盖内领时省去内领。穿打底裤和短靴时，在靴口之内终止袜面，直接连接两侧边环。穿长裤和短靴时改用短靴筒并接在内折的裤口。
- 做新款时，要提供轮廓、材质和接缝。检查站立、插袋、抬腿、跑跳和极限转身，尤其是腰、袖、袜口与靴口。不同体型、任意外部服装文件的自动重拓扑不在当前支持范围内。

共用动作参考了 [Epic 模块化角色](https://dev.epicgames.com/documentation/unreal-engine/working-with-modular-characters-in-unreal-engine?lang=en-US)，覆盖和边界处理参考了 [Roblox 的分层服装指南](https://create.roblox.com/docs/avatar/layered-accessories/caging-best-practices)。靴内袜面的裁切参考了 [Character Creator 的内层网格隐藏](https://manual.reallusion.com/character-creator-4/Content/ENU/4.0/08_Cloth/How_to_Show_Hide_Inner_Meshes.htm)。游戏使用自己的 WebGL 网格和局部贴合规则。

为了减少站姿手腕的折角，内袖在接近腕骨前就开始转向。手掌的旋转和手指松紧随呼吸和重心微变，向步行及展翼过渡时淡出。提包继续用包柄位置反求肘腕，避免双手脱离提柄。

```powershell
node test/render-tier.cjs
node test/coat-switch.cjs
node test/quick-dress.cjs
node test/mix-and-match.cjs
node test/pocket.cjs --all --samples 2
node test/wardrobe-sweep.cjs --source . --detail both --fps 60,120 --strict
node test/pocket.cjs --samples 8
node test/pocket.cjs --flat
node test/wardrobe.cjs
$env:WINTER_COAT = "oat"
$env:WINTER_SCARF = "fjord"
node test/wool-contact.cjs --from 9 --self --samples 12 --fps 120 --strict --modes rest,portrait,carry,walk,run,turn,veer,dart,swerve,stop,reverse,jump,leap,turnJump,flight,deploy,cancel,reopen,vault
node test/outfit.cjs --arms --strict --samples 75 --fps 60
node test/pose.cjs --strict
node test/wool-sleeve.cjs
node test/scarf.cjs
Remove-Item Env:WINTER_COAT, Env:WINTER_SCARF
```

### 大衣的接触处理

[Blender 工程](studio/wool/README.md) 把衣身和两袖放在同一个布料系统中解算。游戏使用静立与七段动作的校正数据，按实时姿态计算衣身和双袖的惯性，再在胸廓坐标下处理三片接触。上臂和胸侧分担挤压，前臂沿衣身截面滑动，袖口相遇时向两边让位。门襟与袋唇随衣身变形。接触修正只作用于当前帧的几何形状，不改动骨架和动作时钟。

静止和低动态模式保留接触处理。袖山前九条网格带与肩窝搭接。以下测试对索引 9 起的自由区检查三角形穿透，固定区另计。离散采样无法保证任意两帧之间的连续碰撞。

```powershell
node test/wool-contact.cjs --from 9 --self --samples 12 --fps 120 --strict --modes rest,portrait,carry,walk,run,turn,veer,dart,swerve,stop,reverse,jump,leap,turnJump,flight,deploy,cancel,reopen,vault
node test/wool-pairs.cjs
node test/wool-sleeve.cjs
node test/wool-body.cjs
```

短大衣从落肩一直垂到大腿上部，偏襟与袖口保留面料厚度。站定时身体偏向支撑脚，另一只脚微微向前，肩线与胯线反向倾斜。三维服装由游戏按姿态实时生成。

「展翼」会按实际游戏顺序助跑、起跳、打开并收起滑翔翼。后发先向背部中央收拢，再沿内翼梁之间的空隙下落。三段惯性来自 [Blender 布料模拟](studio/physics/README.md)，运行时按游戏时间采样并叠加风场和身体接触。

先在穿搭机位看肩线、袖口和支撑腿，再到动作练习里看发梢和围巾。两者读取同一时刻的风向与人物速度，各自计算弯曲和回摆。转身时发根随头转动，发尾滞后。围巾经过肩部，在手臂抬起时向后让开。轻风下仍会有小幅摆动。游戏用受长度、重力和碰撞约束的近似算法控制这些动作。

## 湖岸穿搭

直接打开 `星铃物语-冬笺-穿搭.html`，或在本地网页地址后加 `?view=outfit`。默认从全身站姿开始。点「迎风」或使用 `?view=outfit&look=balance` 切换到提包姿势。这时，她向一侧倾身，用一只脚支撑，双手提包。呼吸时胸廓微微起伏，悬脚和下巴错开一点时间跟随重心变化。她从远处看回镜头，笑意加深，再移开视线看雪。鞋跟和前掌顺着湖边坡面着地。点「背侧」后切到「无风」，可查看发尾和巾尾静止后的垂向。再次切换可恢复湖风。开启减少动态效果时不显示风力开关。点「鞋袜」可转动镜头观察灰色连裤袜、鞋口和蝴蝶结。也可直接使用 `?view=outfit&look=shoes`。

拖动转动镜头，用滚轮或两指缩放。按 **P** 隐藏或恢复界面，触屏上点空白处可恢复。按 **Esc** 离开机位，或移动以回到探索。拍照时的地点、朝向和单脚姿势不写入冒险存档。黑色手提包仅出现在迎风姿势中。

- 烟灰色落肩外套用斜门襟、宽袖和弧形下摆叠在深藏青短裤外。炭灰打底裤延伸到脚背，搭配黑色蝴蝶结平底鞋与酒红围巾。
- 双手取自同一套 VRoid 基础网格。每只手用 15 个指节变换控制弯曲、张开和拇指对握，手腕边界跟随内袖。来源见 [模型说明](THIRD_PARTY_NOTICES.md)。
- 实机中的髋部、胸廓和头颈分别调整转角与起伏，头发与围巾各自跟随运动。可在 [Blender 迎风工程](studio/posed/README.md) 里分开查看肩、袖、手指、提带和包身。

## 冬笺动作练习

直接打开离线版 `星铃物语-冬笺-动作练习.html`，或在本地网页地址后加 `?view=motion`。这个入口独立于探索存档。上方的公开站链接指向已发布的版本。

- 点「跳跃」或按空格看一次站跳。点「跑跳」从湖面标记点开始一段助跑、起跳和急停。
- 点「展翼」从后面观察挂点、羽翼和围巾。可先点「半速」再选动作。
- 点「看发梢」切到后侧，观察跑动、转身和两次急停。手动移动或拖动镜头可打断演示。
- 点「半速」或按 **Z** 检查落地前伸脚、屈膝、发尾下落和回摆。按 **R** 回到标记点。
- 按 **W** 前进，按住 **Shift** 疾跑。按 **J** 切换侧面跟拍和自由视角。触屏可用左侧摇杆与右下角的跳跃键。
- 练习模式不读写冒险存档。使用普通入口继续旅程。系统开启「减少动态效果」时，发束的额外惯性和镜头跟随延迟会关闭。

[在 Blender 编辑跳跃](studio/motion-keys/README.md)　·　[检查实际网格与发梢](studio/jump/README.md)　·　[在 Cascadeur 检查骨架](studio/previs/README.md)

慢走时重心在前脚踩实之前就开始下降。疾跑收步先让前脚承重，后脚离地后再收回，突然反向时绕开支撑脚。起跳时根据速度混合三份 Blender 动作，空中按实际地形预计落点，驱动视线、头颈、双臂和双脚。着地后眼睑稍收、下巴回落再抬起，发梢和围巾分别回摆。

运动期间和收势后的 1.2 秒内，WebGL 会在高刷新率屏幕上更频繁地绘制角色。角色运动依旧按实际经过的时间推进。静止、低性能自动降级、减弱动态模式及兼容渲染保留原先的绘制间隔。

## 看人物与动作

白桦湾的直达链接打开时会隐藏操作栏。轻点画面或按 **P** 显示神态栏，选「自然」就能看见完整的表情变化。这个机位只用于本次近景，离开后会回到你原来的地点和朝向。

- **V** 贴近旅人。等一会儿，看她抬眼望雪、闭眼笑、垂眸，再看向你。拖到侧面能看到风拂起鬓发和长发。再按 V、Esc 或移动可回到探索视角。
- 近景中按 **1–7** 或点屏幕下方的图标选择神态。1 自然，2 浅笑，3 欢喜，4 惊叹，5 害羞，6 低落，7 专注。选「自然」恢复自动表演。系统开启「减少动态效果」时，可以手动切换。
- **J** 切到侧面跟拍。在湖边按住 **W** 前行，按住 **Shift** 加速，松开 Shift 放慢，再松开 W 收步。再次按 J 退出跟拍。
- **P** 隐藏界面。可以继续移动和转动镜头，按 P 或轻点空白处恢复。进入村庄后，走到居民身旁按 **E**，镜头会切向说话的人。

## 游玩

在支持 WebGL 2 的 Chrome 或 Edge 中打开 `星铃物语-冬笺-冒险.html` 即可离线游玩。按 V 进入人物近景，再按 V 或移动返回探索。如果拿到的是源码，按下方方法生成单文件，或直接打开源码中的 `index.html`，保持它与 `journey` 文件夹相邻。首次进入从白桦湾开始，已有存档则恢复上次位置。

| 操作 | 键盘与鼠标 |
| --- | --- |
| 行走、疾跑、跳跃 | W A S D、按住 Shift、空格 |
| 环视、缩放 | 拖动或方向键、滚轮 |
| 飞行、升降 | F 展翼或收翼，空格升高，C 下降 |
| 切换湾畔与村口 | G 在湾畔回村，从其他地点去湾畔。R 随时回村 |
| 互动、施法 | E 对话或拾取，Q 绽放冰花 |
| 冰阶 | T 唤起、暂停、继续或下阶 |
| 地图、图鉴、指南 | M、B、H |
| 音乐、退出当前视图 | N、Esc |

触屏用左摇杆行走，向外拉疾跑。滑动空白处转动镜头，两指捏合缩放。打开右上角的「探索指南」，能找到「人物近景」「侧面跟拍」「隐藏界面」及画面精细度。使用高清档观察头发与远山，移动吃力时可切换为流畅档。兼容渲染会简化材质、景深和水面反射。

### 旅途中的几件事

- 在铃风镇走近圣诞树下的红礼盒，点亮树顶星。雪风磨坊、桃花亭和月环遗迹还各有一份礼物。指南可以标记下一份。
- 找到精灵，跟它合奏或分享星莓。图鉴里能切换同行伙伴。收集三枚星铃后，去静夜峰找星夜龙，图鉴共八种精灵。
- 落地后按 T，让星鹿和雪灵引路。从村口开始自动登完 104 级冰阶约需 43 秒。中途可以停步、环视，用 W / S 自己走，或按 F 飞离。到达星月台后能沿原路下阶。
- 从正门走进星霜城，尽头的冰心祭台可以许愿。心愿只在当次放飞时显示。

存档保存在当前浏览器的 `localStorage` 中，沿用 `aurora.pals.journey.1`。本地文件和网站的存储空间可能不同。更换文件路径、浏览器或网址时，已有进度可能不会跟随。禁用本地存储仍可游玩，进度仅在本页有效。

## 生成游戏

以下命令从项目根目录运行。网页和单文件构建只需 Python 3，无需安装前端框架或下载外部模型。

```sh
python export-offline.py
python export-offline.py --portrait Portrait.html
python export-offline.py --lake 星铃物语-湖风.html
python export-offline.py --wardrobe 星铃物语-冬笺-换装.html
python export-offline.py --motion 星铃物语-冬笺-动作练习.html
python export-offline.py --outfit 星铃物语-冬笺-穿搭.html
python export-offline.py --pocket 星铃物语-冬笺-插袋.html
python install-castle.py
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

前三个命令分别导出探索视角、当前地点近景和白桦湾浅笑近景的单文件。接下来两条命令导出动作练习和湖岸穿搭。`install-castle.py` 生成 `dist/`，包含带内容版本号的资源和旧书签的跳转页面。最后一个命令启动本地预览，可打开 [探索视角](http://127.0.0.1:8000/)、[人物近景](http://127.0.0.1:8000/?view=portrait) 或 [湖岸浅笑](http://127.0.0.1:8000/?view=portrait&scene=lake)。本地构建不会发布到网络。仓库内保留了原有 GitHub Pages 工作流。

Pages 版用三张保留原分辨率的 WebP 预加载雪山远景。每张图独立缓存，单张中断时仅重试该图一次。离线单文件和 Blender 继续使用原始 PNG。修改远景后，先运行 `python studio/pack_sky.py`，再用支持 libwebp 的 FFmpeg 执行 `python studio/pack_sky.py --web`。仓库已有打包好的文件，常规构建不依赖 FFmpeg。

## 回归检查

Node.js 22 或以上可运行下列检查。表情和头发测试检查视线、眨眼、发束长度、弯曲角度与风中运动。场景测试覆盖地形和互动，步态测试覆盖受力脚、急转、刹停、斜坡和跳跃，服装测试检查袖口、衣摆、巾尾与发束的穿插、鞋底接地和双手握包间隙，冰阶测试包含中途多次停走。

`pose.cjs` 默认在湖畔斜坡上核对鞋底、衣摆和双手，`--flat` 切换到水平测试面。握持检查会逐指测量与提柄的间距，检查手指相互穿插和手部碰穿外套的情况。`bank.cjs` 在 24 秒动作中加入三档手提包重量，计算简化分段质点的地面作用点，并按三种鞋底可压缩厚度对照支撑范围。各项均为动画估算。

```sh
node test/pose.cjs --strict
node test/pose.cjs --strict --flat
node test/carry.cjs
node test/pose.cjs --strict --cycle 60
node test/bank.cjs --strict
node test/bank.cjs --strict --detail low
node test/balance.cjs --fps 120 --seconds 5 --require-motion --strict
node test/hands.cjs --samples 164 --fps 120 --strict
node test/outfit.cjs --samples 300 --fps 60 --arms --strict
node test/boots.cjs --all --dense --strict
node test/boots.cjs --all --grade .13 --strict
node test/acting.cjs
node test/leap-acting.cjs
node test/face.cjs
node test/locks.cjs
node test/hair-motion.cjs
node test/wind-hair.cjs
node test/wind-scarf.cjs --all
node test/clearance.cjs --samples 80 --fps 60 --strict
node test/clearance.cjs --modes jump,leap,turnJump,swerve,dart --samples 140 --fps 120 --acting auto --strict
node test/field.cjs
node test/gait.cjs
node test/jump.cjs
node test/reach.cjs --all
node test/cadence.cjs
node test/cape.cjs --all
node test/scarf.cjs --all
node test/scarf.cjs --all --calm
node test/gravity-hair.cjs
node test/glider-hair.cjs --all --fps 120
node test/scarf-deploy.cjs --all
node test/scarf-gravity.cjs --all
node test/treads.cjs
```

浏览器检查另需 Playwright。在运行上述本地预览的同时，另开一个 PowerShell 窗口执行以下命令。示例使用本机 Chrome。

```powershell
npm install --no-save --no-package-lock playwright@1.58.2
$env:WINTER_BASE_URL = 'http://127.0.0.1:8000/'
$env:WINTER_CHROME = '1'
node test/outfit-view.cjs
node test/portrait.cjs
node test/rehearsal.cjs
node test/sky.cjs
node verify-winter-scene.cjs
```

完整场景的截图位于 `winter-visual-report/`。检查包括桌面、模拟手机与强制兼容渲染。若要改用 Playwright 自带的 Chromium，可先执行 `npx playwright install chromium` 并清除 `WINTER_CHROME` 环境变量。

## 美术与动作

- `journey/rig.js` 来自 pixiv 旧版 VRoid Studio 的 CC0 女性基础模型。游戏使用重新雕刻的面部局部网格。详见 [来源与授权](THIRD_PARTY_NOTICES.md) 和 [角色工程](studio/README.md)。
- `journey/acting.js` 决定视线、眨眼、头部与肩膀的动作时序。`face.js` 驱动人脸、眼睑、角膜、眉毛与口腔，`features.js` 绘制虹膜、唇色、耳朵与泛红，`portrait-bar.js` 管理近景选择。
- `journey/traveler.js` 构造披肩、围巾和发夹。`locks.js` 以三维引导曲线控制刘海、鬓发和长发，网页与 Blender 共用。`footwork.js` 计算迈步、着地、脚掌翻转和重心转移。`treads.js` 处理冰阶。
- `journey/control.js` 管理移动、镜头避障和对话机位。`game.js` 连接键鼠、触屏、相机与界面。
- `journey/sky.js` 拼接雪山远景，`render.js` 负责面部、雪地、景深、阴影和冰面反射。`shore.js` 是 Blender 导出的白桦湾近景。
- [Blender 场景、动作与影片制作](studio/README.md) 说明如何编辑和重新导出。工具脚本位于 `studio/`，游戏运行时无需安装 Blender。

授权信息见 [LICENSE](LICENSE) 和 [历史素材与工具说明](THIRD_PARTY_NOTICES.md)。


## 网站构建和单文件的对照

在项目根目录运行以下命令。需要已安装的 Chrome 和项目测试使用的 Playwright。脚本在本机随机端口提供网站子目录，阻止外部请求，按同一时钟测正面、插袋、提包和背面。执行以下命令不会发布网站。

```powershell
python install-castle.py
python export-offline.py --outfit 星铃物语-冬笺-穿搭.html
node test/site-parity.cjs --native --repeat --out winter-visual-report/desktop
node test/site-parity.cjs --native --mobile --control --out winter-visual-report/phone
node test/site-parity.cjs --detail light --control --out winter-visual-report/software
```

`--repeat` 加入同一离线文件的重复渲染。 `--control` 只在测试服务器中将三张天幕替换为同源 PNG，并严格检查所有像素。桌面原生显卡两次绘制同一场景有时会出现单通道差 1 的像素，严格比较会报告失败。应同时查看 `results.json` 的 `mesh`、`camera`、`maximum` 和重复绘制结果。`--strict` 还要求原始 WebP 和 PNG 画面相同，正常的有损压缩也会导致此选项报错。
