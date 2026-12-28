"""Reopen the packaged .blend with script execution disabled; verify all cached frames."""
from pathlib import Path
import bpy, hashlib, json, math, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

file=Path(bpy.data.filepath)
root=file.parent
def read(filename):
    return json.loads((root/filename).read_text(encoding='utf8'))
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def v(xyz):
    x,y,z=xyz
    return Vector((x,-z,y))
def geometry(obj,dg):
    e=obj.evaluated_get(dg)
    verts=[e.matrix_world@x.co for x in e.data.vertices]
    tree=BVHTree.FromPolygons(verts,[tuple(p.vertices) for p in e.data.polygons])
    return verts,tree

response=read('response.json')
assert response['source_sha256']==digest(root/'tracks.json')
assert abs(response['gravityTest_m']-4.905)<.01
assert not bpy.data.libraries
for item in ['bends.json','response-summary.json']:
    assert json.loads(bpy.data.texts[item].as_string())==read(item)
report={'blender':bpy.app.version_string,'sha256':digest(file),'source':response['source_sha256'],
        'bends':digest(root/'bends.json'),'clips':{}}
for sc in bpy.data.scenes:
    bpy.context.window.scene=sc
    name=sc['clip']
    data=response['clips'][name]
    frames=data['frames']
    assert sc['source_sha256']==response['source_sha256']
    assert sc.render.fps==60 and sc.render.fps_base==1 and sc.frame_start==1 and sc.frame_end==len(frames)
    assert sc.unit_settings.scale_length==1 and abs(sc.gravity.z+9.81)<1e-5
    assert sc.camera and sc.camera.data.type=='ORTHO'
    assert data['event']+1 in [m.frame for m in sc.timeline_markers]
    parts={o['part']:o for o in sc.objects if 'part' in o}
    assert set(parts)=={'torso','hair','scarf'}
    assert parts['torso'].modifiers[0].type=='COLLISION'
    assert not bpy.context.scene.use_preview_range
    for k in ('hair','scarf'):
        obj=parts[k]
        m=obj.modifiers[0]
        assert m.type=='CLOTH' and len(obj.data.vertices)==51
        cache=m.point_cache
        assert cache.is_baked and not cache.use_disk_cache and not cache.is_outdated,cache.info
        assert cache.frame_start==1 and cache.frame_end==len(frames)
        assert m.collision_settings.use_collision
        assert m.settings.quality==response['quality'] and abs(m.settings.time_scale-response['timeScale'])<1e-6
        assert m.settings.air_damping>0 and m.settings.bending_stiffness>0 and m.settings.bending_damping>0
        pins=obj.vertex_groups[m.settings.vertex_group_mass]
        assert [a.index for a in obj.data.vertices if any(g.group==pins.index and g.weight==1 for g in a.groups)]==[0,1,2]
    worst=0
    pin_error=0
    collision_checks=0
    margin=1
    # Seek backwards to exclude accidental sequential re-simulation.
    for i in reversed(range(len(frames))):
        frame=frames[i]
        sc.frame_set(i+1)
        dg=bpy.context.evaluated_depsgraph_get()
        _,torso=geometry(parts['torso'],dg)
        strips={}
        camera=sc.camera.evaluated_get(dg).matrix_world.inverted()
        sx=sc.camera.data.ortho_scale
        sy=sx*sc.render.resolution_y/sc.render.resolution_x
        for k in ('hair','scarf'):
            verts,strips[k]=geometry(parts[k],dg)
            assert not torso.overlap(strips[k]),(name,k,i)
            collision_checks+=1
            for p in verts:
                view=camera@p
                margin=min(margin,.5-abs(view.x/sx),.5-abs(view.y/sy))
            pin=v(frame[k+'Pin'])
            pin_error=max(pin_error,(verts[1]-pin).length)
            for j,expected in enumerate(frame[k+'Curve'],1):
                actual=sum(verts[12*j:12*j+3],Vector())/3-pin
                worst=max(worst,(actual-v(expected)).length)
            assert frame[k]==frame[k+'Curve'][-1]
            assert abs(math.atan2(-actual.y,-actual.z)-frame[k+'Angle'])<.00002
        assert not strips['hair'].overlap(strips['scarf']),(name,i)
        collision_checks+=1
    assert worst<.00001 and pin_error<.00001 and margin>.02,(name,worst,pin_error,margin)
    result=report['clips'][name]={'frames':len(frames),'cacheCount':2,'maxPinError_m':pin_error,
        'maxCurveError_m':worst,'nonIntersectingPairs':collision_checks,'minimumCameraMargin':margin}
    print(name,result,flush=True)
    if '--preview' in sys.argv:
        sc.frame_set(data['event']+1+{'stop':30,'jump':48,'flight':21}[name])
        sc.render.resolution_percentage=75
        sc.cycles.samples=8
        sc.render.filepath=str(root/(name+'.png'))
        bpy.ops.render.render(write_still=True)
assert set(report['clips'])=={'jump','flight','stop'}
(root/'checked.json').write_text(json.dumps(report,indent=2),encoding='utf8')
