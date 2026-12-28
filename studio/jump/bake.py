"""Build the animated and neutral-light wardrobe editions of the winter knit study."""
import bpy, json, math, struct, zlib, sys
import numpy as np
from pathlib import Path
from mathutils import Vector
from bpy_extras.anim_utils import action_get_channelbag_for_slot
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/'jump'))
from snow_shoes import apply_shoes
CACHE=ROOT/'cache'
take=json.loads((CACHE/'take.json').read_text(encoding='utf8'))
atlas=json.loads((CACHE/'atlas.json').read_text(encoding='utf8'))
F=take['frames'];N=len(F);S=take['sections'];FPS=take['fps'];M=take['markers'];L=take['strand']
assert N==take['N']==len(atlas['order'])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.name='松雪  ·  跳跃检查'
sc.frame_start=1;sc.frame_end=N
sc.unit_settings.system='METRIC'
sc.render.fps=FPS;sc.render.fps_base=1
sc.render.resolution_x=720;sc.render.resolution_y=960;sc.render.resolution_percentage=100
sc.render.engine='CYCLES';sc.cycles.device='CPU'
sc.cycles.samples=8;sc.cycles.use_denoising=False;sc.cycles.max_bounces=0
sc.cycles.use_adaptive_sampling=False;sc.cycles.use_light_tree=False
sc.render.use_motion_blur=False;sc.render.use_persistent_data=True
sc.render.image_settings.file_format='PNG';sc.render.filepath='//render/Jump-'
sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
def collection(name):
    c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
def obj(col,name,data=None):
    a=bpy.data.objects.new(name,data);col.objects.link(a);return a
cast=collection('01   角色  |  Performance')
tracks=collection('02   检查轨迹  |  Paths')
stage=collection('03   地面  |  Stage')
cams=collection('04   正交机位  |  Cameras')
def curves(o,kind='LINEAR',title=''):
    a=o.animation_data
    if not a:return
    bag=action_get_channelbag_for_slot(a.action,a.action_slot)
    if title:a.action.name=title
    for c in bag.fcurves:
        for k in c.keyframe_points:k.interpolation=kind
def geom(a):
    p=np.ascontiguousarray(np.asarray(a,dtype='f4')[...,[0,2,1]])
    p[...,0]*=-1
    return p
def node(tree,kind,x,y,label=''):
    n=tree.nodes.new(kind);n.location=(x,y)
    if label:n.name=n.label=label
    return n
def mat(name):
    a=bpy.data.materials.new(name);a.use_nodes=True
    t=a.node_tree;t.nodes.clear()
    out=node(t,'ShaderNodeOutputMaterial',580,0)
    emit=node(t,'ShaderNodeEmission',350,0)
    t.links.new(emit.outputs[0],out.inputs['Surface'])
    return a,t,emit
def plain(name,c):
    a,t,emit=mat(name);emit.inputs[0].default_value=(*c,1.)
    a.diffuse_color=(*c,1.)
    return a
def picture(path,title):
    im=bpy.data.images.load(str(path));im.name=title;im.pack()
    im.filepath='//packed/'+path.name
    assert im.packed_file is not None
    return im
face=picture(CACHE/'faces.png','面部原画  |  1024 px × %d'%(max(atlas['order'])+1))
assert tuple(face.size)==(atlas['cols']*1024,atlas['rows']*1024)
def paint(name,portrait,still=False,fabric_kind=0):
    a,t,emit=mat(name)
    if portrait and still:
        uv=node(t,'ShaderNodeTexCoord',-820,235)
        s=node(t,'ShaderNodeTexImage',-546,235,'面部  |  Portrait')
        s.image=standing;s.extension='EXTEND'
        t.links.new(uv.outputs['UV'],s.inputs[0])
    elif portrait:
        uv=node(t,'ShaderNodeTexCoord',-1200,235)
        size=node(t,'ShaderNodeVectorMath',-1000,235,'画幅  |  Plate size');size.operation='MULTIPLY'
        size.inputs[1].default_value=(1./atlas['cols'],1./atlas['rows'],1.)
        offset=node(t,'ShaderNodeVectorMath',-780,235,'逐帧绘色  |  Exposure');offset.operation='ADD'
        shift=offset.inputs[1];prev=None
        for i,cell in enumerate(atlas['order'],1):
            if cell==prev:continue
            row,col=divmod(cell,atlas['cols'])
            shift.default_value=(col/atlas['cols'],1-(row+1)/atlas['rows'],0.)
            for j in (0,1):shift.keyframe_insert('default_value',index=j,frame=i)
            prev=cell
        curves(t,'CONSTANT','面部原画  |  Exposure')
        s=node(t,'ShaderNodeTexImage',-546,235,'眼神与口型  |  Portrait')
        s.image=face;s.extension='EXTEND'
        t.links.new(uv.outputs['UV'],size.inputs[0]);t.links.new(size.outputs[0],offset.inputs[0])
        t.links.new(offset.outputs[0],s.inputs['Vector'])
    else:
        s=node(t,'ShaderNodeAttribute',-460,235,'手绘色  |  Paint');s.attribute_name='Paint'
    # An even two-tone light makes knee flexion and fine flyaways legible.
    # Both sides of a ribbon must have a readable contour.
    gn=node(t,'ShaderNodeNewGeometry',-700,-172)
    dot=node(t,'ShaderNodeVectorMath',-478,-172);dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=(.29,-.56,.77)
    t.links.new(gn.outputs['Normal'],dot.inputs[0])
    shade=node(t,'ShaderNodeValToRGB',-238,-172,'雪面反光  |  Fill')
    shade.color_ramp.interpolation='EASE'
    shade.color_ramp.elements[0].position=.07
    shade.color_ramp.elements[0].color=(.76,.72,.81,1) if portrait else (.65,.70,.86,1)
    shade.color_ramp.elements[1].position=.74
    shade.color_ramp.elements[1].color=(1.1,1.025,.99,1.)
    if still:
        # Neutral illumination leaves the original cool/warm knit differences visible.
        shade.color_ramp.elements[0].color=(.725,.725,.725,1.)
        shade.color_ramp.elements[1].color=(1.065,1.065,1.065,1.)
    tint=node(t,'ShaderNodeMixRGB',95,25);tint.blend_type='MULTIPLY';tint.inputs[0].default_value=1.
    t.links.new(dot.outputs['Value'],shade.inputs['Fac'])
    tone=s.outputs['Color']
    if fabric_kind:
        # Keep the wool's coordinates on the mesh. World-space textures slip
        # across the leg when the knee folds or the foot rolls on landing.
        a['gameKind']=fabric_kind
        if not still and fabric_kind==17:
            shade.color_ramp.elements[0].color=(.748,.783,.861,1.)
            shade.color_ramp.elements[1].color=(1.13,1.026,.97,1.)
        if not still and fabric_kind==18:
            shade.color_ramp.elements[0].color=(.59,.64,.78,1.)
            shade.color_ramp.elements[1].color=(1.31,1.17,1.04,1.)
        if fabric_kind==17:
            for e in shade.color_ramp.elements:
                e.color=(*(e.color[i]*v**2.2 for i,v in enumerate((.983,.996,1.055))),1.)
        s.location=(-1270,370)
        tone=jersey(t,tone,still,fabric_kind)
    t.links.new(tone,tint.inputs[1]);t.links.new(shade.outputs['Color'],tint.inputs[2])
    t.links.new(tint.outputs[0],emit.inputs[0])
    return a
