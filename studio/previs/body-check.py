import bpy,json,sys,math
from mathutils import Vector as V
from pathlib import Path
folder=Path(__file__).resolve().parent
names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['BindFit','JumpFit','RunFit']
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=60
    bpy.ops.import_scene.fbx(filepath=str(folder/('Snow'+name+'.fbx')),anim_offset=0,automatic_bone_orientation=False)
    allobj=list(bpy.data.objects)
    rig,=[ob for ob in allobj if ob.type=='ARMATURE']
    model,=[ob for ob in allobj if ob.type=='MESH']
    roots=[bone.name for bone in rig.data.bones if not bone.parent]
    print(name,'root',roots,'bones',len(rig.data.bones),'scale',list(rig.scale),'size',list(model.dimensions),'fps',scene.render.fps)
    assert roots==['Hips'] and len(rig.data.bones)==22
    assert len(model.vertex_groups)==22
    assert len(model.data.vertices)>=4236
    assert any(m.type=='ARMATURE' and m.object==rig for m in model.modifiers)
    assert max(abs(sum(g.weight for g in v.groups)-1) for v in model.data.vertices)<1e-5
    assert max(abs(s-1) for s in rig.scale)<1e-6
    if name.startswith('Bind'):
        assert not rig.animation_data or not rig.animation_data.action
        assert 1.89<model.dimensions.z<1.91
        continue
    frames=json.loads((folder/(name.removesuffix('Fit')+'.json')).read_text())
    action=rig.animation_data.action
    begin,end=map(round,action.frame_range)
    print(name,'keys',begin,end,'tracks',len(action.fcurves))
    assert end-begin==132 and scene.render.fps==60
    def loc(k):return rig.matrix_world@rig.pose.bones[k].head
    def orig(v):return V((v[0],v[2],v[1]))
    err={key:0 for key in ['hips','hip','knee','ankle','shoulder','elbow','wrist']}
    lo=[];gaps=[];stance=[];trace=[]
    for f in frames:
        n=f['frame']
        scene.frame_set(begin+n-1)
        bpy.context.view_layer.update()
        err['hips']=max(err['hips'],(loc('Hips')-orig(f['hips'])).length)
        for side in ['Left','Right']:
            for source,bone in [('hip','UpLeg'),('knee','Leg'),('ankle','Foot'),('shoulder','Arm'),('elbow','ForeArm'),('wrist','Hand')]:
                d=(loc(side+bone)-orig(f[side][source])).length
                err[source]=max(err[source],d)
                if source=='ankle' and f[side]['support']:stance.append(d)
        eval_model=model.evaluated_get(bpy.context.evaluated_depsgraph_get())
        floor=min((eval_model.matrix_world@v.co).z for v in eval_model.data.vertices)
        lo.append(floor)
        hips=loc('Hips')
        trace.append([n,(n-1)/60,*hips,floor,int(f['Left']['support']),int(f['Right']['support'])])
        if f['Left']['support'] or f['Right']['support']:gaps.append(floor)
        if n in (1,25,28,32,50,71,76,90,133):
            print(n,'Hips',round(loc('Hips').z,6),'sole',round(floor,6))
    print(name,'maximum errors in mm',{k:round(v*1000,4) for k,v in err.items()})
    print('floor physical',round(min(lo),6),round(max(lo),6),'grounded',round(min(gaps),6),round(max(gaps),6))
    print('max planted ankle error mm',round(max(stance)*1000,4))
    assert err['hips']<.00001
    assert max(stance)<.001 and min(lo)>-.004 and max(gaps)<.008
    (folder/('Snow'+name+'-trace.csv')).write_text(
        'Frame,Seconds,HipsX_m,HipsY_m,HipsZ_m,LowestSole_m,LeftSupport,RightSupport\n'+
        '\n'.join(','.join(str(round(i,7)) for i in row) for row in trace)+'\n')
    if name.startswith('Jump'):
        assert err['ankle']<.002
        assert min(lo)>-.004 and max(gaps)<.008
