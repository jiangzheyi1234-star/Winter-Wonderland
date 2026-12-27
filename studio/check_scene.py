"""Check portability, keys, walk path and basic shot continuity from a reopened .blend file."""
import bpy, math, json, numpy as np
from pathlib import Path
sc=bpy.context.scene
assert (sc.frame_start,sc.frame_end,sc.render.fps)==(1,264,24)
assert sc.render.fps_base==1 and (sc.frame_end-sc.frame_start+1)/sc.render.fps==11
packed=[im for im in bpy.data.images if im.source=='FILE']
assert len(packed)==2
for im in packed:
    assert im.packed_file and im.packed_file.size>1000,im.name
    # Images are lazily decoded after a fresh background open.
    assert len(im.pixels)>1024 and math.isfinite(im.pixels[0]) and im.has_data,im.name
    print('Texture',im.name,tuple(im.size),im.packed_file.size)
assert len([o for o in sc.objects if o.type=='CAMERA'])==6
assert len([c for c in bpy.data.collections if c.get('starbell_export')])==3
actors=[o for o in sc.objects if o.type=='MESH' and o.data.shape_keys]
assert len(actors)==6
for ob in actors:
    assert len(ob.data.shape_keys.key_blocks)>90
    print('Animated part',ob.name,len(ob.data.vertices),'verts',len(ob.data.shape_keys.key_blocks),'keys')
# Everything below is read from the reopened file. No PNGs, scripts or
# takes.json beside the .blend are needed to evaluate the camera or acting.
actor=next(o for o in actors if o.data.uv_layers.get('Portrait UV'))
hair=next(o for o in actors if o.name.endswith('|  Hair'))
layers={o.name.split('|  ')[-1]:o for o in actors if o.parent==actor.parent}
assert set(layers)=={'Face','Hair','Scarf','Cape','Coat'}
assert len({o.data.materials[0] for o in layers.values()})==len(layers)
nodes=actor.data.materials[0].node_tree
atlas=json.loads(bpy.data.texts['01   表情采样  |  Poses.json'].as_string())
im=next(n.image for n in nodes.nodes if n.type=='TEX_IMAGE')
cells,order=atlas['cells'],atlas['order']
columns,tile,gutter=(atlas[k] for k in ('columns','tile','gutter'))
assert im.packed_file and tuple(im.size)==(6144,6144) and (columns,tile,gutter)==(6,1024,4)
assert (atlas['fps'],atlas['hz'])==(sc.render.fps,5*sc.render.fps)
keys_at=atlas['poseFrames']
assert keys_at==sorted(set(keys_at)) and (keys_at[0],keys_at[-1])==(1,264)
expected=['Basis']+[('Breeze ' if f<=97 else 'Step ')+'%03d'%f for f in keys_at[1:]]
for ob in actors:
    assert [k.name for k in ob.data.shape_keys.key_blocks]==expected,ob.name
assert len(order)==264 and len(cells)==36 and len(set(order[54:97]))==25
assert all(0<=v<len(cells) for v in order)
assert list(im['Source frames'])==[c['frame'] for c in cells]
for f in range(55,98):
    src=cells[order[f-1]]['frame']
    assert src in keys_at and 0<=f-src<=1,(f,src)
    if f in range(81,84) or f in range(89,94):assert src==f,(f,src)
for curve in nodes.animation_data.action.fcurves:
    assert all(k.interpolation=='CONSTANT' for k in curve.keyframe_points)
def pose(f):return cells[order[f-1]]['pose']
assert pose(55)['surprise']>.4 and pose(65)['gazeX']-pose(55)['gazeX']>.4
assert pose(75)['joy']>.8 and pose(75)['blinkL']<.03
assert min(pose(85)['blinkL'],pose(85)['blinkR'])>.98 and pose(85)['smile']>.9
assert max(pose(95)['blinkL'],pose(95)['blinkR'])<.03
assert pose(202)['focus']>.7
# Confirm there is actual drawing variation in the packed PNG. Reading
# once in bulk avoids running a per-pixel RNA query on a 6K texture.
def verify_paint():
    data=np.empty(len(im.pixels),dtype=np.float32)
    im.pixels.foreach_get(data)
    pixels=data.reshape((im.size[1],im.size[0],4))[::-1]
    def drawing(f):
        row,col=divmod(order[f-1],columns)
        return pixels[row*tile:(row+1)*tile:6,col*tile:(col+1)*tile:6,:3]
    for a,b in [(55,75),(75,85),(85,95)]:
        assert np.count_nonzero(np.abs(drawing(a)-drawing(b))>.04)>32,(a,b)
verify_paint()
def points(part,f):
    keys=part.data.shape_keys.key_blocks
    buf=np.empty(3*len(part.data.vertices),dtype=np.float32)
    keys[expected[keys_at.index(f)]].data.foreach_get('co',buf)
    return buf.reshape((-1,3))
for part in [actor,hair,layers['Scarf']]:
    motion=np.linalg.norm(points(part,55)-points(part,75),axis=1)
    assert np.isfinite(motion).all() and motion.max()>.001,(part.name,motion.max())
    print('Portrait motion',part.name,round(float(motion.max()),5),'m')