def wool_grain():
    key='纤维  |  Grain'
    if key in bpy.data.images:return bpy.data.images[key]
    raw=np.fromfile(CACHE/'grain.u8',dtype='u1').reshape(256,256)
    buf=bytearray(b'\x89PNG\r\n\x1a\n')
    buf+=chunk(b'IHDR',struct.pack('>2I5B',256,256,8,0,0,0,0))
    buf+=chunk(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in raw[::-1]),6))
    buf+=chunk(b'IEND',b'')
    path=CACHE/'grain.png';path.write_bytes(buf)
    im=picture(path,key);im.colorspace_settings.name='Non-Color'
    return im
def jersey(t,base,still,material):
    # The game's loop pattern and its three heather scales.
    # Rebuild them with editable nodes and the same repeating byte texture.
    def scalar(label,op,x,y,*args):
        n=node(t,'ShaderNodeMath',x,y,label);n.operation=op
        for sock,val in zip(n.inputs,args):
            if isinstance(val,(int,float)):sock.default_value=val
            else:t.links.new(val,sock)
        return n.outputs[0]
    def smooth(label,x,y,signal,a,b,lo,hi):
        n=node(t,'ShaderNodeMapRange',x,y,label)
        n.interpolation_type='SMOOTHSTEP'
        for k,value in [('From Min',a),('From Max',b),('To Min',lo),('To Max',hi)]:n.inputs[k].default_value=value
        t.links.new(signal,n.inputs['Value'])
        return n.outputs[0]
    felt=material==18
    layer=fibres[material]['layer']
    uv=node(t,'ShaderNodeUVMap',-3230,1120,'随形织物  |  '+layer+' UV')
    uv.uv_map=layer
    axes=node(t,'ShaderNodeSeparateXYZ',-3020,1120)
    t.links.new(uv.outputs[0],axes.inputs[0])
    u,v=axes.outputs[0],axes.outputs[1]
    p=scalar('纬向  |  Weft','MULTIPLY',-2540,1370,u,271. if felt else 138.)
    q=scalar('经向  |  Warp','MULTIPLY',-2540,1090,v,198. if felt else 246.)
    yarn=wool_grain()
    def sample(row,scale,swap=False):
        vec=node(t,'ShaderNodeCombineXYZ',-2180,row)
        for i,sig in enumerate((q,p) if swap else (p,q)):t.links.new(sig,vec.inputs[i])
        freq=node(t,'ShaderNodeVectorMath',-1970,row);freq.operation='SCALE'
        freq.inputs['Scale'].default_value=scale/256.
        t.links.new(vec.outputs[0],freq.inputs[0])
        tex=node(t,'ShaderNodeTexImage',-1740,row,'纤维  |  × %.2f'%scale)
        tex.image=yarn;tex.interpolation='Linear';tex.extension='REPEAT'
        t.links.new(freq.outputs[0],tex.inputs[0])
        return tex.outputs['Color']
    fine=scalar('','MULTIPLY',-1430,1770,sample(1770,1.),.47)
    mid=scalar('','MULTIPLY_ADD',-1210,1370,sample(1370,2.22 if felt else 1.63,True),.29 if felt else .32,fine)
    mixed=scalar('混纺  |  Heather','MULTIPLY_ADD',-995,970,sample(970,.41 if felt else .38),.24 if felt else .21,mid)
    lint=scalar('','SUBTRACT',-790,970,mixed,.5)
    if felt:
        # Brushed wool has a soft, broken nap without regular stitch ribs.
        facing=node(t,'ShaderNodeLayerWeight',-995,1550,'绒面  |  Grazing')
        loft=smooth('起绒  |  Loft',-735,1550,facing.outputs['Facing'],.59,.97,1.,.906)
        bias=scalar('细粒  |  Nap','MULTIPLY',-540,930,lint,.08428 if still else .054)
        dye=node(t,'ShaderNodeGamma',-1040,395);dye.inputs[1].default_value=1./2.2
        t.links.new(base,dye.inputs[0])
        pigment=node(t,'ShaderNodeMixRGB',-780,445);pigment.blend_type='ADD'
        pigment.inputs[0].default_value=1.
        t.links.new(dye.outputs[0],pigment.inputs[1]);t.links.new(bias,pigment.inputs[2])
        wool=node(t,'ShaderNodeMixRGB',-450,535,'烟灰毛呢  |  Wool')
        wool.blend_type='MULTIPLY';wool.inputs[0].default_value=1.
        t.links.new(pigment.outputs[0],wool.inputs[1]);t.links.new(loft,wool.inputs[2])
        result=node(t,'ShaderNodeGamma',-210,430);result.inputs[1].default_value=2.2
        t.links.new(wool.outputs[0],result.inputs[0])
        return result.outputs[0]
    theta=scalar('圆周  |  Turn','MULTIPLY',-2810,640,u,math.tau)
    wales=scalar('纵行  |  Wales','MULTIPLY',-2400,590,theta,94.)
    courses=scalar('横列  |  Courses','MULTIPLY',-2400,350,v,math.tau*201.)
    rib=scalar('','COSINE',-2190,590,wales)
    row=scalar('','SINE',-2190,350,courses)
    wave=scalar('','MULTIPLY_ADD',-1980,350,row,.3,.7)
    loop=scalar('线圈  |  Loop','MULTIPLY',-1770,590,rib,wave)
    # The oblique jump camera covers 3.53 m at 960 pixels. A full yarn
    # cycle falls below pixel resolution, matching the game's distant LOD.
    stitch=scalar('织纹  |  Detail','MULTIPLY',-1460,590,loop,.009 if still else 0.)
    reverse=scalar('','SUBTRACT',-1450,2180,1.,u)
    side=scalar('','MINIMUM',-1220,2180,u,reverse)
    fade=smooth('接缝  |  Seam',-990,2180,side,0.,.043,0.,1.)
    lint=scalar('','MULTIPLY',-570,1320,lint,fade)
    fibre=scalar('浮纤  |  Nap','MULTIPLY_ADD',-580,900,lint,.068 if still else .052,stitch)
    # The renderer adds the thread in display space. Approximate this step
    # with a gamma pair and retain scene-linear shading everywhere else.
    dye=scalar('','POWER',-1020,390,base,1./2.2)
    dyed=scalar('炭灰  |  Charcoal','MULTIPLY_ADD',-360,655,dye,.737,fibre)
    sine=scalar('','SINE',-2590,-60,theta)
    offset=scalar('','MULTIPLY_ADD',-2380,-60,sine,.011,v)
    hem=smooth('裤口  |  Hem',-2160,-60,offset,.236,.367,.88,1.)
    toe=smooth('脚尖  |  Toe',-2160,-440,v,.852,.989,0.,-.085)
    depth=scalar('','ADD',-1910,-135,hem,toe)
    facing=node(t,'ShaderNodeLayerWeight',-1660,-125,'侧光  |  Grazing')
    cool=smooth('侧影  |  Falloff',-1450,-125,facing.outputs['Facing'],.18,.83,.994,.862)
    rim=scalar('','MULTIPLY',-1200,-125,cool,depth)
    tone=scalar('','MULTIPLY',-360,390,dyed,rim)
    return scalar('针织  |  Knit','POWER',-140,460,tone,2.2)
