"""Reopen and validate mesh corners, the timed paints, root and path markers."""
import bpy,json,sys,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
ROOT=Path(__file__).resolve().parent;CACHE=ROOT/'cache'
sys.path.insert(0,str(ROOT))
from snow_shoes import check_shoes
sc=bpy.context.scene
take=json.loads(bpy.data.texts['01  动作采样.json'].as_string())
assert take==json.loads((CACHE/'take.json').read_text(encoding='utf8'))
atlas=json.loads(bpy.data.texts['02  面部绘色.json'].as_string())
assert atlas==json.loads((CACHE/'atlas.json').read_text(encoding='utf8'))
N=take['N'];S=take['sections'];frames=take['frames'];M=take['markers'];L=take['strand']
knit=take.get('knit',{'kind':17,'scale':.375,'corners':0})
wool=take.get('wool',{'kind':18,'scale':.375,'corners':0})
has_yarn=(knit['corners']+wool['corners'])>0
display={'cape':'coatDetails'}
assert (N,take['fps'])==(100,48) and (L['seed'],L['guide'])==(10,19)
assert take['prerollSeconds']==2 and M['press']==13
assert all(abs(r['t']-(take['prerollSeconds']+i/48))<1.e-10 for i,r in enumerate(frames))
assert take['windScale']==0 and all(r['wind']==0 and r['airflow']['gust']==0 for r in frames)
for channel in ('bakedHair','bakedScarf'):
    assert min(r[channel] for r in frames)<-.03 and max(r[channel] for r in frames)>.03
assert (sc.frame_start,sc.frame_end,sc.render.fps)==(1,N,take['fps'])
assert sorted(m.frame for m in sc.timeline_markers)==sorted(M.values())
assert M['apex']<M['contact']<M['land']<M['low']<M['settle']<N
assert M['apex']<M['rise']<M['low']
assert M['settle']-M['low']>2
# The force of shoulder contact peaks near maximum load. Compare the
# isolated joint impulse with touch-down and the full response with the
# visible lock. Each peak must reverse direction on the sampled curve.
J=take['inertial']
assert abs(J['rise']-M['contact'])<=2 and abs(M['rise']-M['land'])<=2
assert J['rise']<=M['rise'] and J['low']<=M['low'] and abs(J['settle']-M['settle'])<=2
assert abs(take['pressure']-M['land'])<=2 and frames[take['pressure']-1]['pressure']>.9
for field,events in [('back',M),('lag',J),('response',take['response'])]:
    assert M['apex']<events['rise']<events['low']<events['settle']<N
    for key,sign in [('rise',1),('low',-1),('settle',1)]:
        i=events[key]-1
        if field=='response':assert abs(i+1-M[key])<=2
        # Require a real change of direction, checking both neighbours.
        assert all((frames[i][field]-frames[i+j][field])*sign>0 for j in (-1,1)),(key,field)
table=bpy.data.texts['03  发梢测量.csv'].as_string()
samples=np.array([[float(col) for col in row.split(',')] for row in table.strip().splitlines()[1:]])
assert samples.shape==(N,7)
def packed_images():
    images=[im for im in bpy.data.images if im.source=='FILE' and im.users]
    for im in images:
        name=im.filepath.replace('\\','/').rsplit('/',1)[-1]
        assert im.packed_file and im.packed_file.data==(CACHE/name).read_bytes(),name
    if has_yarn:
        grain=next(im for im in images if im.name=='纤维  |  Grain')
        assert grain.colorspace_settings.name=='Non-Color' and tuple(grain.size)==(256,256)
        texels=np.empty(256*256*4,dtype='f4');grain.pixels.foreach_get(texels)
        actual=np.rint(texels[::4]*255).astype('u1')
        assert np.array_equal(actual,np.fromfile(CACHE/'grain.u8',dtype='u1'))
    return images
