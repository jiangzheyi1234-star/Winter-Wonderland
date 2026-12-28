from pathlib import Path
from mathutils import Vector as V
from math import atan2,pi
import bpy,sys
folder=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=60
sc.world=bpy.data.worlds.new("Soft winter")
sc.world.color=(.56,.68,.86)
sc.render.engine='CYCLES'
sc.cycles.samples=3
sc.render.resolution_percentage=100
params=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['SnowJumpWind']
name=params[0]
assert name in ('SnowBindWind','SnowJumpWind','SnowRunWind')
bind='Bind' in name
close='--hair' in params and not bind
sc.render.resolution_x,sc.render.resolution_y=(1840,464) if close else (1344,562) if bind else (1470,603)
sc.cycles.samples=5 if close else 3
bpy.ops.import_scene.fbx(filepath=str(folder/(name+'.fbx')),anim_offset=0)
character,=[o for o in bpy.data.objects if o.type=='MESH']
skeleton,=[o for o in bpy.data.objects if o.type=='ARMATURE']
pos=V((6,-7,1.92)) if close else V((8,-4,1.75 if bind else 2.7))
target=V((0,0,1.43 if close else .966 if bind else 1.55))
lateral=V((-pos.y,pos.x,0)).normalized()
def add(name,mesh,location):
    ob=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(ob)
    ob.location=location
    ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
cam=add('camera',bpy.data.cameras.new('camera'),pos)
cam.data.type='ORTHO'
cam.data.ortho_scale=4.92 if close else 5.88 if bind else 9.3
sc.camera=cam
for loc in [V((4,-4,7)),V((-4,2,6))]:
    ob=add('Light',bpy.data.lights.new('Light','AREA'),loc)
    ob.data.energy=550;ob.data.size=5
if not close:bpy.ops.mesh.primitive_plane_add(size=135,location=(0,0,-.003))
times=[1,28,30,50,71,75,92]
if 'Run' in name:times=[21,27,29,49,69,73,89]
if close:times=[27,49,69,82] if 'Run' in name else [28,50,71,86]
if bind:times=[1,1,1]
for i,fr in enumerate(times):
    sc.frame_set(fr);bpy.context.view_layer.update()
    loc=skeleton.matrix_world@skeleton.pose.bones['Head' if close else 'Hips'].head
    if close:loc.z-=1.641
    else:loc.z=0
    mod=character.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh=bpy.data.meshes.new_from_object(mod)
    ob=bpy.data.objects.new(str(fr),mesh)
    sc.collection.objects.link(ob)
    ob.matrix_world=mod.matrix_world
    if bind or (i==0 and not close):
        ob.rotation_euler.z=atan2(8,4)-i*pi/2
        loc=ob.rotation_euler.to_matrix()@loc
    x=(i-1.5)*1.225-.16 if close else (i-1)*1.873 if bind else (i-3)*1.271
    ob.location=lateral*x-loc
    text=bpy.data.curves.new('Time','FONT')
    text.body='F %03d'%fr;text.align_x='CENTER';text.size=.106
    if close:text.size=.051
    if bind:text.body=['Front','Profile','Back'][i];text.size=.074
    ink=bpy.data.materials.new('Time');ink.diffuse_color=(.024,.06,.133,1)
    text.materials.append(ink)
    mark=bpy.data.objects.new('Mark',text)
    sc.collection.objects.link(mark)
    mark.location=lateral*(x-.28)+V((.23,-.27,1.92)) if close else lateral*x+V((1.38,-.69,.006))
    mark.rotation_euler=cam.rotation_euler
character.hide_render=True
sc.render.filepath=str(folder/(name+('-hair.png' if close else '-preview.png')))
bpy.ops.render.render(write_still=True)