def chunk(name,b):
    return struct.pack('>I',len(b))+name+b+struct.pack('>I',zlib.crc32(name+b))
def swatch_image(name,paths):
    # A lossless lookup table of original sRGB values, one row per frame.
    w=len(paths)
    b=bytearray(b'\x89PNG\r\n\x1a\n')
    b+=chunk(b'IHDR',struct.pack('>2I5B',w,N,8,2,0,0,0))
    table=paths.reshape(w,N,3).transpose(1,0,2)
    b+=chunk(b'IDAT',zlib.compress(b''.join(b'\0'+r.tobytes() for r in table[::-1]),6))
    b+=chunk(b'IEND',b'')
    source=CACHE/(name+'-swatches.png');source.write_bytes(b)
    return picture(source,'色阶  |  '+name)
def recolor(ob,rgb,part):
    changing=np.any(rgb.max(axis=0)!=rgb.min(axis=0),axis=1)
    if not np.any(changing):return
    slots=np.empty(len(changing),dtype='i4')
    base,st=np.unique(rgb[0,~changing],axis=0,return_inverse=True)
    slots[~changing]=st.ravel()
    paths=np.ascontiguousarray(rgb[:,changing].transpose(1,0,2)).reshape(-1,N*3)
    _,idx,dy=np.unique(paths.view('V'+str(N*3)),return_index=True,return_inverse=True)
    slots[changing]=len(base)+dy.ravel()
    paths=np.concatenate([np.tile(base,(1,N)),paths[idx]])
    assert np.array_equal(paths.reshape(-1,N,3)[slots].transpose(1,0,2),rgb)
    image=swatch_image(part,paths)
    att=ob.data.attributes.new(name='Swatch U',domain='CORNER',type='FLOAT')
    att.data.foreach_set('value',((slots+.5)/len(paths)).astype('f4'))
    tree=bpy.data.node_groups.new('逐帧原色  |  '+part,'GeometryNodeTree')
    for role in ['INPUT','OUTPUT']:tree.interface.new_socket(name='Geometry',in_out=role,socket_type='NodeSocketGeometry')
    source=node(tree,'NodeGroupInput',-255,230);out=node(tree,'NodeGroupOutput',493,220)
    paint=node(tree,'GeometryNodeStoreNamedAttribute',218,220)
    paint.domain='CORNER';paint.data_type='FLOAT_COLOR';paint.inputs['Name'].default_value='Paint'
    u=node(tree,'GeometryNodeInputNamedAttribute',-574,50);u.data_type='FLOAT';u.inputs['Name'].default_value='Swatch U'
    time=node(tree,'GeometryNodeInputSceneTime',-792,-190)
    v=node(tree,'ShaderNodeMath',-574,-160);v.operation='MULTIPLY_ADD';v.inputs[1].default_value=1/N;v.inputs[2].default_value=-.5/N
    vec=node(tree,'ShaderNodeCombineXYZ',-320,-106)
    lookup=node(tree,'GeometryNodeImageTexture',-81,-80,'调色板  |  Palette');lookup.inputs['Image'].default_value=image
    lookup.interpolation='Closest';lookup.extension='EXTEND'
    link=tree.links.new
    link(source.outputs[0],paint.inputs['Geometry']);link(paint.outputs['Geometry'],out.inputs[0])
    link(time.outputs['Frame'],v.inputs[0]);link(u.outputs['Attribute'],vec.inputs[0]);link(v.outputs[0],vec.inputs[1])
    link(vec.outputs[0],lookup.inputs['Vector']);link(lookup.outputs['Color'],paint.inputs['Value'])
    mod=ob.modifiers.new('绘色  |  Palette','NODES');mod.node_group=tree
    print('Palette',part,len(paths),'entries, changing corners',int(changing.sum()),flush=True)
