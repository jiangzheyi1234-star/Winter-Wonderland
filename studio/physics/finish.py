"""Package the baked Cloth scenes with explanatory markers and a follow camera.
Run on the original Cloth.blend, after bends.cjs. Solver geometry stays intact.
"""
from pathlib import Path
import bpy, json

ROOT=Path(bpy.data.filepath).parent
TRACKS=json.loads((ROOT/'tracks.json').read_text(encoding='utf8'))
RESULT=json.loads((ROOT/'response.json').read_text(encoding='utf8'))
INFO=json.loads((ROOT/'response-summary.json').read_text(encoding='utf8'))
FPS=RESULT['fps']
bpy.context.preferences.filepaths.save_version=0

for sc in bpy.data.scenes:
    bpy.context.window.scene=sc
    name=sc['clip']
    sample=TRACKS['clips'][name]
    t=sample['event']+1
    for kind,tag,feature in {
        'jump':[('hair','发梢下落','low'),('scarf','巾尾上扬','high')],
        'stop':[('hair','接触衣背','low'),('scarf','巾尾前摆','low'),('scarf','回摆','rebound')],
        'flight':[('hair','相对风抬升','high')]}[name]:
        sc.timeline_markers.new(tag,frame=t+round(FPS*INFO[name][kind][feature]['offset_s']))
    sc.frame_set(t+{'stop':30,'jump':48,'flight':21}[name])
bpy.context.window.scene=next(s for s in bpy.data.scenes if s.get('clip')=='jump')
note=bpy.data.texts.new('00 · 阅读')
note.write("""风落    /    发束与围巾惯性实验
切换右上角场景可选急停、跑跳和展翼。空格播放，数字键盘 0 离开跟拍视图。
全片每秒 60 帧。第 55 帧起跑，第 199 帧分别为松开方向键、按下空格或按下 F。
棕色长条代表后脑中央一束头发，酒红色长条代表越过肩缝的围巾。金属夹下是 Cloth 自由区域。
两条各有 17 排顶点，固定首排。衣背是随动碰撞体。灰色头模和夹具仅用于辨认挂点。
实验台保留头肩局部运动，传递 54% 的前进位移与 37.5% 的升降位移，模拟背风和游戏夸张跳跃下的等效惯性。
原生缓存已内嵌。副本中解除烘焙即可调刚度、质量、阻力，再选择烘焙所有动态。
文本 response-summary.json 记录实测峰值。bends.json 是游戏使用的 30Hz 附加角度，单位为毫弧度。
""")
for item in ('response-summary.json','bends.json'):
    bpy.data.texts.new(item).write((ROOT/item).read_text(encoding='utf8'))
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'风落-发束与围巾.blend'),compress=True)