parts={o['source']:o for o in sc.objects if 'source' in o}
assert len(packed_images())==1+has_yarn+sum(bool(o.modifiers) for o in parts.values())
assert len(parts['coat'].vertex_groups)==len(take['body'])
cameras=[ob for ob in sc.objects if ob.type=='CAMERA']
tracks={o['track']:o for o in sc.objects if 'track' in o}
extras={a for a,b in [('face','hair'),('hair','end'),('scarf','tail'),('tail','face'),('cape','scarf')] if S[b]>S[a]}
assert set(parts)==extras|{'coat'} and len(cameras)==3 and set(tracks)=={'head','pin','tip'}
assert sum(len(o.data.polygons) for o in parts.values())==S['end']
group=next(c for c in sc.collection.children if c.name.startswith('02'))
assert group.hide_render
bpy.context.view_layer.layer_collection.children[group.name].hide_viewport=False
xyz=np.memmap(CACHE/'points.f32',mode='r',dtype='<f4',shape=(N,S['end']*3,3))
rgb=np.memmap(CACHE/'paint.u8',mode='r',dtype='u1',shape=(N,S['end']*3,3))
source=np.memmap(CACHE/'palette.f32',mode='r',dtype='<f4',shape=(S['end']*3,6))
kinds=np.fromfile(CACHE/'kind.u8',dtype='u1')
cloth=kinds==knit['kind']
textiles=(('Knit',knit),('Wool',wool))
for layer,fabric in textiles:
    assert np.count_nonzero(kinds==fabric['kind'])==fabric['corners']
def validate_surface(me,a,b,layer,fabric):
    mask=kinds[a:b]==fabric['kind']
    if not mask.any():return
    slots=np.empty(len(me.polygons),dtype='i4')
    me.polygons.foreach_get('material_index',slots)
    slot=next(i for i,m in enumerate(me.materials) if m.get('gameKind')==fabric['kind'])
    assert np.array_equal(np.repeat(slots==slot,3),mask)
    material=me.materials[slot]
    tex=[n for n in material.node_tree.nodes if n.type=='TEX_IMAGE']
    assert len(tex)==3 and all(n.image.name=='纤维  |  Grain' for n in tex)
    buf=np.empty((len(me.loops),2),dtype='f4')
    me.uv_layers[layer].data.foreach_get('uv',buf.ravel())
    encoded=source[a:b,3:6][mask]
    t=buf[mask]
    bias=fabric.get('offset',[0,0])
    assert np.allclose(t,(encoded[:,1:]-encoded[:,:1]-bias)/fabric['scale'],atol=.00001)
    assert t.min()>-.0001 and t.max()<1.0001
    if layer=='Wool':return
    assert t[:,0].min()<.0001 and t[:,0].max()>.9999
    # The last column has a second loop UV at the same vertex, not a
    # shortcut across the full circumference of the leg.
    assert np.ptp(t[:,0].reshape(-1,3),axis=1).max()<.25
    vertices=np.empty(len(me.loops),dtype='i4')
    me.loops.foreach_get('vertex_index',vertices)
    indices=vertices[mask]
    assert set(indices[t[:,0]<.0001])==set(indices[t[:,0]>.9999])
def validate_fabric(me,a,b):
    for layer,fabric in textiles:validate_surface(me,a,b,layer,fabric)
indices={}
for name,o in parts.items():
    me=o.data
    assert len(me.shape_keys.key_blocks)==N
    loops=np.empty(len(me.loops),dtype='i4');me.loops.foreach_get('vertex_index',loops)
    a=o['offset'];b=a+len(loops);indices[name]=(a,b,loops)
    if name=='coat':
        for i,(start,end) in enumerate(take['body']):
            group={v.index for v in me.vertices if any(g.group==i and g.weight==1 for g in v.groups)}
            assert group==set(loops[3*S[start]-a:3*S[end]-a]),start
    if name=='face':
        uv=np.empty((len(loops),2),dtype='f4')
        me.uv_layers['Portrait'].data.foreach_get('uv',uv.ravel())
        uv[:,1]=1.-uv[:,1]
        assert np.allclose(uv,source[a:b,3:5]/255.,atol=1.e-6)
def convert(co):return Vector((-co[0],co[2],co[1]))
maximum=paint_error=track_error=ring_error=curve_error=0.
extents={c.name:[1,1,0,0] for c in cameras}
footwear={name:[] for name,end in take['body'] if name in ('rightFlat','leftFlat')}
cuts={start:(3*S[start],3*S[end]) for start,end in take['body']}
wrists={side:{'sharedPoints':len(pairs),'maxGapMetres':0.,'maxCuffCentreErrorMetres':0.}
        for side,pairs in take.get('wrists',{}).items()}
