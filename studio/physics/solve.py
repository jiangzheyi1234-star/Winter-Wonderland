"""Blender 4.5 background Cloth studies. Input and output reside in the -- directory."""
import bpy, sys, json, math, hashlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path

ROOT = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
TRACKS = (ROOT/'tracks.json').read_bytes()
DATA = json.loads(TRACKS)
FPS, QUALITY = DATA['fps'], 20
# Blender 4.5 Cloth runs on its own clock. Calibrate with a real unpinned
# piece of fabric at the same fps, quality and -9.81 m/s² as the studies.
SCALE = math.sqrt(1000) / FPS
# Move the test frame with part of the player translation. The cloth sees
# the air entrained behind the coat and a fraction of the stylized leap's
# >2g acceleration. All local head and shoulder displacements are retained.
DRIVE = [1.0, .375, .54]
PARAM = {'hair': (.0015, .023, .009), 'scarf': (.0025, .036, .022)}
TITLE = {'stop': '01 · 急停', 'jump': '02 · 跑跳', 'flight': '03 · 展翼'}
assert FPS == 60 and bpy.app.version[:2] == (4, 5)

def world(p):
    x,y,z=p
    return Vector((x,-z,y))

def game(p):
    return [round(v,7) for v in (p.x,p.z,-p.y)]

def drive(frame,key):
    return world([n-(1-g)*r for n,g,r in zip(frame[key],DRIVE,frame['root'])])

def mesh(name,verts,faces,scene):
    d=bpy.data.meshes.new(name)
    d.from_pydata(verts,[],faces)
    d.update()
    ob=bpy.data.objects.new(name,d)
    scene.collection.objects.link(ob)
    return ob

def key(obj,points):
    for i,p in enumerate(points):
        obj.location=p
        obj.keyframe_insert('location',frame=i+1)
    for c in obj.animation_data.action.fcurves:
        for pt in c.keyframe_points: pt.interpolation='LINEAR'

def configure(scene,n):
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1
    scene.gravity=(0,0,-9.81)
    scene.render.fps=FPS
    scene.render.fps_base=1
    scene.frame_start=1
    scene.frame_end=n
    scene.frame_set(1)

def calibrate():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    configure(s,61)
    o=mesh('Drop',[(-.1,-.1,0),(.1,-.1,0),(.1,.1,0),(-.1,.1,0)],[(0,1,2,3)],s)
    m=o.modifiers.new('No drag','CLOTH')
    m.settings.air_damping=0
    m.settings.mass=PARAM['hair'][0]
    m.settings.quality=QUALITY
    m.settings.time_scale=SCALE
    for i in range(61): s.frame_set(i+1)
    evaluated=o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    distance=-sum(v.co.z for v in evaluated.data.vertices)/4
    assert abs(distance-4.905)<.01,distance
    print('One second gravity drop',distance,'m')
    return round(distance,6)

def cloth(scene,kind,frames):
    length=DATA[kind+'Length']
    v,f=[],[]
    start=.078 if kind=='hair' else 0
    for j in range(17):
        u=j/16
        w=.041 if kind=='scarf' else .035-.019*u
        for i in (-1,0,1):
            v.append((w*i,-start*u,-u*math.sqrt(length**2-start**2)))
            if i!=-1 and j>0:
                n=len(v)-1
                f.append((n-4,n-3,n,n-1))
    obj=mesh('Hair' if kind=='hair' else 'Scarf',v,f,scene)
    obj['part']=kind
    obj['cut_m']=length
    key(obj,[drive(f,kind) for f in frames])
    pins=obj.vertex_groups.new(name='Seam')
    pins.add([0,1,2],1,'REPLACE')
    m=obj.modifiers.new('Gravity · 60 Hz','CLOTH')
    s=m.settings
    s.quality=QUALITY
    s.time_scale=SCALE
    s.mass,s.air_damping,s.bending_stiffness=PARAM[kind]
    s.bending_model='ANGULAR'
    s.bending_damping=.007
    s.tension_damping=s.compression_damping=1.5
    s.shear_damping=1
    s.tension_stiffness=s.compression_stiffness=80
    s.shear_stiffness=12
    s.vertex_group_mass=pins.name
    c=m.collision_settings
    c.use_collision=True
    c.distance_min=.006
    c.collision_quality=4
    m.point_cache.frame_start=1
    m.point_cache.frame_end=len(frames)
    m.point_cache.use_disk_cache=False
    m.point_cache.compression='LIGHT'
    return obj