# A rigid hair cap following the head can pass a displacement test. Fit
# the head transform on the forehead, then measure only the free ends.
def verify_breeze():
    a,b=points(actor,55),points(actor,75)
    top=a[:,2].max()
    reference=a[:,2]>top-.072
    p,q=a[reference].mean(axis=0),b[reference].mean(axis=0)
    u,_,vt=np.linalg.svd((a[reference]-p).T@(b[reference]-q))
    a,b=points(hair,55),points(hair,75)
    tips=a[:,2]<top-.4
    assert tips.sum()>100,'Missing long hair in the Hair object'
    wind=np.linalg.norm((a[tips]-p)@(u@vt)+q-b[tips],axis=1)
    drift=float(np.percentile(wind,90))
    assert .002<drift<.65,drift
    print('Hair motion relative to head',round(drift,5),'m')
verify_breeze()
uv=actor.data.uv_layers['Portrait UV']
coords=np.empty(2*len(uv.data),dtype=np.float32)
uv.data.foreach_get('uv',coords)
assert coords.min()>=-.001 and coords.max()<=1.001
assert (np.ptp(coords.reshape((-1,2)),axis=0)>.4).all()
# The new face has separate corneal and mouth islands below the skin.
# An animated atlas alone cannot close the eyes or open the lips. Check
# that the very same keyed frames really deform those three openings.
def verify_face_mesh():
    idx=np.empty(len(uv.data),dtype='i4')
    actor.data.loops.foreach_get('vertex_index',idx)
    u,v=coords.reshape((-1,3,2)).mean(axis=1).T
    masks=[(v<.31)&(u>left)&(u<right) for left,right in [(0.,.36),(.36,.694),(.694,1.)]]
    def areas(f):
        a,b,c=points(actor,f)[idx].reshape((-1,3,3)).transpose((1,0,2))
        area=np.linalg.norm(np.cross(b-a,c-a),axis=1)
        return np.array([area[mask].sum() for mask in masks])
    glance,laugh,open_eyes=map(areas,(65,85,95))
    assert (laugh[:2]<.05*glance[:2]).all() and (open_eyes[:2]>.42*glance[:2]).all()
    assert laugh[2]>glance[2]*2
    print('Verified both eyelids and mouth opening on the keyed 3D mesh.')
    return [np.unique(idx.reshape((-1,3))[mask]) for mask in masks[:2]]
eyes=verify_face_mesh()
focus_errors=[]
span=tile-2*gutter-1
scale=nodes.nodes['Portrait Size'].inputs[1].default_value
assert max(abs(scale[i]-span/im.size[i]) for i in (0,1))<1.e-6
print('Verified packed face painting and animated hair.')
hero=bpy.data.objects['旅人 • placement'];fox=bpy.data.objects['雪狐 • placement']
cam=sc.camera
origin=None;previous=None;speed=0.
for f in range(1,265):
    sc.frame_set(f)
    row,col=divmod(order[f-1],columns)
    shift=nodes.nodes['Portrait Tile'].inputs[1].default_value
    assert abs(shift[0]*im.size[0]-(col*tile+gutter+.5))<.001,f
    assert abs((1.-shift[1])*im.size[1]-((row+1)*tile-gutter-.5))<.001,f
    if f==1:origin=hero.location.copy()
    if 55<=f<=97:
        # Project both corneas from the interpolated mesh into camera space.
        # Depth of field is measured along -Z, not distance to the origin.
        head=actor.evaluated_get(bpy.context.evaluated_depsgraph_get())
        points_now=np.empty(3*len(head.data.vertices),dtype='f4')
        head.data.vertices.foreach_get('co',points_now)
        centers=np.stack([points_now.reshape((-1,3))[eye].mean(axis=0) for eye in eyes])
        axis=np.array(cam.matrix_world.inverted() @ head.matrix_world)[2]
        depth=-(centers @ axis[:3]+axis[3])
        error=np.abs(depth-cam.data.dof.focus_distance)
        assert error.max()<.018 and abs(depth.mean()-cam.data.dof.focus_distance)<.009,(f,depth)
        focus_errors.append(float(error.max()))
    if f==97:
        still=next(o for o in sc.objects if o.type=='CAMERA' and o.name.startswith('04 '))
        assert (cam.location-still.location).length<1.e-5
        assert abs(cam.data.lens-still.data.lens)<1.e-4
        assert abs(cam.data.dof.focus_distance-still.data.dof.focus_distance)<1.e-5
    d=hero.location-fox.location
    assert d.length>.8 and d.length<2.35
    if previous:
        speed=max(speed,(hero.location-previous).length*24)
        if f not in (55,98):
            assert (cam.location-last_cam).length<.26,(f,tuple(cam.location))
    assert all(math.isfinite(v) for v in (*hero.location,*cam.rotation_euler,*fox.location))
    previous=hero.location.copy();last_cam=cam.location.copy()
    if f in (1,9,54,55,71,79,97,98,122,154,172,208,224,264):
        print('Shot',f,'lens',round(cam.data.lens,1),'focus',round(cam.data.dof.focus_distance,3),'m',
              'distance walked',round((hero.location-origin).length,3))
        deps=bpy.context.evaluated_depsgraph_get()
        for ob in actors:
            sample=ob.evaluated_get(deps)
            assert max(sample.dimensions)<3.1,(f,ob.name,sample.dimensions)
            weight=sum(k.value for k in ob.data.shape_keys.key_blocks[1:])
            assert -.001<=weight<=1.001
assert len(focus_errors)==43
print('Maximum focus error over both eyes: %.1f mm' % (1000*max(focus_errors)))
assert 4.4<speed<4.65
assert 13<(hero.location-origin).length<15
print('Verified 264 frames,',len(sc.objects),'objects,',sc['Game triangles'],'imported triangles, peak speed',speed)