def inspect_wrists(co,loops,offset,matrix,record):
    for side,report in wrists.items():
        ring=np.asarray(take['wrists'][side],dtype='i4')
        assert ring.shape==(18,2)
        for column,suffix in enumerate(('Sleeve','Hand')):
            start,stop=cuts[side+suffix]
            assert ring[:,column].min()>=start and ring[:,column].max()<stop
        points=co[loops[ring-offset]].astype('f8')
        gap=float(np.linalg.norm(points[:,0]-points[:,1],axis=1).max())
        anchor=matrix@Vector(points[:,1].mean(axis=0))
        actual=record['hands'][side]
        error=(anchor-convert(actual['cuff'])).length
        assert 0.<(anchor-convert(actual['wrist'])).length<.04
        assert max(gap,error)<1.e-6,(side,record['f'],gap,error)
        report['maxGapMetres']=max(report['maxGapMetres'],gap)
        report['maxCuffCentreErrorMetres']=max(report['maxCuffCentreErrorMetres'],error)
previous_normals={}
areas={k:[] for k,_ in textiles}
turns={k:[] for k,_ in textiles}
abrupt={k:[] for k,_ in textiles}
def inspect_fabric_motion(layer,fabric,co,loops,a,b,frame):
    mask=kinds[a:b]==fabric['kind']
    if not mask.any():return
    tri=co[loops[mask]].reshape(-1,3,3).astype('f8')
    normals=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
    lengths=np.linalg.norm(normals,axis=1)
    assert lengths.min()>1.e-10,('Collapsed fabric',layer,frame)
    areas[layer].append(float(lengths.min()*5.e5))
    normals/=lengths[:,None]
    key=layer,a
    if key in previous_normals:
        dots=np.sum(previous_normals[key]*normals,axis=1)
        angle=float(np.degrees(np.arccos(np.clip(dots.min(),-1,1))))
        turns[layer].append((angle,frame))
        if dots.min()<0:
            faces=np.flatnonzero(mask[::3])+a//3
            abrupt[layer].append({'frame':frame,'triangles':faces[dots<0].tolist()})
    previous_normals[key]=normals
def motion_summary(layer):
    angle,frame=max(turns[layer],key=lambda pair:pair[0])
    return {'minTriangleAreaMm2':round(min(areas[layer]),5),'maxFrameNormalTurnDegrees':round(angle,5),
        'maxTurnFrame':frame,'turnsOver90Degrees':abrupt[layer]}
covered=['rightLeg','leftLeg','hips']+[k for k in ('rightShorts','leftShorts') if k in S]
hands=[side+'Hand' for side in wrists]
boundaries=set(covered+hands)|{'top'}
tested=boundaries.issubset(cuts)
crossings=[];hand_contacts=[];surface_faces={}
# The hair roots meet the head and the wrapped collar intentionally.
# Compare the loose lengths against the same independent pieces as the
# game. Include the free scarf tail but not the collar attachment.
hair_peers=['top']+hands+[key for key in ('rightSleeve','leftSleeve') if key in cuts]
boundaries.update(hair_peers)
if 'tail' in parts:hair_peers.append('tail')
hair_contacts=[]
def inspect_layers(co,loops,offset,frame):
    # Check triangle against triangle. A vertex-only clearance test can miss
    # a hem that cuts through a bent thigh between two neighbouring rings.
    layers={}
    for name in boundaries:
        first,last=cuts[name]
        if name not in surface_faces:
            surface_faces[name]=np.arange(last-first).reshape(-1,3).tolist()
        pts=co[loops[first-offset:last-offset]]
        layers[name]=BVHTree.FromPolygons(pts.tolist(),surface_faces[name],all_triangles=True)
    for key in covered+hands:
        pairs=layers['top'].overlap(layers[key])
        contacts=hand_contacts if key in hands else crossings
        if pairs:contacts.append({'frame':frame,'section':key,'pairs':len(pairs)})
    return layers
