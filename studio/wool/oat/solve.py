"""Bake 初霁's oat coat at 60 Hz. blender -b -t 1 --python solve.py -- DIR"""
import bpy, sys, json, math, os, time, hashlib
from pathlib import Path
import numpy as np
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from pattern import fit
ROOT=Path(sys.argv[sys.argv.index('--')+1]).resolve()
data=json.loads((ROOT/'target.json').read_text(encoding='utf-8'))
assert data['cut']['id']=='oat' and data['cut']['short']==.055 and data['cut']['room']==.006
assert not any(data['input'][k] for k in ['runtimeWool','clothCache','fitWool','legacySwing'])
FPS=data['fps']
N=int(os.getenv('WOOL_FRAMES',data['count']))
START=int(os.getenv('WOOL_START',0))
assert 0<=START and START+N<=data['count'] and FPS==60
quality=int(os.getenv('WOOL_QUALITY',12))
name=os.environ.get('WOOL_TEST','')
FRAME=math.sqrt(1000)/FPS
drive=np.array([.22,.33,.19],dtype='f')
names=['body','right','left']
base=np.fromfile(ROOT/'target.f32',dtype='<f4').reshape(-1,data['vertices'],3)
separate='--separate' in sys.argv
if separate:
    assert not name
    name='separate-'
points=fit(base)[START:START+N]
if not name:
    assert START==0 and N==data['count']
    points.tofile(ROOT/'fitted.f32')
tracks=data['frames'][START:START+N]
roots=np.array([f['root'] for f in tracks],dtype='f')*drive
raw=(points+roots[:,None,:])[:,:,[0,2,1]].copy()
raw[:,:,0]*=-1
# +X points towards the wearer's left in the game. Blender looks towards
# positive Y (the back). Swapping and reflecting keeps the handedness.
def game(x):return x[...,[0,2,1]]*np.array([-1,1,1],dtype='f')
def faces(cols,rows,caps=False):
    out=[]
    for j in range(rows-1):
        for i in range(cols):
            a=j*cols+i;b=j*cols+(i+1)%cols
            out.append((a,b,b+cols,a+cols))
    if caps:
        out.extend([tuple(reversed(range(cols))),tuple(range((rows-1)*cols,rows*cols))])
    return out

def animate(obj,X):
    # Absolute shape keys are the kinematic targets before Cloth.
    keys=None
    for f,frame in enumerate(X):
        key=obj.shape_key_add(name='Goal %04d'%(f+1),from_mix=False)
        key.data.foreach_set('co',np.ascontiguousarray(frame,dtype='f').ravel())
        key.interpolation='KEY_LINEAR'
        if keys is None:
            keys=obj.data.shape_keys;keys.use_relative=False
    # Blender stores absolute times as single-precision frame/100. Use the
    # actual times assigned to every target to avoid long-clip phase drift.
    times=[k.frame for k in keys.key_blocks]
    assert len(times)==N and all(b>a for a,b in zip(times,times[1:]))
    keys.eval_time=times[0];keys.keyframe_insert('eval_time',frame=1)
    curve=keys.animation_data.action.fcurves[0]
    curve.keyframe_points.add(N-1)
    for tick,(pt,t) in enumerate(zip(curve.keyframe_points,times)):
        pt.co=(tick+1,t);pt.interpolation='LINEAR'
    curve.update()
    assert all(abs(curve.evaluate(i+1)-t)<.0001 for i,t in enumerate(times))
    keys.eval_time=0.

def mesh(col,tag,X,F):
    me=bpy.data.meshes.new(tag);me.from_pydata(X[0].tolist(),[],F);me.update()
    ob=bpy.data.objects.new(tag,me);col.objects.link(ob)
    animate(ob,X)
    return ob

def group(o,name,weights,cols):
    vr=o.vertex_groups.new(name=name)
    for j,w in enumerate(weights):
        if w>0:vr.add(list(range(j*cols,(j+1)*cols)),float(w),'REPLACE')
    return vr.name

def collection(tag,parent):
    col=bpy.data.collections.new(tag);parent.children.link(col);return col

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    scene=bpy.context.scene
    scene.name='初霁  ·  杏白双排'
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1.
    scene.gravity=(0.,0.,-9.81)
    scene.render.fps=FPS;scene.render.fps_base=1.
    scene.frame_start=1;scene.frame_end=N
    scene.frame_set(1)
    return scene