root=obj(cast,'00   升降  |  Root')
root.empty_display_type='CIRCLE';root.empty_display_size=.215
for r in F:
    root.location.z=r['root'];root.keyframe_insert('location',index=2,frame=r['f'])
curves(root,title='离地高度  |  Height')
points=np.memmap(CACHE/'points.f32',mode='r',dtype='<f4',shape=(N,S['end']*3,3))
colors=np.memmap(CACHE/'paint.u8',mode='r',dtype='u1',shape=(N,S['end']*3,3))
original=np.memmap(CACHE/'palette.f32',mode='r',dtype='<f4',shape=(S['end']*3,6))
kind=np.fromfile(CACHE/'kind.u8',dtype='u1')
fibres={
    17:{'name':'炭灰针织  |  Knit','layer':'Knit','data':take.get('knit')},
    18:{'name':'烟灰毛呢  |  Wool','layer':'Wool','data':take.get('wool')}}
for tag,info in fibres.items():
    assert np.count_nonzero(kind==tag)==(info['data'] or {}).get('corners',0)
def cloth(mesh,a,b,still):
    slots=np.zeros(len(mesh.polygons),dtype='i4')
    for tag,info in fibres.items():
        mask=kind[a:b]==tag
        if not mask.any():continue
        flags=mask.reshape(-1,3)
        assert (flags==flags[:,:1]).all()
        uv=np.zeros((b-a,2),dtype='f4')
        tint=original[a:b,3:6][mask]
        textile=info['data']
        uv[mask]=(tint[:,1:]-tint[:,:1]-textile.get('offset',[0,0]))/textile['scale']
        assert uv.min()>-.0001 and uv.max()<1.0001
        mesh.uv_layers.new(name=info['layer']).data.foreach_set('uv',uv.ravel())
        # Share one editable material across paired parts such as the legs.
        name=info['name']
        fabric=bpy.data.materials.get(name) or paint(name,False,still,tag)
        slots[flags[:,0]]=len(mesh.materials)
        mesh.materials.append(fabric)
    apply_shoes(mesh,kind[a:b],slots,lambda n,p:paint(n,p,still))
    if slots.any():mesh.polygons.foreach_set('material_index',slots)
def unique(a):
    a=np.ascontiguousarray(a)
    key=a.view('V'+str(a.strides[0])).ravel()
    _,idx,inv=np.unique(key,return_index=True,return_inverse=True)
    return idx,inv.ravel()
labels={'rightLeg':'连脚打底裤 · 右  |  Right tights','leftLeg':'连脚打底裤 · 左  |  Left tights',
        'rightShorts':'藏青短裤 · 右  |  Right shorts','leftShorts':'藏青短裤 · 左  |  Left shorts',
        'rightInstep':'连脚打底裤 · 右脚  |  Right instep','leftInstep':'连脚打底裤 · 左脚  |  Left instep',
        'rightFlat':'蝴蝶结平底鞋 · 右  |  Right flat','leftFlat':'蝴蝶结平底鞋 · 左  |  Left flat',
        'hips':'短裤腰部  |  Waistband','top':'烟灰呢外套  |  Coat','neck':'颈部  |  Neck',
        'rightSleeve':'右袖  |  Right sleeve','leftSleeve':'左袖  |  Left sleeve',
        'rightHand':'右手  |  Right hand','leftHand':'左手  |  Left hand',
        'neckEnd':'袖子和配饰  |  Sleeves and details','coat':'冬装  |  Clothing'}