for i,r in enumerate(frames):
    sc.frame_set(i+1)
    dg=bpy.context.evaluated_depsgraph_get()
    for key,o in tracks.items():
        pos=o.evaluated_get(dg).matrix_world.translation
        track_error=max(track_error,(pos-convert(r[key])).length)
    assert abs(r['back']-r['local'][2])<1.e-10
    assert abs(r['lag']-r['back']+r['reference'][2])<1.e-10
    assert abs(r['response']-r['back']+r['baseline'])<1.e-10
    values=np.array([r['back'],r['reference'][2],r['lag'],r['baseline'],r['response']])*1000.
    ball=tracks['tip'].evaluated_get(dg)
    channels=np.array([ball[k] for k in ('back_mm','reference_mm','lag_mm','baseline_mm','response_mm')])
    curve_error=max(curve_error,float(np.abs(channels-values).max()))
    assert np.max(np.abs(samples[i]-np.r_[i+1,r['sec'],values]))<.00001
    pts=[];loose={}
    for name,o in parts.items():
        a,b,loops=indices[name]
        obj=o.evaluated_get(dg)
        me=obj.data
        assert len(me.loops)==len(loops)
        co=np.empty((len(me.vertices),3),dtype='f4')
        me.vertices.foreach_get('co',co.ravel())
        assert np.isfinite(co).all()
        mat=obj.matrix_world
        if name=='coat' and wrists:inspect_wrists(co,loops,a,mat,r)
        if name=='coat' and tested:loose.update(inspect_layers(co,loops,a,i+1))
        if name in ('hair','tail'):
            if name not in surface_faces:surface_faces[name]=loops.reshape(-1,3).tolist()
            loose[name]=BVHTree.FromPolygons(co.tolist(),surface_faces[name],all_triangles=True)
        if has_yarn:
            validate_fabric(me,a,b)
            for layer,fabric in textiles:inspect_fabric_motion(layer,fabric,co,loops,a,b,i+1)
        assert abs(mat.translation.z-r['root'])<1.e-6
        if name=='hair':
            for key,indices_key in [('tip','corners'),('pin','pinCorners')]:
                ring=np.array(take[indices_key])-a
                assert len(ring)==12 and ring.min()>=0 and ring.max()<len(loops)
                centre=mat@Vector(co[loops[ring[[0,9]]]].mean(axis=0))
                pos=tracks[key].evaluated_get(dg).matrix_world.translation
                ring_error=max(ring_error,(pos-centre).length)
        diff=co[loops]-xyz[i,a:b][:,[0,2,1]]*np.array([-1.,1.,1.],dtype='f4')
        err=float(np.abs(diff).max());maximum=max(maximum,err)
        assert err<1.e-6,(i+1,name,err)
        if name=='coat' and len(footwear)==2:
            # Measure the evaluated soles independently of the character root.
            # Each section can have its own topology and its own vertex count.
            for shoe,heights in footwear.items():
                first,last=cuts[shoe]
                heights.append(float(co[loops[first-a:last-a],2].min())+float(mat.translation.z))
            lowest=min(heights[-1] for heights in footwear.values())
            assert abs(lowest-r['sole'])<1.e-6 and lowest>=-1.e-6,(i+1,lowest,r['sole'])
        if name!='face':
            values=np.empty((len(me.loops),4),dtype='f4')
            me.color_attributes['Paint'].data.foreach_get('color_srgb',values.ravel())
            error=float(np.abs(values[:,:3]*255.-rgb[i,a:b]).max())
            paint_error=max(paint_error,error)
            assert error<.15,(i+1,name,error)
        else:
            tree=me.materials[0].node_tree
            off=tree.nodes['逐帧绘色  |  Exposure'].inputs[1].default_value
            row,col=divmod(atlas['order'][i],atlas['cols'])
            assert max(abs(off[0]-col/atlas['cols']),abs(off[1]-1+(row+1)/atlas['rows']))<1.e-6
        co[:,2]+=r['root'];pts.append(co)
    if tested:
        for key in hair_peers:
            pairs=loose['hair'].overlap(loose[key])
            if pairs:hair_contacts.append({'frame':i+1,'section':key,'pairs':len(pairs)})
    world=np.concatenate(pts)
    # All 3 orthographic views must retain the soles and the moving tips.
    for camera in cameras:
        c=camera.data;view=np.array(camera.matrix_world.inverted(),dtype='f4')
        scale=c.ortho_scale
        uv=world@view[:2,:3].T+view[:2,3]
        uv=uv/np.array([scale*sc.render.resolution_x/sc.render.resolution_y,scale])+.5
        u,v=uv.min(axis=0);x,y=uv.max(axis=0)
        ext=extents[camera.name]
        extents[camera.name]=[float(min(ext[0],u)),float(min(ext[1],v)),float(max(ext[2],x)),float(max(ext[3],y))]
        assert min(u,v,1-x,1-y)>.01,(camera.name,i,u,v,x,y)