def body(scene,frames):
    v=[];f=[]
    for k,(h,x,y) in enumerate([(-.72,.205,.159),(-.26,.189,.16),(.10,.214,.15),(.184,.21,.134),(.243,.12,.074)]):
        for i in range(20):
            a=i/20*math.tau
            v.append((x*math.cos(a),y*math.sin(a),h))
            if k>0:
                n=k*20+i
                other=k*20+(i+1)%20
                f.append((n-20,other-20,other,n))
    f.extend([tuple(reversed(range(20))),tuple(range(80,100))])
    obj=mesh('Coat',v,f,scene)
    obj['part']='torso'
    key(obj,[drive(g,'torso') for g in frames])
    obj.modifiers.new('Shoulders · back','COLLISION')
    obj.collision.thickness_outer=.006
    obj.collision.cloth_friction=2
    return obj,BVHTree.FromPolygons(v,f)

def evaluate(obj,dg):
    eo=obj.evaluated_get(dg)
    return [eo.matrix_world@v.co for v in eo.data.vertices]

def measure(verts,pin,body_pos,tree,length,stats):
    rows=[sum(verts[j:j+3],Vector())/3 for j in range(0,len(verts),3)]
    stats['pinError']=max(stats['pinError'],(pin-verts[1]).length)
    for j in range(3,len(verts)):
        stretch=(verts[j]-verts[j-3]).length*16/length
        stats['maxLengthRatio']=max(stats['maxLengthRatio'],stretch)
    for p in verts:
        q,n,_,dist=tree.find_nearest(p-body_pos)
        if (p-body_pos-q).dot(n)<0: dist=-dist
        stats['gap']=min(stats['gap'],dist)
    delta=rows[-1]-pin
    assert math.isfinite(delta.length) and delta.length<1.04*length
    return game(delta),round(math.atan2(-delta.y,-delta.z),7),[game(r-pin) for r in rows[4::4]]

def run(id,clip):
    frames=clip['frames']
    sc=bpy.context.scene
    sc.name=TITLE[id]
    sc['clip']=id
    sc['source_sha256']=response['source_sha256']
    configure(sc,len(frames))
    for label,frame in [('助跑',clip['start']),({'stop':'松键','jump':'按下空格','flight':'展翼'}[id],clip['event']),('落地',clip['landing'])]:
        if frame is not None: sc.timeline_markers.new(label,frame=1+frame)
    coat,tree=body(sc,frames)
    objs={k:cloth(sc,k,frames) for k in PARAM}
    stage(sc,DATA,DRIVE)
    sc.frame_set(1)
    bpy.context.view_layer.update()
    assert bpy.ops.ptcache.bake_all(bake=True)=={'FINISHED'}
    for obj in objs.values():
        cache=obj.modifiers[0].point_cache
        assert cache.is_baked and not cache.use_disk_cache
    out={k:v for k,v in clip.items() if k!='frames'}
    out['frames']=[]
    stats={k:{'pinError':0,'maxLengthRatio':0,'gap':99} for k in objs}
    for i,f in enumerate(frames):
        sc.frame_set(i+1)
        dg=bpy.context.evaluated_depsgraph_get()
        r={k:f[k] for k in ('t','speed','vy','forwardAccel','grounded','flying','deploy')}
        for kind,obj in objs.items():
            pin=drive(f,kind)
            r[kind+'Pin']=game(pin)
            r[kind],r[kind+'Angle'],r[kind+'Curve']=measure(evaluate(obj,dg),pin,drive(f,'torso'),tree,DATA[kind+'Length'],stats[kind])
        out['frames'].append(r)
    print('Study',id,stats,flush=True)
    for values in stats.values():
        assert values['pinError']<.0001 and values['maxLengthRatio']<1.03 and values['gap']>0,values
    out['validation']=stats
    response['clips'][id]=out
    sc.frame_set(clip['event']+1+(48 if id=='jump' else 29 if id=='stop' else 23))
    return sc

distance=calibrate()
bpy.ops.wm.read_factory_settings(use_empty=True)
sys.path.insert(0,str(Path(__file__).parent))
sys.dont_write_bytecode=True
from fixture import stage
bpy.context.preferences.filepaths.save_version=0
response={'fps':FPS,'units':'m s rad','axes':DATA['axes'],'drive':DRIVE,
          'source_sha256':hashlib.sha256(TRACKS).hexdigest(),'blender':bpy.app.version_string,
          'gravityTest_m':distance,'timeScale':SCALE,'quality':QUALITY,
          'hairLength':DATA['hairLength'],'scarfLength':DATA['scarfLength'],'clips':{}}
scenes=[]
for name in TITLE:
    if scenes:bpy.context.window.scene=bpy.data.scenes.new(name)
    scenes.append(run(name,DATA['clips'][name]))
bpy.context.window.scene=scenes[0]
(ROOT/'response.json').write_text(json.dumps(response,separators=(',',':'),allow_nan=False),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Cloth.blend'),compress=True)
