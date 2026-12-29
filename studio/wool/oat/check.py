"""Fresh-process cache and geometry inspection. Run with --python check.py."""
from pathlib import Path
import bpy, json, sys, math, hashlib
import numpy as np
from mathutils.bvhtree import BVHTree
file=Path(bpy.data.filepath)
root=file.parent
def read(filename):
    return json.loads((root/filename).read_text(encoding='utf8'))
def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def geo(ob,dg):
    obj=ob.evaluated_get(dg)
    coords=np.empty(3*len(obj.data.vertices),'f');obj.data.vertices.foreach_get('co',coords)
    return coords.reshape(-1,3)
def geom(x,f):
    return BVHTree.FromPolygons(x.tolist(),f)
def norm(x):
    return np.linalg.norm(x,axis=-1)
def normals(P):
    a,b,c,d=P[:,:-1],np.roll(P[:,:-1],-1,axis=2),np.roll(P[:,1:],-1,axis=2),P[:,1:]
    return np.concatenate([np.cross(b-a,c-a),np.cross(c-a,d-a)],axis=1)
sc=bpy.context.scene
data=read('target.json');w=read('wool.json');N=data['count']
assert data['cut']==w['cut'] and data['cut']['id']=='oat'
assert data['input']==w['input'] and not any(v for k,v in data['input'].items() if k!='source')
assert w['spaces']=={'body':'pelvis','left':'chest','right':'chest'}
assert w['frames']==data['frames']
assert not bpy.data.libraries
assert sc.render.fps==w['fps']==data['fps']==60 and sc.render.fps_base==1
assert sc.frame_start==1 and sc.frame_end==N and not sc.use_preview_range
assert sc.unit_settings.scale_length==1 and abs(sc.gravity.z+9.81)<1e-5
assert w['version']==data['version'] and w['samples']==data['samples']
coat,=[o for o in sc.objects if o.get('linked_coat')]
act={k:coat for k in data['parts']}
assert len(coat.data.vertices)==data['vertices']==1176
assert len([m for o in sc.objects for m in o.modifiers if m.type=='CLOTH'])==1
assert w['reference']=='fitted.f32'
col={o['collision_for']:o for o in sc.objects if 'collision_for' in o}
assert set(act)==set(col)=={'body','left','right'}
garment={o['preview_for']:o for o in sc.objects if 'preview_for' in o}
details=[o for o in sc.objects if 'trim_for' in o]
view=list(garment.values())+details
cams=[o for o in sc.objects if o.type=='CAMERA']
limits={cam.name:1. for cam in cams}
if 'cloth_samples' in sc or garment:
    assert set(garment)==set(act) and len(details)==4
    assert sc['cut_id']=='oat' and sum(o.get('button_count',0) for o in details)==6
    assert sc.camera in cams and len(cams)==3
    assert len(sc.timeline_markers)==len(w['samples'])
    assert not [i for i in bpy.data.images if i.filepath and not i.packed_file]
    assert bpy.data.texts and sc['cloth_samples']==N
    assert all(o.hide_get() and o.hide_render for o in [*act.values(),*col.values()])
    for ob in view:
        assert ob.visible_get() and not ob.hide_render
        mod=ob.modifiers[0];assert mod.type=='NODES'
        assert any(mod[key]==act[ob.get('preview_for',ob.get('trim_for'))] for key in mod.keys() if isinstance(mod[key],bpy.types.Object))
        assert any(n.type=='SAMPLE_INDEX' for n in mod.node_group.nodes)
orig=np.fromfile(root/'fitted.f32',dtype='<f4').reshape(N,-1,3)
baked=np.fromfile(root/'solved.f32',dtype='<f4').reshape(N,-1,3)
roots=np.array([p['root'] for p in data['frames']],dtype='f')*np.array(w['drive'],dtype='f')
target=(orig+roots[:,None,:])[:,:,[0,2,1]].copy()
target[:,:,0]*=-1
info={};pieces={};segments={}
a=0
for k,d in data['parts'].items():
    b=a+d['cols']*len(d['rows']);segments[k]=slice(a,b);a=b