def build(part,end,name,still=False):
    a,b=3*S[part],3*S[end]
    x=points[:1 if still else N,a:b]
    # Weld only vertices whose positions coincide for the entire take.
    idx,inv=unique(x[0])
    for frame in x[1:]:
        if np.array_equal(frame,frame[idx][inv]):continue
        idx,inv=unique(np.column_stack((inv.astype('i4'),frame.view('i4'))))
    faces=inv.reshape(-1,3)
    duplicates=(faces[:,0]==faces[:,1])|(faces[:,1]==faces[:,2])|(faces[:,0]==faces[:,2])
    if duplicates.any():
        split=np.flatnonzero(np.repeat(duplicates,3))
        inv[split]=np.arange(len(idx),len(idx)+len(split))
        idx=np.concatenate((idx,split))
    assert np.array_equal(x[-1],x[-1,idx][inv])
    mesh=bpy.data.meshes.new(name);ob=obj(cast,name,mesh)
    ob.parent=root;ob['source']=part;ob['offset']=a
    mesh.vertices.add(len(idx));mesh.vertices.foreach_set('co',geom(x[0,idx]).ravel())
    mesh.loops.add(len(inv));mesh.loops.foreach_set('vertex_index',inv.astype('i4'))
    mesh.polygons.add(len(inv)//3)
    mesh.polygons.foreach_set('loop_start',np.arange(0,len(inv),3,dtype='i4'))
    mesh.update(calc_edges=True)
    smooth=part in labels or part in ('face','hair')
    mesh.polygons.foreach_set('use_smooth',np.full(len(inv)//3,smooth,dtype=bool))
    attr=mesh.attributes.new(name='Source corner',domain='POINT',type='INT')
    attr.data.foreach_set('value',(idx+a).astype('i4'))
    if not np.isin(kind[a:b],tuple(fibres)).all():mesh.materials.append(paint(name,part=='face',still))
    if part=='face':
        assert np.all(kind[a:b]==16)
        uv=original[a:b,3:5].copy()/255.
        uv[:,1]=1.-uv[:,1]
        mesh.uv_layers.new(name='Portrait').data.foreach_set('uv',uv.ravel())
    else:
        assert not np.any(kind[a:b]==16)
        rgb=colors[:,a:b]
        rgba=np.ones((b-a,4),dtype='f4');rgba[:,:3]=rgb[0]/255.
        attr=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='CORNER')
        attr.data.foreach_set('color_srgb',rgba.ravel());mesh.color_attributes.active_color=attr
        cloth(mesh,a,b,still)
        if not still:recolor(ob,rgb,part)
    if not still:
        if part=='coat':
            for key,last in take['body']:
                vertices=np.unique(inv[3*S[key]-a:3*S[last]-a])
                ob.vertex_groups.new(name=labels[key]).add(vertices.tolist(),1.0,'REPLACE')
        ob.shape_key_add(name='F001  |  Basis',from_mix=False)
        for f in range(2,N+1):
            shape=ob.shape_key_add(name='F%03d'%f,from_mix=False)
            shape.data.foreach_set('co',geom(x[f-1,idx]).ravel())
            for df,value in ((-1,0.),(0,1.),(1,0.)):
                shape.value=value;shape.keyframe_insert('value',frame=f+df)
        curves(mesh.shape_keys,title=part+'  |  48 fps')
        ob.active_shape_key_index=0
    print('Baked',part,len(idx),'vertices',len(mesh.polygons),'triangles',flush=True)
    return ob
parts=[]
specs=[('face','hair','01   面部  |  Face'),('hair','end','02   发束  |  Hair'),
             ('scarf','tail','03   酒红围巾  |  Scarf'),('tail','face','04   围巾末端  |  Tail'),
             ('cape','scarf','05   翻领  |  Coat collar')]
specs=[spec for spec in specs if S[spec[0]]<S[spec[1]]]
for spec in specs+[('coat','cape','06   身体与冬装  |  Figure')]:
    parts.append(build(*spec))
assert sum(len(ob.data.polygons) for ob in parts)==S['end']
def path_line(col,title,pts,material,radius,cyclic=False):
    cu=bpy.data.curves.new(title,'CURVE');cu.dimensions='3D'
    cu.bevel_depth=radius;cu.bevel_resolution=2;cu.resolution_u=1
    cu.materials.append(material)
    line=cu.splines.new('POLY');line.points.add(len(pts)-1)
    for p,co in zip(line.points,pts):p.co=(*co,1)
    line.use_cyclic_u=cyclic
    return obj(col,title,cu)
for key,label,color in [('head','头部  |  Head',(.005,.29,.36)),
                        ('pin','后发固定点  |  Pin',(.195,.132,.57)),
                        ('tip','外层发梢 %d  |  Tip'%L['seed'],(.91,.16,.04))]:
    points3=geom([r[key] for r in F])
    pigment=plain(label,color)
    line=path_line(tracks,label,points3,pigment,.0036);line.show_in_front=True
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=.019)
    ball=bpy.context.object
    for c in list(ball.users_collection):c.objects.unlink(ball)
    tracks.objects.link(ball);ball.data.materials.append(pigment)
    ball.name='跟踪点  |  '+key;ball.show_in_front=True;ball['track']=key
    for i,co in enumerate(points3,1):
        ball.location=co;ball.keyframe_insert('location',frame=i)
        if key=='tip':
            r=F[i-1]
            for field,value in [('back_mm',r['back']),('reference_mm',r['reference'][2]),('lag_mm',r['lag']),
                                ('baseline_mm',r['baseline']),('response_mm',r['response'])]:
                ball[field]=1000.*value
                ball.keyframe_insert(data_path='["'+field+'"]',frame=i,group='后摆距离  |  mm')
    curves(ball,title=label)
tracks.hide_render=True
bpy.context.view_layer.layer_collection.children[tracks.name].hide_viewport=True
sc.world=bpy.data.worlds.new('浅雪  |  Daylight');sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.761,.836,.905,1.)
# Use a clean reference floor. A shrinking contact ellipse reads the height,
# while the separate root controller always reports the actual elevation.
floor=bpy.data.meshes.new('地面  |  Zero')
floor.from_pydata([(-4,-4,0),(4,-4,0),(4,4,0),(-4,4,0)],[],[(0,1,2,3)])
ground=obj(stage,'地面  |  0.00 m',floor)
floorMat,T,emit=mat('落点  |  Contact')
world=node(T,'ShaderNodeNewGeometry',-1120,0)
length=node(T,'ShaderNodeVectorMath',-904,0);length.operation='LENGTH'
fade=node(T,'ShaderNodeMapRange',-660,0);fade.interpolation_type='SMOOTHERSTEP'
fade.inputs['From Max'].default_value=.48;fade.inputs['To Min'].default_value=1;fade.inputs['To Max'].default_value=0
weight=node(T,'ShaderNodeMath',-417,0);weight.operation='MULTIPLY'
base=node(T,'ShaderNodeMixRGB',-186,0);base.inputs[1].default_value=(.60,.714,.817,1)
base.inputs[2].default_value=(.265,.389,.516,1.)
for r in F:
    weight.inputs[1].default_value=.74/(1.+2.7*r['root'])
    weight.inputs[1].keyframe_insert('default_value',frame=r['f'])