assert max(track_error,ring_error)<1.e-6 and curve_error<.0001
def value(key,field):return round(frames[M[key]-1][field]*1000.,5)
study={'lock':L,'windScale':take['windScale'],'prerollSeconds':take['prerollSeconds'],
       'clothAnglesRad':{k:[min(r[k] for r in frames),max(r[k] for r in frames)] for k in ('bakedHair','bakedScarf')},
       'peakBackMm':value('rise','back'),'minimumBackMm':value('low','back'),
       'firstReboundMm':value('settle','back'),'reboundTravelMm':round(value('settle','back')-value('low','back'),5),
       'msToRebound':round(1000*(M['settle']-M['low'])/take['fps'],5),
       'relativeToControlMm':{key:value(key,'lag') for key in ('rise','low','settle')},
       'inertialMarkers':take['inertial'],'responseMarkers':take['response'],'peakPressure':take['pressure'],
       'responseExtremaMm':{k:round(frames[f-1]['response']*1000.,5) for k,f in take['response'].items()},
       'inertialExtremaMm':{k:round(frames[f-1]['lag']*1000.,5) for k,f in take['inertial'].items()},
       'maxRingErrorMetres':ring_error,'maxCurveErrorMm':curve_error}
assert study['peakBackMm']-study['minimumBackMm']>15 and study['reboundTravelMm']>5
out={'version':bpy.app.version_string,'frames':N,'fps':sc.render.fps,'triangles':S['end'],
     'cornersTested':S['end']*3*N,'maxVertexErrorMetres':maximum,'maxChannelError255':paint_error,
     'maxTrackingErrorMetres':track_error,'camerasUV':extents,'markers':take['markers'],'strandStudy':study,
     'packedImages':[im.name for im in bpy.data.images if im.packed_file]}
if len(footwear)==2:
    out['soleHeightMm']={shoe:{'minimum':round(min(h)*1000,4),'minimumFrame':int(np.argmin(h))+1,
        'markers':{key:round(h[f-1]*1000,4) for key,f in M.items()}} for shoe,h in footwear.items()}
if knit['corners']:
    dye=rgb[:,cloth,0]
    out['knit']={'corners':knit['corners'],'changingDyeCorners':int(np.count_nonzero(np.ptp(dye,axis=0))),
         'greyRange':[int(dye.min()),int(dye.max())],'texture':[256,256],'uvFramesChecked':N,
         'maxSourceUVDrift':knit.get('maxUVDrift'),**motion_summary('Knit')}
if wool['corners']:
    paint=rgb[:,kinds==wool['kind'],:].astype('i2')
    assert wool['offset']==[3,10] and ((paint[:,:,1:]-paint[:,:,:1])==wool['offset']).all()
    dye=paint[:,:,0]
    out['wool']={'corners':wool['corners'],'changingDyeCorners':int(np.count_nonzero(np.ptp(dye,axis=0))),
        'lightRange':[int(dye.min()),int(dye.max())],'offset':wool['offset'],'texture':[256,256],
        'uvFramesChecked':N,'maxSourceUVDrift':wool['maxUVDrift'],**motion_summary('Wool')}
if tested:
    out['hairClearance']={'frames':N,'sections':hair_peers,'pairsTested':N*len(hair_peers),
                          'intersections':hair_contacts}
    out['coatClearance']={'frames':N,'pairsTested':N*len(covered),'intersections':crossings}
    if hands:out['handClearance']={'frames':N,'pairsTested':N*len(hands),'intersections':hand_contacts}
if wrists:out['wrists']=wrists
out['shoeMaterials']=check_shoes(parts,kinds,S)