seam=coat.vertex_groups[coat.modifiers[0].collision_settings.vertex_group_self_collisions]
assert coat.modifiers[0].collision_settings.vertex_group_object_collisions==seam.name
excluded={v.index for v in coat.data.vertices if any(w.group==seam.index for w in v.groups)}
assert excluded==set(range(648,720)).union(range(912,984))
assert all(coat.vertex_groups[coat.modifiers[0].settings.vertex_group_mass].weight(i)==1. for i in excluded)
control=np.fromfile(root/'separate-solved.f32',dtype='<f4').reshape(N,1176,3)
assert np.isfinite(control).all()
prior=np.fromfile(root/'target.f32',dtype='<f4').reshape(N,-1,3)
assert set(segments)=={'body','left','right'}
arms=['right','left']
cross={'otherCoreFrames':[],'sleeves':[],'totalExemptVertices':len(excluded)}
for k in arms:
    cross[k]={'seamPairs':0,'outsideSeam':[],'originalOutside':0,
              'linkedDistancesMm':[],'separateDistancesMm':[]}

for k,obj in act.items():
    m=obj.modifiers[0];cache=m.point_cache
    assert m.type=='CLOTH' and m.settings.use_dynamic_mesh
    assert cache.is_baked and not cache.use_disk_cache and not cache.is_outdated,(k,cache.info)
    assert cache.frame_start==1 and cache.frame_end==N
    assert m.collision_settings.use_collision and m.collision_settings.use_self_collision
    assert m.settings.bending_stiffness>0 and m.settings.air_damping>0 and m.settings.mass>0
    assert col[k].modifiers[0].type=='COLLISION'
    assert col[k].name in m.collision_settings.collection.objects
    assert len(obj.data.shape_keys.key_blocks)==len(col[k].data.shape_keys.key_blocks)==N
    group=obj.vertex_groups[m.settings.vertex_group_mass]
    sl=segments[k]
    pins=[i-sl.start for i in range(sl.start,sl.stop) if group.weight(i)>.99999]
    assert len(pins)==(96 if k=='body' else 72)
    weights=np.array(w['parts'][k]['vertexWeights']).ravel()
    assert np.array_equal(weights,[group.weight(i) for i in range(sl.start,sl.stop)])
    assert 0<len(pins)<len(obj.data.vertices)
    faces=[tuple(i-sl.start for i in p.vertices) for p in obj.data.polygons if sl.start<=p.vertices[0]<sl.stop]
    assert len(faces)==(sl.stop-sl.start-data['parts'][k]['cols'])
    assert all(0<=i<sl.stop-sl.start for f in faces for i in f)
    contacts=[tuple(p.vertices) for p in col[k].data.polygons]
    pieces[k]=(pins,faces,contacts)
    info[k]={'pins':len(pins),'vertexCount':sl.stop-sl.start,'quality':m.settings.quality,'bake':cache.info,'collisionFrames':[],'selfFrames':[]}
# Seek backwards to rule out dependence on a forward, live solve.
out=np.empty_like(baked)
# Verify the visible, subdivided, 3.2 mm shells as well as the solver cage.
trim_data={}
display={'sleeveMaxRow':-2.,'bodyMaxRow':-2.,'intersectionsOutsideSeam':0,'sleevePairs':0}
def inspect_shells(dg):
    mesh={}
    for k,o in garment.items():
        geo=o.evaluated_get(dg).data
        if k not in trim_data:
            attr=geo.attributes['pattern_m']
            xyz=np.empty((len(geo.vertices),3),'f')
            attr.data.foreach_get('vector',xyz.ravel())
            h=xyz[:,2]/(.43 if k=='body' else .24)
            trim_data[k]=np.array([np.mean(h[list(face.vertices)]) for face in geo.polygons])
        assert len(trim_data[k])==len(geo.polygons)
        mesh[k]=BVHTree.FromObject(o,dg)
    display['sleevePairs']+=len(mesh['left'].overlap(mesh['right']))
    for k in arms:
        pairs=mesh['body'].overlap(mesh[k])
        if not pairs:continue
        i,h=np.array(pairs,dtype=int).T
        a=trim_data['body'][i];b=trim_data[k][h]
        display['sleeveMaxRow']=max(display['sleeveMaxRow'],float(max(b)))
        display['bodyMaxRow']=max(display['bodyMaxRow'],float(max(a)))
        display['intersectionsOutsideSeam']+=int(np.sum((b>-.618)|(a>-.207)))