curves(T,title='脚下明暗  |  Contact')
T.links.new(world.outputs['Position'],length.inputs[0]);T.links.new(length.outputs['Value'],fade.inputs[0])
T.links.new(fade.outputs[0],weight.inputs[0]);T.links.new(weight.outputs[0],base.inputs[0])
T.links.new(base.outputs[0],emit.inputs[0]);floor.materials.append(floorMat)
ring=plain('定位圈  |  Radius',(.447,.593,.724))
path_line(stage,'半径  |  0.50 m',[(.5*math.cos(i*math.tau/100),.5*math.sin(i*math.tau/100),.002) for i in range(100)],ring,.003,True)
def camera(label,pos,target,scale):
    lens=bpy.data.cameras.new(label);lens.type='ORTHO';lens.ortho_scale=scale;lens.passepartout_alpha=1
    a=obj(cams,label,lens);a.location=pos
    a.rotation_euler=(Vector(target)-a.location).to_track_quat('-Z','Y').to_euler()
    return a
front=camera('01   斜前  |  Oblique',(-3.75,-5.3,1.96),(-.20,0,1.565),3.53)
side=camera('02   正侧  |  Profile',(6,.06,1.96),(0,.06,1.565),3.53)
back=camera('03   后侧  |  Rear',(-4.9,3.53,1.96),(-.11,.06,1.565),3.53)
sc.camera=front
for key,label in [('press','按键'),('load','压身'),('takeoff','离地'),('apex','最高'),
                  ('rise','发梢后扬'),('contact','触地'),('land','承重'),
                  ('low','发梢前收'),('settle','发梢回摆'),('end','收势')]:
    sc.timeline_markers.new(label,frame=M[key])
def back_mm(key):return F[M[key]-1]['back']*1000.
bpy.data.texts.new('00  使用说明.txt').write(f"""《松雪》    /    跳跃检查

{N} 帧 · {FPS} fps · {N/FPS:.2f} 秒 · 1 Blender 单位等于 1 米
空格播放，左右方向键逐帧。按 F12 渲染当前机位。
选择 04 中的正侧或后侧相机，按 Ctrl + 数字键 0 切换机位。
打开 02 集合的眼睛图标，显示头部（蓝绿）、后发固定点（紫）、发梢（橘红）的世界轨迹。
轨迹默认不参与渲染。若要输出轨迹，请打开此集合的相机图标。

{M['press']:03d}  按键      {M['load']:03d}  压身      {M['takeoff']:03d}  离地      {M['apex']:03d}  顶点
{M['contact']:03d}  触地      {M['land']:03d}  承重      {M['end']:03d}  检查片段结束

采样前保留 {take['prerollSeconds']} 秒静立，第一帧为静立结束时的姿势。片段使用游戏中的无风设置，保留动作惯性、Blender Cloth 角度响应和衣身接触。
外层后发第 {L['seed']} 号，动态链 {L['guide']}。以头部局部坐标测量固定点到发尾的向后分量。
{M['rise']:03d}  后扬 {back_mm('rise'):.2f} mm     {M['low']:03d}  前收 {back_mm('low'):.2f} mm     {M['settle']:03d}  回摆 {back_mm('settle'):.2f} mm
选择「跟踪点  |  tip」，在曲线编辑器展开「后摆距离  |  mm」或查看文本 03。
back_mm 是实测值。reference_mm 保持相同时间、姿势和衣身避让，关闭发束惯性角和 Cloth 附加角。
lag_mm 为两者之差。正值表示发梢比对照更靠后。回摆标记指实测曲线首次回摆的峰值。
发束惯性引起的后扬、前收和回摆转向点分别在第 {take['inertial']['rise']}、{take['inertial']['low']}、{take['inertial']['settle']} 帧。
baseline_mm 在 reference_mm 的条件下再去掉承重顶托和袖子、衣身的接触约束。response_mm 为实测值减去这条基线。
包含肩部顶托的后扬、前收和回摆分别发生在第 {take['response']['rise']}、{take['response']['low']}、{take['response']['settle']} 帧。

角色来自本地游戏逐帧采样。升降物体记录竖向位移，各部件在自身空间用形态键记录变形。
「身体与冬装」的顶点组对应实机服装分段。若需分别编辑呢外套、短裤、连脚打底裤和平底鞋，请打开《松雪》服装检查工程。
面部材质按时间切换原生 1024 像素绘色，裤腿和头发用几何节点恢复逐帧面角颜色。
Knit 和 Wool 两套坐标固定在各自布面上。全身远景保留纤维明暗，细密的针脚可在服装检查工程中查看。
脚背使用针织材质。黑色皮革与漆皮鞋头分别对应实机材质 19 和 20。可在两套材质的「雪地和天光」和「鞋头光泽」节点中调整反光。
头部跟踪点来自角色相机锚点。发束两端都取自实机网格的截面中点。
场地为动作检查专用的中性地面和高度参照。地面圆圈半径 0.5 米。
原始动画、贴图与记录数据均打包在工程中。不需要运行脚本或连接网络。
""")
bpy.data.texts.new('01  动作采样.json').write(json.dumps(take,ensure_ascii=False,indent=2))
bpy.data.texts.new('02  面部绘色.json').write(json.dumps(atlas,ensure_ascii=False,indent=2))
table=['frame,seconds,back_mm,reference_mm,lag_mm,baseline_mm,response_mm']
table.extend(f"{r['f']},{r['sec']:.6f},{r['back']*1000:.5f},{r['reference'][2]*1000:.5f},{r['lag']*1000:.5f},{r['baseline']*1000:.5f},{r['response']*1000:.5f}" for r in F)
bpy.data.texts.new('03  发梢测量.csv').write('\n'.join(table)+'\n')
sc.frame_set(M['apex'])
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True);bpy.context.view_layer.objects.active=root
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.overlay.show_overlays=False;v.show_gizmo=False
            v.region_3d.view_perspective='CAMERA';v.region_3d.view_camera_zoom=6.
            if screen.name.startswith('Layout'):
                v.shading.type='MATERIAL';v.shading.use_scene_world=True;v.shading.use_scene_lights=True
        elif area.type=='DOPESHEET_EDITOR':
            area.spaces.active.show_markers=True