# Reopen the lightweight study separately. Its body is split into editable
# objects, so reconstruct the indexed corner stream by the original offsets.
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'松雪-服装检查.blend'),load_ui=False,use_scripts=False)
sc=bpy.context.scene
assert sc.frame_start==sc.frame_end==1
assert not bpy.data.actions and not bpy.data.shape_keys
assert json.loads(sc['sampling'])=={'version':take['version'],'sections':S,'body':take['body']}
images=packed_images()
assert len(images)==1+has_yarn and any(tuple(im.size)==(1024,1024) for im in images)
pieces={o['source']:o for o in sc.objects if 'source' in o}
assert set(pieces)==extras|{key for key,_ in take['body']}
coords=np.empty((S['end']*3,3),dtype='f4')
occupied=np.zeros(len(coords),dtype=bool)
error=0.
for key,o in pieces.items():
    assert not o.modifiers and not o.animation_data and o['neutralFrame']==1
    me=o.data
    a=o['offset'];b=a+len(me.loops)
    assert a==S[key]*3 and not occupied[a:b].any()
    occupied[a:b]=True
    validate_fabric(me,a,b)
    verts=np.empty((len(me.vertices),3),dtype='f4');me.vertices.foreach_get('co',verts.ravel())
    loops=np.empty(len(me.loops),dtype='i4');me.loops.foreach_get('vertex_index',loops)
    mat=np.array(o.matrix_world,dtype='f4')
    coords[a:b]=verts[loops]@mat[:3,:3].T+mat[:3,3]
    if key=='face':
        uv=np.empty((len(loops),2),dtype='f4')
        me.uv_layers['Portrait'].data.foreach_get('uv',uv.ravel())
        uv[:,1]=1-uv[:,1]
        assert np.allclose(uv,source[a:b,3:5]/255.,atol=1.e-6)
    else:
        paint=np.empty((len(loops),4),dtype='f4')
        me.color_attributes['Paint'].data.foreach_get('color_srgb',paint.ravel())
        error=max(error,float(np.abs(paint[:,:3]*255.-rgb[0,a:b]).max()))
assert occupied.all() and error<.15
assert check_shoes(pieces,kinds,S)==out['shoeMaterials']
for side,report in wrists.items():
    ring=np.asarray(take['wrists'][side],dtype='i4')
    endpoints=coords[ring]
    gap=float(np.linalg.norm(endpoints[:,0]-endpoints[:,1],axis=1).max())
    assert gap<1.e-6
    report['neutralGapMetres']=gap
    report['handTriangles']=len(pieces[side+'Hand'].data.polygons)
ankles={}
for side in ('right','left'):
    if side+'Instep' not in pieces:continue
    leg=pieces[side+'Leg'].data;toe=pieces[side+'Instep'].data
    common={tuple(v.co) for v in leg.vertices}&{tuple(v.co) for v in toe.vertices}
    normals={}
    for mesh in (leg,toe):
        for i,loop in enumerate(mesh.loops):
            p=tuple(mesh.vertices[loop.vertex_index].co)
            if p in common:normals.setdefault(p,[]).append(tuple(mesh.corner_normals[i].vector))
    assert len(normals)==len(common)>2
    spread=max(float(np.ptp(values,axis=0).max()) for values in normals.values())
    assert spread<.001,(side,spread)
    ankles[side]={'sharedPoints':len(common),'maxNormalComponentDifference':spread}
expected=xyz[0][:,[0,2,1]]*np.array([-1.,1.,1.],dtype='f4')
expected[:,2]+=frames[0]['root']
neutral_error=float(np.abs(coords-expected).max())
assert neutral_error<1.e-6
framing={}
for camera in (o for o in sc.objects if o.type=='CAMERA'):
    selected=coords
    if camera.name.endswith('Knit'):
        if 'rightLeg' not in S or 'top' not in S:continue
        selected=coords[3*S['rightLeg']:3*S['top']]
    if camera.name.endswith('Coat'):
        selected=np.concatenate((coords[kinds==18],coords[kinds==16],coords[[coords[:,2].argmax()]]))
    if camera.name.endswith('Flats'):
        selected=np.concatenate([coords[first:last] for name,(first,last) in cuts.items() if name in footwear])
    scale=camera.data.ortho_scale
    view=np.array(camera.matrix_world.inverted(),dtype='f4')
    uv=(selected@view[:2,:3].T+view[:2,3])/np.array([scale*sc.render.resolution_x/sc.render.resolution_y,scale])+.5
    u,v=uv.min(axis=0);x,y=uv.max(axis=0)
    assert min(u,v,1-x,1-y)>.01,(camera.name,u,v,x,y)
    framing[camera.name]=[float(t) for t in (u,v,x,y)]
assert len(framing)==4+int('rightLeg' in S and 'top' in S)+int(wool['corners']>0)+int('rightShorts' in S)+bool(wrists)
out['wardrobe']={'frame':1,'parts':{display.get(name,name):len(ob.data.polygons) for name,ob in pieces.items()},
    'maxVertexErrorMetres':neutral_error,'maxChannelError255':error,'camerasUV':framing,'ankles':ankles,
    'packedImages':[im.name for im in images]}
(ROOT/'verified.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
(ROOT/'strand.csv').write_text(table,encoding='utf8')
print('VERIFIED',json.dumps(out,ensure_ascii=False),flush=True)