for j in reversed(range(N)):
    sc.frame_set(j+1)
    dg=bpy.context.evaluated_depsgraph_get()
    if garment:
        inspect_shells(dg)
        full=np.concatenate([geo(o,dg) for o in view])
        assert len(full)>data['vertices'] and np.isfinite(full).all()
        for cam in cams:
            assert cam.data.type=='ORTHO'
            mat=np.array(cam.matrix_world)
            local=(full-mat[:3,3])@mat[:3,:3]
            assert np.all((-local[:,2]>cam.data.clip_start)&(-local[:,2]<cam.data.clip_end))
            span=np.max(np.abs(local[:,:2])*[1,sc.render.resolution_x/sc.render.resolution_y])
            limits[cam.name]=min(limits[cam.name],float(.5-span/cam.data.ortho_scale))
    A=geo(coat,dg);a=0
    cloth={};cores={}
    for k in data['parts']:
        x=A[segments[k]];y=geo(col[k],dg);b=a+len(x)
        assert np.isfinite(x).all()
        out[j,a:b]=x
        pins,F,Q=pieces[k]
        face=geom(x,F);core=geom(y,Q)
        cloth[k]=face;cores[k]=core
        pairs=face.overlap(core)
        if pairs:info[k]['collisionFrames'].append([j,len(pairs)])
        selfhits=[(i,h) for i,h in face.overlap(face) if i<h and not set(F[i]).intersection(F[h])]
        if selfhits:info[k]['selfFrames'].append([j,len(selfhits)])
        a=b
    # The control keeps all object and within-panel collisions. Compare the
    # first mobile ring (row 6) to the corresponding moving body surface.
    refBody=geom(control[j,:648],pieces['body'][1])
    oldBody=geom(prior[j,:648],pieces['body'][1])
    if cloth['right'].overlap(cloth['left']):cross['sleeves'].append(j)
    for k in arms:
        d=cross[k];sl=segments[k]
        def minimum(v,tree):
            return min(tree.find_nearest(p.tolist())[3] for p in v[sl][72:84])*1000.
        d['linkedDistancesMm'].append(minimum(A,cloth['body']))
        d['separateDistancesMm'].append(minimum(control[j],refBody))
        old=oldBody.overlap(geom(prior[j,sl],pieces[k][1]))
        d['originalOutside']+=int(any(r//12>=5 for _,r in old))
        for i,r in cloth['body'].overlap(cloth[k]):
            # Accept only fixed upper sleeve faces in their local armhole.
            local=i//24<=6 and i%24 in (range(14,22) if k=='right' else range(2,10))
            if r//12<5 and local:d['seamPairs']+=1
            else:d['outsideSeam'].append([j,i,r])
    for k,face in cloth.items():
        for other,core in cores.items():
            if other==k:continue
            # The sleeve's top five bands are intentionally sewn through the
            # yoke. Count all visible contact outside that exact allowance.
            pairs=face.overlap(core)
            for i,_ in pairs:
                if k!='body' and i//12<5 and other=='body':continue
                cross['otherCoreFrames'].append([j,k,other,i])
assert np.isfinite(out).all()
for k in arms:
    d=cross[k];sl=segments[k]
    A=np.array(d.pop('linkedDistancesMm')[::-1])
    B=np.array(d.pop('separateDistancesMm')[::-1])
    d.update({'firstFreeRingLinkedUnder4mm':int(sum(A<4)),
              'firstFreeRingSeparateUnder4mm':int(sum(B<4)),
              'medianExtraGapForClosestFramesMm':float(np.median((A-B)[B<4])),
              'worstLinkedAfterInitialMm':float(min(A[1:])),
              'maxDifferenceFromSeparateMm':float(norm(out[:,sl]-control[:,sl]).max()*1000)})
    print(k,'cross-panel',{name: len(v) if isinstance(v,list) else v for name,v in d.items()},flush=True)
print('Other cores',len(cross['otherCoreFrames']),cross['otherCoreFrames'][:6],flush=True)
err=float(norm(out-baked).max())
pattern=norm(orig-prior)*1000
cross['precutMaxMm']=float(pattern.max())
cross['precutRmsMm']=float(np.mean(pattern**2)**.5)
cross['bodyMaxDifferenceFromSeparateMm']=float(norm(out[:,:648]-control[:,:648]).max()*1000)
report={'engine':bpy.app.version_string,'fps':w['fps'],'frames':N,'worstCacheErrorM':err,'panels':info,'crossPanel':cross,
        'source':w['version'],'hashes':{f.name:digest(f) for f in (file,root/'wool.json',root/'target.f32',root/'solved.f32',root/'fitted.f32',root/'separate-solved.f32')}}
a=0
for k,d in data['parts'].items():
    m=len(d['rows']);n=d['cols'];b=a+n*m
    A=target[:,a:b].reshape(N,m,n,3);B=out[:,a:b].reshape(N,m,n,3)
    disp=(B-A)[:,:,:,[0,2,1]]*[-1000,1000,1000]
    table=np.array(w['parts'][k]['disp'])
    # Forward-transform the local correction vectors back to avatar space,
    # independently of the inverse rotation used in solve.py.
    yaw=np.array([f['yaw'][k] for f in data['frames']])[:,None,None]
    cs=np.cos(yaw);sn=np.sin(yaw)
    assert np.max(abs(yaw))>.01
    x=table[:,:,:,0].copy();z=table[:,:,:,2].copy()
    table[:,:,:,0]=x*cs-z*sn
    table[:,:,:,2]=z*cs+x*sn
    f1,f2=normals(A),normals(B)
    reference=prior[:,a:b].reshape(N,m,n,3)[:,:,:,[0,2,1]]*[-1,1,1]
    old=normals(reference)
    preCos=(old*f1).sum(axis=-1)/(norm(old)*norm(f1))
    assert np.min(preCos)>.3
    cosine=(f1*f2).sum(axis=-1)/(norm(f1)*norm(f2))
    diffs=np.diff(B,axis=1);ref=np.diff(A,axis=1)
    stretch=norm(diffs)/norm(ref)
    r=norm(disp)
    stats=info[k]
    stats['worstPrecutNormalDot']=float(preCos.min())
    stats.update({'pinMaxMm':float(r.reshape(N,-1)[:,pieces[k][0]].max()),
        'maxExportErrorMm':float(np.abs(table-disp).max()),'RMSmm':float(np.mean(r*r)**.5),
        'peakMm':float(r.max()),'minAreaMm2':float(norm(f2).min()*5e5),
        'maxRingEdgeChangeMm':float(np.abs(norm(diffs)-norm(ref)).max()*1000),
        'peakStretch':float(stretch.max()),'worstNormalDot':float(cosine.min()),
        'flippedTriangles':int(np.sum(cosine<=0))})
    print(k,{t:len(z) if isinstance(z,list) else z for t,z in stats.items()},flush=True)
    a=b
print('Reverse cache replay error m',err)
if garment:
    # Remove thickness and subdivision in memory only. The geometry-nodes
    # result must be the 1:1 source cage on every frame, not a second motion.
    for ob in garment.values():
        for mod in list(ob.modifiers)[1:]:
            mod.show_viewport=False
    worst=0.
    for j in range(N):
        sc.frame_set(j+1)
        dg=bpy.context.evaluated_depsgraph_get()
        vertices=np.concatenate([geo(garment[k],dg) for k in data['parts']])
        worst=max(worst,float(norm(vertices-baked[j]).max()))
    report['preview']={'visibleShells':display,'worstCageErrorM':worst,'cameraMargins':limits,'checkedFrames':N}
    print('Preview verification',report['preview'],flush=True)
    assert worst<1e-6 and min(limits.values())>.04
(root/(file.stem+'-check.json')).write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
assert err<1e-6
if garment:assert not display['intersectionsOutsideSeam'] and not display['sleevePairs']
assert cross['bodyMaxDifferenceFromSeparateMm']>1
assert not cross['sleeves'] and not cross['otherCoreFrames']
for k in arms:
    d=cross[k]
    assert not d['outsideSeam'] and d['seamPairs']>0
    assert d['firstFreeRingLinkedUnder4mm']<=1 and d['firstFreeRingSeparateUnder4mm']>100
    assert d['medianExtraGapForClosestFramesMm']>1.
    assert d['maxDifferenceFromSeparateMm']>1.
for k,s in info.items():
    assert s['peakStretch']<1.4 and s['maxRingEdgeChangeMm']<2 and s['worstNormalDot']>.3,k
    assert s['pinMaxMm']<.02 and s['maxExportErrorMm']<.002
    assert not s['collisionFrames'] and not s['selfFrames'],k
    assert not s['flippedTriangles'] and s['minAreaMm2']>1,k
    assert s['peakMm']<75 and s['peakMm']>1,k