bpy.data.orphans_purge(do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'松雪-跳跃检查.blend'),compress=True,relative_remap=False)
print('Saved',N,FPS,S['end'],flush=True)

# Make a second, independent file from the exact standing sample. No animated
# paint modifiers, character shape keys, motion paths or atlas survive here.
sc.frame_set(1)
# The full animated body has welded ankle rings. Preserve just their smooth
# normals when separating the insteps into individual editable objects.
figure=next(o for o in parts if o['source']=='coat')
def ankle_normals(ob):
    me=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    return {tuple(v.co):tuple(v.normal) for v in me.vertices}
joined_normals=ankle_normals(figure)
sc.timeline_markers.clear()
root.animation_data_clear();T.animation_data_clear()
weight.inputs[1].default_value=.74
for ob in parts+list(tracks.objects)+list(cams.objects)+[o for o in stage.objects if o.type=='CURVE']:
    bpy.data.objects.remove(ob,do_unlink=True)
bpy.data.collections.remove(tracks)
for text in list(bpy.data.texts):bpy.data.texts.remove(text)
bpy.data.orphans_purge(do_recursive=True)
sc.name='松雪  ·  服装检查'
sc.frame_end=1;sc.render.filepath='//render/Outfit-'
sc.render.resolution_x=1080;sc.render.resolution_y=1440
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.804,.828,.849,1.)
base.inputs[1].default_value=(.705,.732,.76,1.)
base.inputs[2].default_value=(.36,.38,.4,1.)
standing=picture(CACHE/'standing.png','面部原画  |  Standing')
assert tuple(standing.size)==(1024,1024)
groups=specs+[(key,end,'%02d   %s'%(i,labels[key])) for i,(key,end) in enumerate(take['body'],6)]
pieces=[build(*spec,still=True) for spec in groups]
assert sum(len(o.data.polygons) for o in pieces)==S['end']
for ob in pieces:ob['neutralFrame']=1
meshes={o['source']:o.data for o in pieces}
for side in ('right','left'):
    if side+'Instep' not in meshes:continue
    leg=meshes[side+'Leg'];toe=meshes[side+'Instep']
    common={tuple(v.co) for v in leg.vertices}&{tuple(v.co) for v in toe.vertices}
    assert common and common.issubset(joined_normals)
    for me in (leg,toe):
        normals=[joined_normals[tuple(v.co)] if tuple(v.co) in common else (0.,0.,0.) for v in me.vertices]
        me.normals_split_custom_set_from_vertices(normals)
        me.update()
