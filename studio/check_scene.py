"""Check portability, keys, walk path and basic shot continuity from a reopened .blend file."""
import bpy, math, os
from pathlib import Path
sc=bpy.context.scene
assert (sc.frame_start,sc.frame_end,sc.render.fps)==(1,264,24)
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
assert len(actors)>=4
for ob in actors:
    assert len(ob.data.shape_keys.key_blocks)>90
    print('Animated part',ob.name,len(ob.data.vertices),'verts',len(ob.data.shape_keys.key_blocks),'keys')
hero=bpy.data.objects['旅人 • placement'];fox=bpy.data.objects['雪狐 • placement']
cam=sc.camera
origin=None;previous=None;speed=0.
for f in range(1,265):
    sc.frame_set(f)
    if f==1:origin=hero.location.copy()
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
assert 4.4<speed<4.65
assert 13<(hero.location-origin).length<15
print('Verified 264 frames,',len(sc.objects),'objects,',sc['Game triangles'],'imported triangles, peak speed',speed)

