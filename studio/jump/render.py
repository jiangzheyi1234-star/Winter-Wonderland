"""Render still checks, the path layer and one silent angled study."""
import bpy,json,sys,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parent;CACHE=ROOT/'cache'
sc=bpy.context.scene
take=json.loads(bpy.data.texts['01  动作采样.json'].as_string())
sc.render.threads_mode='FIXED';sc.render.threads=3
sc.cycles.samples=12
sc.render.resolution_x=720;sc.render.resolution_y=960
sc.render.image_settings.color_mode='RGB';sc.render.image_settings.compression=16
sc.render.resolution_percentage=100
markers=take['markers']
for view in ['Oblique','Profile','Rear']:
    sc.camera=next(o for o in sc.objects if o.name.endswith(view))
    for frame in sorted(set(markers.values())):
        if view!='Oblique' and frame not in [markers[k] for k in ('apex','rise','low','settle')]:continue
        sc.frame_set(frame)
        sc.render.filepath=str(CACHE/(view+'-%03d.png'%frame))
        bpy.ops.render.render(write_still=True)
    print('RENDERED',view,flush=True)
shutil.copyfile(CACHE/('Oblique-%03d.png'%markers['apex']),ROOT/'first-look.png')
shutil.copyfile(CACHE/('Profile-%03d.png'%markers['low']),ROOT/'second-look.png')
group=next(c for c in sc.collection.children if c.name.startswith('02'))
bpy.context.view_layer.layer_collection.children[group.name].hide_viewport=False
group.hide_render=False
sc.frame_set(markers['low'])
sc.camera=next(o for o in sc.objects if o.name.endswith('Profile'))
sc.render.filepath=str(ROOT/'Tracks.png')
bpy.ops.render.render(write_still=True)
print('RENDERED paths',flush=True)
if '--stills' not in sys.argv:
    group.hide_render=True
    bpy.context.view_layer.layer_collection.children[group.name].hide_viewport=True
    sc.camera=next(o for o in sc.objects if o.name.endswith('Oblique'))
    sc.render.image_settings.file_format='FFMPEG'
    v=sc.render.ffmpeg
    v.format='MPEG4';v.codec='H264';v.constant_rate_factor='PERC_LOSSLESS'
    v.ffmpeg_preset='GOOD';v.audio_codec='NONE';v.gopsize=12
    sc.render.filepath=str(CACHE/'Jump-preview-')
    sc.frame_set(1)
    bpy.ops.render.render(animation=True)
    movie=max(CACHE.glob('Jump-preview-*.mp4'),key=lambda file:file.stat().st_mtime)
    clip=bpy.data.movieclips.load(str(movie))
    assert clip.frame_duration==take['N'] and tuple(clip.size)==(720,960)
    shutil.copyfile(movie,ROOT/'松雪-跳跃检查.mp4')
    print('VERIFIED MOVIE',clip.frame_duration,tuple(clip.size),flush=True)

# The neutral-light views are rendered directly from the independent,
# editable file, verifying that its materials resolve after reopening.
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'松雪-服装检查.blend'),load_ui=False,use_scripts=False)
sc=bpy.context.scene
sc.render.threads_mode='FIXED';sc.render.threads=3
sc.cycles.samples=12
sc.render.image_settings.color_mode='RGB';sc.render.image_settings.compression=16
views=['Front','Oblique','Profile','Rear','Knit']
if take.get('wool',{}).get('corners'):views.append('Coat')
if 'rightShorts' in take['sections']:views.append('Flats')
if take.get('wrists'):views.append('Stand')
for view in views:
    sc.camera=next(o for o in sc.objects if o.type=='CAMERA' and o.name.endswith(view))
    if view=='Stand':sc.render.resolution_percentage=150
    sc.render.filepath=str(ROOT/('Wardrobe-'+view+'.png'))
    bpy.ops.render.render(write_still=True)
    print('RENDERED wardrobe',view,flush=True)
sc.render.resolution_percentage=100

# Render a single scale-matched model sheet from linked mesh instances.
# These temporary instances never enter either editable file.
import math
from mathutils import Vector
cast=next(c for c in sc.collection.children if c.name.startswith('01'))
floor=next(o for o in sc.objects if o.name.endswith('0.00 m'))
sc.collection.children.unlink(cast)
spacing=1.54
for v in floor.data.vertices:
    v.co.x=math.copysign(spacing*.5,v.co.x)
    if v.co.y<0:v.co.y=-7.5
for i,angle in enumerate((0.,34.,-90.,180.)):
    copy=bpy.data.objects.new('View %d'%i,None)
    copy.instance_type='COLLECTION';copy.instance_collection=cast
    copy.rotation_euler.z=math.radians(angle)
    copy.location.x=(i-1.5)*spacing
    sc.collection.objects.link(copy)
    pad=floor.copy();pad.location.x=copy.location.x
    pad.data=floor.data.copy()
    surface=pad.data.materials[0].copy();pad.data.materials[0]=surface
    surface.node_tree.nodes['站姿方向  |  Placement'].inputs['Angle'].default_value=-math.radians(angle)
    # Meet exactly at the middle and extend only the outer borders. This
    # keeps the floor full-bleed without coplanar overlaps in the shadows.
    if i in (0,3):
        for v in pad.data.vertices:
            if v.co.x*copy.location.x>0:v.co.x=math.copysign(spacing,v.co.x)
    sc.collection.objects.link(pad)
floor.hide_render=True
eye=next(o for o in sc.objects if o.name.endswith('Front'))
z=eye.location.z
eye.location=(0,-8,z+.17)
eye.rotation_euler=(Vector((0,0,z))-eye.location).to_track_quat('-Z','Y').to_euler()
eye.data.sensor_fit='VERTICAL'
sc.camera=eye
sc.render.resolution_x=3600;sc.render.resolution_y=1152
from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update()
subjects=0
for part in bpy.context.evaluated_depsgraph_get().object_instances:
    ob=part.object
    if not part.is_instance or 'source' not in ob:continue
    subjects+=1
    for corner in ob.bound_box:
        x,y,_=world_to_camera_view(sc,eye,part.matrix_world@Vector(corner))
        assert min(x,y,1-x,1-y)>.005,(ob.name,x,y)
assert subjects==4*len([o for o in cast.objects if 'source' in o])
sc.render.filepath=str(ROOT/'Wardrobe-Views.png')
bpy.ops.render.render(write_still=True)
print('RENDERED wardrobe lineup',flush=True)
