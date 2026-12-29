"""Measure the loaded solve's clock with a freely falling, undamped square."""
import bpy, json, sys
from pathlib import Path

# The original file is never saved. Its settings, including the solver time
# scale and substep count, are measured on a new test object in a fresh scene.
assert bpy.app.background
src=bpy.context.scene
coat,=[o for o in src.objects if o.get('linked_coat')]
settings=coat.modifiers[0].settings
assert coat.modifiers[0].type=='CLOTH' and len(coat.data.vertices)==1176
fps=src.render.fps
assert src.render.fps_base==1 and fps==60
quality=settings.quality
scale=settings.time_scale
mass=settings.mass
gravity=tuple(src.gravity)
assert gravity[:2]==(0.,0.) and abs(gravity[2]+9.81)<1e-5
out=Path(bpy.data.filepath).with_suffix('.clock.json')
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.unit_settings.system='METRIC';s.unit_settings.scale_length=1
s.gravity=gravity;s.render.fps=fps;s.render.fps_base=1
s.frame_start=1;s.frame_end=fps+1
sq=bpy.data.meshes.new('Calibration')
sq.from_pydata([(-.1,-.1,0),(.1,-.1,0),(.1,.1,0),(-.1,.1,0)],[],[(0,1,2,3)])
sq.update()
o=bpy.data.objects.new('Drop',sq);s.collection.objects.link(o)
m=o.modifiers.new('Drop','CLOTH')
m.settings.air_damping=0;m.settings.mass=mass
m.settings.quality=quality;m.settings.time_scale=scale
distance=[]
for f in range(fps+1):
    s.frame_set(f+1)
    x=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    distance.append(-sum(v.co.z for v in x.data.vertices)/len(sq.vertices))
theory=[-gravity[2]*.5*(f/fps)**2 for f in range(fps+1)]
worst=max(abs(a-b) for a,b in zip(distance,theory))
res={'engine':bpy.app.version_string,'gravity':gravity,'fps':fps,'quality':quality,
     'timeScale':scale,'oneSecondDropM':distance[-1],'theoryM':theory[-1],
     'maxErrorM':worst}
print(res)
assert worst<.01
out.write_text(json.dumps(res,indent=2),encoding='utf8')