def collider(X,kind,cols,rows,parent):
    # Nested, closed volumes follow each moving body segment. Shrink each
    # sampled section around its own centre to leave ease for the cloth.
    G=X.reshape(N,rows,cols,3)
    C=np.mean(G,axis=2,keepdims=True)
    ids=[2,4,7,10,12,15,17,19,21,23,25] if kind=='body' else [5,6,8,10,12,14,16,18,20]
    r=.70 if kind=='body' else .47
    V=C[:,ids]+r*(G[:,ids]-C[:,ids])
    if kind!='body':
        # The upper five rows are bound into the yoke. The arm core
        # starts below this compressed seam and widens into the elbow.
        V[:,0]=C[:,ids[0]]+.34*(G[:,ids[0]]-C[:,ids[0]])
        V[:,1]=C[:,ids[1]]+.405*(G[:,ids[1]]-C[:,ids[1]])
    col=parent
    ob=mesh(col,'碰撞  |  '+kind,V.reshape(N,-1,3),faces(cols,len(ids),True))
    ob.display_type='WIRE';ob.hide_render=True;ob['collision_for']=kind
    ob.modifiers.new('Contact','COLLISION')
    ob.collision.thickness_outer=.0035
    ob.collision.thickness_inner=.001
    ob.collision.cloth_friction=3.
    return ob

def build(col,bodies):
    # The panels are disconnected islands of one Cloth mesh, so a contact pair
    # across two different panels acts on both sides during each solver step.
    assert names==list(data['parts'])
    topo=[];parts={};a=0
    for kind in names:
        part=data['parts'][kind];R=part['rows'];n=part['cols'];m=len(R)
        b=a+n*m
        topo.extend([tuple(i+a for i in f) for f in faces(n,m)])
        sl=slice(a,b)
        proxy=collider(raw[:,sl],kind,n,m,bodies)
        if kind=='body':
            w=np.interp(R,[-.636,-.446,-.323,-.1,.19,.485,.75,1],[1,1,.87,.78,.71,.62,.52,.55])
        else:
            w=np.interp(R,[-1.164,-.618,-.529,-.244,-.029,.252,.488,.766],[1,1,.93,.87,.9,.85,.83,.74])
        parts[kind]=(sl,w,proxy)
        a=b
    ob=mesh(col,'01  羊毛大衣  |  Cloth',raw,topo)
    ob['linked_coat']=True
    pins=ob.vertex_groups.new(name='固定与滑移  |  Tailoring')
    seam=ob.vertex_groups.new(name='缝接豁免  |  Raglan')
    for kind,(sl,w,proxy) in parts.items():
        p=data['parts'][kind];cols=p['cols'];R=p['rows']
        arm=kind!='body'
        section=ob.vertex_groups.new(name={'body':'衣身','right':'右袖','left':'左袖'}[kind])
        section.add(list(range(sl.start,sl.stop)),1.,'REPLACE')
        trim=ob.vertex_groups.new(name={'body':'下摆','right':'右袖口','left':'左袖口'}[kind])
        for j,v in enumerate(R):
            pts=list(range(sl.start+cols*j,sl.start+cols*(j+1)))
            if v>(.55 if arm else .7):trim.add(pts,1.,'REPLACE')
            if arm and j<6:seam.add(pts,1.,'REPLACE')
            if arm:pins.add(pts,float(w[j]),'REPLACE')
            else:
                for i,idx in enumerate(pts):
                    # Double front, interfacing and twin button rows share the hem load.
                    support=max(0.,1-(min(i,cols-i)/3.6)**3)
                    vtx=w[j]+max(0.,.977-w[j])*support*np.clip((v-.36)/.34,0.,1.)
                    pins.add([idx],float(vtx),'REPLACE')
    if separate:
        # Negative control. Preserve targets, weights, all animated Collision
        # objects and intra-panel self collision. Split only the Cloth domain.
        islands=[]
        for kind,(sl,weights,proxy) in parts.items():
            p=data['parts'][kind]
            island=mesh(col,'Control '+kind,raw[:,sl],faces(p['cols'],len(p['rows'])))
            g=island.vertex_groups.new(name=pins.name)
            h=island.vertex_groups.new(name=seam.name)
            for j in range(sl.start,sl.stop):
                g.add([j-sl.start],pins.weight(j),'REPLACE')
                if any(w.group==seam.index for w in ob.data.vertices[j].groups):
                    h.add([j-sl.start],1.,'REPLACE')
            configure(island,g,h,bodies)
            islands.append(island)
        bpy.data.objects.remove(ob,do_unlink=True)
        return islands,parts
    configure(ob,pins,seam,bodies)
    return [ob],parts

