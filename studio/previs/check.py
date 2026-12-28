import bpy,json,sys,math
from mathutils import Vector as V
from pathlib import Path
folder=Path(__file__).resolve().parent
names=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['BindWind','JumpWind','RunWind']
bind=json.loads((folder/'Bind.json').read_text(encoding='utf8'))
chains=bind['chains']
def label(chain,k):return 'Hair'+chain+'_%02d'%(k+1)
def orig(v):return V((v[0],v[2],v[1]))
def crown(row):
    return V((0,.006,1.641))+bind['scale']*(orig(row)-orig(bind['pivot']))
body={'Hips','Spine','Spine1','Spine2','Head','Neck'}
body.update(side+key for side in ('Left','Right') for key in
    ('Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'))
hair={label(chain,i) for chain,info in chains.items() for i in range(len(info)-2)}
assert len(body)==22 and len(hair)==45 and len(chains)==14
reference=None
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
    assert roots==['Hips'] and set(rig.data.bones.keys())==body|hair
    assert set(model.vertex_groups.keys())==body|hair
    assert len(model.data.vertices)>=16000
    assert not model.data.shape_keys and not model.animation_data
    assert len(model.modifiers)==1
    assert max(len(v.groups) for v in model.data.vertices)<=4
    signature=[(b.name,b.parent.name if b.parent else '',*[round(a,5) for a in b.head_local]) for b in rig.data.bones]
    if reference is None:reference=signature
    else:assert reference==signature,'different bind poses'
    tips={}
    for chain,(key,*knots) in chains.items():
        for i in range(len(knots)-1):
            bone=rig.data.bones[label(chain,i)]
            assert bone.parent.name==(label(chain,i-1) if i else 'Head')
        # Find an actual skinned tip vertex, independent of FBX vertex
        # ordering and of how a viewer reconstructs terminal bone length.
        end=crown(bind['curves'][key][-1])
        group=model.vertex_groups[label(chain,len(knots)-2)].index
        d,index=min(((model.matrix_world@v.co-end).length,v.index)
                  for v in model.data.vertices if any(g.group==group and g.weight>.99 for g in v.groups))
        assert d<.0003,(chain,d)
        tips[chain]=index
    assert any(m.type=='ARMATURE' and m.object==rig for m in model.modifiers)
    assert max(abs(sum(g.weight for g in v.groups)-1) for v in model.data.vertices)<1e-5
    assert max(abs(s-1) for s in rig.scale)<1e-6
    if name.startswith('Bind'):
        assert not rig.animation_data or not rig.animation_data.action
        assert 1.89<model.dimensions.z<1.94
        continue
    frames=json.loads((folder/(name.removesuffix('Wind')+'.json')).read_text())
    action=rig.animation_data.action
    begin,end=map(round,action.frame_range)
    print(name,'keys',begin,end,'tracks',len(action.fcurves))
    assert end-begin==132 and scene.render.fps==60
    def loc(k):return rig.matrix_world@rig.pose.bones[k].head
    err={key:0 for key in ['hips','hip','knee','ankle','shoulder','elbow','wrist']}
    lo=[];gaps=[];stance=[];trace=[]
    hair_error={name:[] for name in chains}
    relative={name:[] for name in chains}
    angle_error=0
    for f in frames:
        n=f['frame']
        # The crown and head pivot are rigid transforms, even when the
        # lower strands are blended back towards gravity by the game.
        span=(orig(f['top'])-orig(f['head'])).length
        expected=(1.906-bind['pivot'][1])*bind['scale']
        assert abs(span-expected)<2e-6,(name,n,'head-space scale mismatch',span,expected)
        scene.frame_set(begin+n-1)
        bpy.context.view_layer.update()
        err['hips']=max(err['hips'],(loc('Hips')-orig(f['hips'])).length)
        for side in ['Left','Right']:
            for source,bone in [('hip','UpLeg'),('knee','Leg'),('ankle','Foot'),('shoulder','Arm'),('elbow','ForeArm'),('wrist','Hand')]:
                d=(loc(side+bone)-orig(f[side][source])).length
                err[source]=max(err[source],d)
                if source=='ankle' and f[side]['support']:stance.append(d)
        eval_model=model.evaluated_get(bpy.context.evaluated_depsgraph_get())
        head=loc('Head')
        for label_id,points in f['hair'].items():
            # Retain the 22-bone Fit body's fixed proportions. Compare
            # translations relative to the matching head pivot of each rig.
            tip=eval_model.matrix_world@eval_model.data.vertices[tips[label_id]].co
            offset=tip-head
            target=orig(points[-1])-orig(f['head'])
            hair_error[label_id].append((offset-target).length)
            relative[label_id].append((rig.matrix_world@rig.pose.bones['Head'].matrix).to_quaternion().inverted()@offset)
            for i,(a,b) in enumerate(zip(points,points[1:])):
                bone=rig.pose.bones[label(label_id,i)]
                actual=(rig.matrix_world.to_3x3()@(bone.tail-bone.head)).normalized()
                ref=(orig(b)-orig(a)).normalized()
                angle_error=max(angle_error,math.degrees(math.atan2(actual.cross(ref).length,actual.dot(ref))))
                assert max(abs(s-1) for s in bone.scale)<1e-4
        floor=min((eval_model.matrix_world@v.co).z for v in eval_model.data.vertices)
        lo.append(floor)
        hips=loc('Hips')
        trace.append([n,(n-1)/60,*hips,floor,int(f['Left']['support']),int(f['Right']['support']),
                      *[x for chain in chains for x in relative[chain][-1]]])
        if f['Left']['support'] or f['Right']['support']:gaps.append(floor)
        if n in (1,25,28,32,50,71,76,90,133):
            print(n,'Hips',round(loc('Hips').z,6),'sole',round(floor,6))
    print(name,'maximum errors in mm',{k:round(v*1000,4) for k,v in err.items()})
    print('floor physical',round(min(lo),6),round(max(lo),6),'grounded',round(min(gaps),6),round(max(gaps),6))
    print('max planted ankle error mm',round(max(stance)*1000,4))
    print('maximum orientation error degrees',angle_error)
    print('head-relative skinned tip errors, mm',{k:round(max(v)*1000,2) for k,v in hair_error.items()})
    ranges={k:max((p-v[0]).length for p in v) for k,v in relative.items()}
    print('tip travel relative to skull, mm',{k:round(v*1000,2) for k,v in ranges.items()})
    assert min(ranges.values())>.001 and max(ranges.values())>.05
    assert angle_error<.01
    worst=max((error,chain,i+1) for chain,errors in hair_error.items() for i,error in enumerate(errors))
    print(name,'worst tip, mm / guide / frame',round(1000*worst[0],3),*worst[1:])
    assert worst[0]<.025,('tip drift exceeds 25 mm',name,worst)
    assert err['hips']<.00001
    assert max(stance)<.001 and min(lo)>-.004 and max(gaps)<.008
    (folder/('Snow'+name+'-trace.csv')).write_text(
        'Frame,Seconds,HipsX_m,HipsY_m,HipsZ_m,LowestSole_m,LeftSupport,RightSupport,'+
        ','.join(k+'_'+axis+'_m' for k in chains for axis in 'XYZ')+'\n'+
        '\n'.join(','.join(str(round(i,7)) for i in row) for row in trace)+'\n')
    if name.startswith('Jump'):
        assert err['ankle']<.002
        assert min(lo)>-.004 and max(gaps)<.008