sc['sampling']=json.dumps({'version':take['version'],'sections':S,'body':take['body']},ensure_ascii=False)
height=(float(points[0,:,1].max())+F[0]['root'])
mid=height*.5
span=height*1.125
front=camera('01   正面  |  Front',(0,-6,mid),(0,0,mid),span)
angled=camera('02   斜前  |  Oblique',(-3.76,-5.54,mid+.19),(-.045,.02,mid),span)
side=camera('03   正侧  |  Profile',(6,.07,mid),(0,.07,mid),span)
back=camera('04   背面  |  Rear',(0,6,mid),(0,0,mid),span)
detail=camera('05   短裤与打底裤  |  Knit',(-2.26,-6,.84),(0,0,.564),1.25)
# Frame the four views at one common scale, including the trailing scarf.
# Preserve the body centre unless a loose strand reaches the safe margin.
world=geom(points[0]);world[:,2]+=F[0]['root']
def contact_prints():
    # Orthographic reference lights have no shadow rays. Derive a soft
    # contact lobe from each actual sole so the flats remain grounded in
    # the new, downward-facing close-up as well as the full-body sheet.
    uv=node(T,'ShaderNodeTexCoord',-2290,0)
    yaw=node(T,'ShaderNodeVectorRotate',-2070,0,'站姿方向  |  Placement')
    yaw.rotation_type='Z_AXIS'
    T.links.new(uv.outputs['Object'],yaw.inputs['Vector'])
    T.links.new(yaw.outputs[0],length.inputs[0])
    distances=[]
    for key,end in take['body']:
        if key not in ('rightFlat','leftFlat'):continue
        shoe=world[3*S[key]:3*S[end]]
        sole=shoe[shoe[:,2]<shoe[:,2].min()+.026,:2]
        axes=np.linalg.eigh(np.cov(sole.T))[1]
        xy=sole@axes
        lo=xy.min(axis=0);hi=xy.max(axis=0)
        centre=axes@((lo+hi)*.5)
        radii=(hi-lo)*.5
        y=-490-620*len(distances)
        delta=node(T,'ShaderNodeVectorMath',-1840,y)
        delta.operation='SUBTRACT';delta.inputs[1].default_value=(*centre,0.)
        T.links.new(yaw.outputs[0],delta.inputs[0])
        coord=node(T,'ShaderNodeCombineXYZ',-1380,y)
        for i in range(2):
            dot=node(T,'ShaderNodeVectorMath',-1610,y-i*270);dot.operation='DOT_PRODUCT'
            dot.inputs[1].default_value=(*(axes[:,i]/radii[i]),0.)
            T.links.new(delta.outputs[0],dot.inputs[0])
            T.links.new(dot.outputs['Value'],coord.inputs[i])
        radius=node(T,'ShaderNodeVectorMath',-1160,y)
        radius.operation='LENGTH'
        T.links.new(coord.outputs[0],radius.inputs[0])
        distances.append(radius.outputs['Value'])
    if len(distances)!=2:return
    nearby=node(T,'ShaderNodeMath',-910,-640);nearby.operation='MINIMUM'
    for i,distance in enumerate(distances):T.links.new(distance,nearby.inputs[i])
    gain=node(T,'ShaderNodeMapRange',-655,-620,'接触阴影  |  Sole contact')
    gain.interpolation_type='SMOOTHERSTEP'
    for label,value in [('From Min',.44),('From Max',1.47),('To Min',.34),('To Max',1.)]:
        gain.inputs[label].default_value=value
    T.links.new(nearby.outputs[0],gain.inputs['Value'])
    ink=node(T,'ShaderNodeMixRGB',85,0)
    ink.blend_type='MULTIPLY';ink.inputs[0].default_value=1.
    T.links.new(base.outputs[0],ink.inputs[1]);T.links.new(gain.outputs[0],ink.inputs[2])
    T.links.new(ink.outputs[0],emit.inputs[0])
contact_prints()
def fit(cameras,co,minimum):
    aspect=sc.render.resolution_x/sc.render.resolution_y
    size=minimum
    bounds=[]
    for c in cameras:
        axes=np.asarray(c.rotation_euler.to_matrix(),dtype='f4')[:,:2]
        projection=co@axes
        lo=projection.min(axis=0);hi=projection.max(axis=0)
        w,h=hi-lo
        size=max(size,w/(.87*aspect),h/.89)
        bounds.append((c,axes,(lo+hi)*.5,w))
    for c,axes,centre,width in bounds:
        delta=centre-np.asarray(c.location)@axes
        room=max(0.,(.87*aspect*size-width)/2)
        delta[0]-=min(room,max(-room,delta[0]))
        c.location+=Vector(axes@delta)
        c.data.ortho_scale=size
fit([front,angled,side,back],world,span)
if 'rightLeg' in S and 'top' in S:fit([detail],world[3*S['rightLeg']:3*S['top']],1.25)
if np.any(kind==18):
    study=camera('06   烟灰呢外套  |  Coat',(1.27,-6,1.27),(0,0,1.17),1.06)
    # Frame the neckline and the complete expression together. Loose hair
    # may leave this detail view but the frame must never cut the eyes.
    upper=np.concatenate((world[kind==18],world[kind==16],world[[world[:,2].argmax()]]))
    fit([study],upper,1.06)
if 'rightShorts' in S:
    flats=camera('07   蝴蝶结平底鞋  |  Flats',(-1.83,-4.6,2.16),(0,-.03,.1),.595)
    shoes=[world[3*S[start]:3*S[last]] for start,last in take['body'] if start in ('rightFlat','leftFlat')]
    fit([flats],np.concatenate(shoes),.595)
    flats.location.z+=.061
if take.get('wrists'):
    stance=camera('08   站姿  |  Stand',(1.17,-7,mid+.49),(0,0,mid),span)
    fit([stance],world,span)
sc.camera=angled
root.name='00   角色  |  Root'
root.select_set(True);bpy.context.view_layer.objects.active=root
bpy.data.texts.new('00  使用说明.txt').write("""《松雪》    /    服装检查

这里是跳跃开始前的第一帧。模型按实机的服装分段拆开，可直接选取部件进入编辑模式。
在「04 正交机位」里选择机位，按 Ctrl + 数字键盘 0 切换。按 F12 出图。
前四个机位显示完整站姿。其余机位用于近看短裤、连脚打底裤、烟灰呢外套和蝴蝶结平底鞋。

服装底色保存在 Paint 面角属性中，面部用独立的 1024 像素内嵌贴图。
连脚打底裤采用「炭灰针织」材质，外套采用「烟灰毛呢」材质。
脚背使用针织材质。黑色皮革与漆皮鞋头分别对应实机材质 19 和 20。可在两套材质的「雪地和天光」和「鞋头光泽」节点中调整反光。
Knit 和 Wool 两套坐标控制纹理位置。外套的「起绒」和「细粒」节点可调节绒面质感。
打开材质预览可查看中性光下的原色。模型采用米制单位，Z 是高度。
需要逐帧查看动作或测量落地余摆时，请打开同目录的《松雪》跳跃检查工程。
""")
bpy.context.view_layer.update()
bpy.data.orphans_purge(do_recursive=True)
assert not bpy.data.shape_keys and not bpy.data.actions
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'松雪-服装检查.blend'),compress=True,relative_remap=False)
print('Saved static wardrobe',len(pieces),'parts',S['end'],'triangles',flush=True)
