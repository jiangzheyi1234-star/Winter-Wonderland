# 星铃物语 · 雪晴

和雪铃狐从白桦湾出发，穿过冰湖上的晨光。向西北沿尖塔的倒影走，可以抵达星霜城。按 **G** 则能直接回到铃风镇。

这是 [Winter Wonderland](https://github.com/jiangzheyi1234-star/Winter-Wonderland/tree/6414f9aec2257f385a32134f7f4ad6c8462c6b58) 的本地改版。角色、建筑和近景均为实时三维模型。三张原创远山绘景由内置图像生成工具生成，原图、提示词及封装方法见 [绘景记录](studio/paintings/PROMPTS.md)。

## 从这三个视角开始

- **V** 贴近旅人。拖动到侧面，观察脸部线条、眨眼、碎发和发束。再按 V 或移动回到探索视角。
- **J** 切到侧面跟拍。在湖边按住 **W** 前行，按住 **Shift** 加速，松开 Shift 放慢，再松开 W 收步。再次按 J 退出跟拍。
- **P** 隐藏界面。可以继续移动和转动镜头，按 P 或轻点空白处恢复。进入村庄后，走到居民身旁按 **E**，镜头会切向说话的人。

## 游玩

在支持 WebGL 2 的 Chrome 或 Edge 中打开 `星铃物语-雪晴.html` 即可离线游玩。如果拿到的是源码，按下方方法生成单文件，或直接打开源码中的 `index.html`，保持它与 `journey` 文件夹相邻。首次进入从白桦湾开始，已有存档则恢复上次位置。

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
python install-castle.py
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

第一个命令生成 `Starbell.html`，也接受其他输出文件名。第二个命令生成 `dist/`，包含带内容版本号的资源和旧书签的跳转页面。第三个命令启动本地预览，访问 [本地游戏](http://127.0.0.1:8000/)。本地构建不会发布到网络。仓库内保留了原有 GitHub Pages 工作流。

## 回归检查

Node.js 22 或以上可运行下列检查。场景测试覆盖地形和互动，步态测试覆盖受力脚、急转、刹停、斜坡和跳跃，服装测试检测袖子与披肩三角面的实际相交，冰阶测试包含中途多次停走。

```sh
node test/field.cjs
node test/gait.cjs
node test/cape.cjs --all
node test/treads.cjs
```

浏览器检查另需 Playwright。在运行上述本地预览的同时，另开一个 PowerShell 窗口执行以下命令。示例使用本机 Chrome。

```powershell
npm install --no-save --no-package-lock playwright@1.58.2
$env:WINTER_BASE_URL = 'http://127.0.0.1:8000/'
$env:WINTER_CHROME = '1'
node verify-winter-scene.cjs
```

截图位于 `winter-visual-report/`。检查包括桌面、模拟手机与强制兼容渲染。若要改用 Playwright 自带的 Chromium，可先执行 `npx playwright install chromium` 并清除 `WINTER_CHROME` 环境变量。

## 美术与动作

- `journey/traveler.js` 构造人物、表情图集、头发、披肩与围巾。`footwork.js` 计算迈步、着地、脚掌翻转和重心转移。`treads.js` 处理冰阶。
- `journey/control.js` 管理移动、镜头避障和对话机位。`game.js` 连接键鼠、触屏、相机与界面。
- `journey/sky.js` 拼接雪山远景，`render.js` 负责面部、雪地、景深、阴影和冰面反射。`shore.js` 是 Blender 导出的白桦湾近景。
- [Blender 场景、动作与影片制作](studio/README.md) 说明如何编辑和重新导出。工具脚本位于 `studio/`，游戏运行时无需安装 Blender。

授权信息见 [LICENSE](LICENSE) 和 [历史素材与工具说明](THIRD_PARTY_NOTICES.md)。