def configure(ob,pins,seam,bodies):
    mod=ob.modifiers.new('羊毛  ·  Cloth','CLOTH')
    s=mod.settings
    s.quality=quality;s.time_scale=FRAME;s.use_dynamic_mesh=True
    s.mass=0.00074
    s.air_damping=.016;s.bending_model='ANGULAR'
    s.tension_stiffness=65.;s.compression_stiffness=55.
    s.shear_stiffness=21.;s.bending_stiffness=0.25
    s.tension_damping=1.9;s.compression_damping=1.9
    s.shear_damping=1.4;s.bending_damping=.024
    s.vertex_group_mass=pins.name;s.pin_stiffness=1
    c=mod.collision_settings;c.collection=bodies;c.use_collision=True;c.use_self_collision=True
    c.vertex_group_self_collisions=seam.name
    c.vertex_group_object_collisions=seam.name
    c.distance_min=.003;c.friction=3.;c.collision_quality=3
    c.self_distance_min=0.00265;c.self_friction=2.
    c.impulse_clamp=.4;c.self_impulse_clamp=.4
    cache=mod.point_cache;cache.frame_start=1;cache.frame_end=N
    cache.use_disk_cache=False;cache.compression='LIGHT'

def evaluated(o,dg):
    m=o.evaluated_get(dg).data
    pts=np.empty((len(m.vertices),3),'f');m.vertices.foreach_get('co',pts.ravel())
    return pts

def sample(ob,parts,scene):
    sim=np.empty_like(raw)
    for f in range(N):
        scene.frame_set(f+1)
        dg=bpy.context.evaluated_depsgraph_get()
        sim[f]=np.concatenate([evaluated(o,dg) for o in ob])
    assert np.isfinite(sim).all()
    sim.tofile(ROOT/(name+'solved.f32'))
    delta=game(sim-raw)*1000
    for kind,(sl,weights,proxy) in parts.items():
        p=data['parts'][kind];c=p['cols']
        diff=delta[:,sl].reshape(N,-1,c,3)
        r=np.linalg.norm(diff,axis=-1)
        print(kind,'pin mm',r[:,weights>=.999].max(),'rms',round(float(np.sqrt(np.mean(r**2))),2),
              'p95 mm',round(float(np.percentile(r,95)),2),'max',round(float(r.max()),2),'at',np.unravel_index(np.argmax(r),r.shape),flush=True)
        print('last row XYZ range mm',np.round(diff[:,-1].min(axis=(0,1)),1),np.round(diff[:,-1].max(axis=(0,1)),1),flush=True)
    return delta

start=time.time();sc=setup()
col=collection('01  布料  |  Cloth',sc.collection)
bodies=collection('02  碰撞体  |  Contact',sc.collection)
objects,parts=build(col,bodies)
print('Built',len(objects),'Cloth objects with three panels',N,'frames,',raw.shape[1],'points',flush=True)
sc.frame_set(1);bpy.context.view_layer.update()
assert bpy.ops.ptcache.bake_all(bake=True)=={'FINISHED'}
assert all(obj.modifiers[0].point_cache.is_baked for obj in objects)
print('Baked',round(time.time()-start,2),flush=True)
delta=sample(objects,parts,sc)
if not name:
    obj=objects[0]
    out={k:data[k] for k in ['samples','axes','fps','frames','count','version','input','cut']}
    out['spaces']={'body':'pelvis','right':'chest','left':'chest'}
    out['reference']='fitted.f32'
    out['units']='mm';out['drive']=drive.tolist();out['parts']={}
    for kind,(sl,weights,proxy) in parts.items():
        p=data['parts'][kind]
        # rawSurface adds offsets in the pelvis frame. sleevePanel adds
        # them in q, the chest frame. Remove the per-frame yaw *before*
        # temporal averaging, never rotate a mean by the mean angle.
        yaw=np.array([f['yaw'][kind] for f in tracks])[:,None]
        c=np.cos(yaw);s=np.sin(yaw)
        loc=delta[:,sl].astype('f8')
        x=loc[:,:,0].copy();z=loc[:,:,2].copy()
        loc[:,:,0]=c*x+s*z;loc[:,:,2]=c*z-s*x
        out['parts'][kind]={**p,'weights':weights.tolist(),
          'vertexWeights':np.array([obj.vertex_groups[obj.modifiers[0].settings.vertex_group_mass].weight(i) for i in range(sl.start,sl.stop)]).reshape(-1,p['cols']).tolist(),
          'disp':np.round(loc.reshape(N,-1,p['cols'],3),5).tolist()}
    (ROOT/'wool.json').write_text(json.dumps(out,allow_nan=False,separators=(',',':')),encoding='utf-8')
    sc.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Wool.blend'),compress=True)
print('Done',round(time.time()-start,2))
