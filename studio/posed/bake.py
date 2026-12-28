"""Bake, reopen and render a self-contained windward handbag portrait.
Run sample.cjs first. No input is read from a previous Blender file.
The static shaders and vertex convention match studio/jump/bake.py.
"""
import bpy, json, math, struct, zlib, sys
import numpy as np
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT.parent/'jump'))
from snow_shoes import apply_shoes,check_shoes
CACHE=ROOT/'cache'
take=json.loads((CACHE/'take.json').read_text(encoding='utf8'))
S=take['sections']
assert take['balance']==1 and take['detail']
OUT=ROOT/'松雪-迎风提包.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.name='松雪  ·  迎风提包'
sc.frame_start=sc.frame_end=1
sc.unit_settings.system='METRIC'
sc.render.resolution_x=1548;sc.render.resolution_y=1720;sc.render.resolution_percentage=100
sc.render.engine='CYCLES';sc.cycles.device='CPU'
sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.cycles.max_bounces=0
sc.cycles.use_adaptive_sampling=False;sc.cycles.use_light_tree=False
sc.render.image_settings.file_format='PNG';sc.render.filepath='//render/Windward-'
sc.view_settings.view_transform='Standard';sc.view_settings.look='None'
def collection(name):
    c=bpy.data.collections.new(name);sc.collection.children.link(c);return c
def obj(col,name,data=None):
    a=bpy.data.objects.new(name,data);col.objects.link(a);return a

cast=collection('01   角色  |  Character')
stage=collection('02   地面  |  Stage')
cams=collection('03   湖岸与正交机位  |  Cameras')
sets={}
for i,(title,members) in enumerate([
    ('头部与发束  |  Portrait','face hair neck'),
    ('烟灰呢外套  |  Coat','top cape leftSleeve rightSleeve'),
    ('藏青短裤  |  Shorts','hips leftShorts rightShorts'),
    ('连脚打底裤  |  Tights','rightLeg leftLeg rightInstep leftInstep'),
    ('蝴蝶结平底鞋  |  Flats','rightFlat leftFlat'),
    ('双手与提包  |  Carry','rightHand leftHand bag'),
    ('酒红围巾  |  Scarf','scarf tail')],1):
    group=bpy.data.collections.new('%02d   '%i+title)
    cast.children.link(group);group.color_tag='COLOR_%02d'%i
    for k in members.split():sets[k]=group
root=obj(cast,'00   角色  |  Root')
root.empty_display_type='CIRCLE';root.empty_display_size=.19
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
def picture(path,title):
    im=bpy.data.images.load(str(path));im.name=title;im.pack()
    im.filepath='//packed/'+path.name
    assert im.packed_file is not None
    return im

standing=picture(CACHE/'standing.png','面部原画  |  Portrait')
assert tuple(standing.size)==(1024,1024)
def paint(name,portrait,fabric_kind=0):
    a,t,emit=mat(name)
    if portrait:
        uv=node(t,'ShaderNodeTexCoord',-820,235)
        s=node(t,'ShaderNodeTexImage',-546,235,'面部  |  Portrait')
        s.image=standing;s.extension='EXTEND'
        t.links.new(uv.outputs['UV'],s.inputs[0])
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
    shade.color_ramp.elements[1].position=.74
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
        if fabric_kind==17:
            for e in shade.color_ramp.elements:
                e.color=(*(e.color[i]*v**2.2 for i,v in enumerate((.983,.996,1.055))),1.)
        s.location=(-1270,370)
        tone=jersey(t,tone,fabric_kind)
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
def jersey(t,base,material):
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
        bias=scalar('细粒  |  Nap','MULTIPLY',-540,930,lint,.08428)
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
    stitch=scalar('织纹  |  Detail','MULTIPLY',-1460,590,loop,.009)
    reverse=scalar('','SUBTRACT',-1450,2180,1.,u)
    side=scalar('','MINIMUM',-1220,2180,u,reverse)
    fade=smooth('接缝  |  Seam',-990,2180,side,0.,.043,0.,1.)
    lint=scalar('','MULTIPLY',-570,1320,lint,fade)
    fibre=scalar('浮纤  |  Nap','MULTIPLY_ADD',-580,900,lint,.068,stitch)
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

points=np.fromfile(CACHE/'points.f32',dtype='<f4').reshape(S['end']*3,3)
colors=np.fromfile(CACHE/'paint.u8',dtype='u1').reshape(S['end']*3,3)
original=np.memmap(CACHE/'palette.f32',mode='r',dtype='<f4',shape=(S['end']*3,6))
kind=np.fromfile(CACHE/'kind.u8',dtype='u1')
fibres={
    17:{'name':'炭灰针织  |  Knit','layer':'Knit','data':take.get('knit')},
    18:{'name':'烟灰毛呢  |  Wool','layer':'Wool','data':take.get('wool')}}
for tag,info in fibres.items():
    assert np.count_nonzero(kind==tag)==(info['data'] or {}).get('corners',0)
def cloth(mesh,a,b):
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
        fabric=bpy.data.materials.get(name) or paint(name,False,tag)
        slots[flags[:,0]]=len(mesh.materials)
        mesh.materials.append(fabric)
    apply_shoes(mesh,kind[a:b],slots,paint)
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

labels.update({'bag':'手提包  |  Handbag','face':'面部  |  Face','hair':'发束  |  Hair',
               'cape':'外套翻领  |  Collar','scarf':'酒红围巾  |  Scarf','tail':'围巾流苏  |  Fringe'})
specs={key:(S[key]*3,S[end]*3) for key,end in take['parts']}
world=geom(points)
def strap_groups(ob,inv,a,b):
    # Earlier emitters use one triangle stream for every detail. Keep each
    # connected island whole when selecting a handle, ring or bound edge.
    parent=list(range(len(ob.data.vertices)))
    def root_of(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]];i=parent[i]
        return i
    for x,y,z in inv.reshape(-1,3):
        parent[root_of(y)]=parent[root_of(z)]=root_of(x)
    components=np.array([root_of(i) for i in inv])
    coords=world[a:b];base=coords[:,2].min()
    height=np.ptp(coords[:,2]);width=np.ptp(coords[:,0])
    groups={}
    for component in np.unique(components):
        mask=components==component;v=coords[mask]
        w,_,h=np.ptp(v,axis=0)
        r,g,b0=colors[a:b][mask].mean(axis=0)
        if v[:,2].min()>base+.76*height:key='握把  |  Grip'
        elif v[:,2].max()>base+.78*height:key='提带  |  Straps'
        elif r>1.12*b0 and r>1.05*g:key='金属扣  |  Hardware'
        elif w>.5*width and h<.12*height:key='滚边  |  Piping'
        elif w>.5*width:key='包身  |  Body'
        else:key='皮片  |  Details'
        groups.setdefault(key,[]).extend(np.unique(inv[mask]).tolist())
    assert sum(map(len,groups.values()))==len(parent)
    for key,ids in groups.items():ob.vertex_groups.new(name=key).add(ids,1.,'REPLACE')

def build(part,index):
    a,b=specs[part]
    name='%02d   '%index+labels[part]
    idx,inv=unique(points[a:b])
    faces=inv.reshape(-1,3)
    duplicates=(faces[:,0]==faces[:,1])|(faces[:,1]==faces[:,2])|(faces[:,0]==faces[:,2])
    if duplicates.any():
        split=np.flatnonzero(np.repeat(duplicates,3))
        inv[split]=np.arange(len(idx),len(idx)+len(split))
        idx=np.concatenate((idx,split))
    assert np.array_equal(points[a:b],points[a:b][idx][inv])
    mesh=bpy.data.meshes.new(name);ob=obj(sets[part],name,mesh)
    ob.parent=root;ob['source']=part;ob['offset']=a
    mesh.vertices.add(len(idx));mesh.vertices.foreach_set('co',world[a:b][idx].ravel())
    mesh.loops.add(len(inv));mesh.loops.foreach_set('vertex_index',inv.astype('i4'))
    mesh.polygons.add(len(inv)//3)
    mesh.polygons.foreach_set('loop_start',np.arange(0,len(inv),3,dtype='i4'))
    mesh.update(calc_edges=True)
    smooth=part not in ('cape','scarf','tail')
    mesh.polygons.foreach_set('use_smooth',np.full(len(inv)//3,smooth,dtype=bool))
    attr=mesh.attributes.new(name='Source corner',domain='POINT',type='INT')
    attr.data.foreach_set('value',(idx+a).astype('i4'))
    if not np.isin(kind[a:b],tuple(fibres)).all():mesh.materials.append(paint(name,part=='face'))
    if part=='face':
        assert np.all(kind[a:b]==16)
        uv=original[a:b,3:5].copy()/255.
        uv[:,1]=1.-uv[:,1]
        mesh.uv_layers.new(name='Portrait').data.foreach_set('uv',uv.ravel())
    else:
        assert not np.any(kind[a:b]==16)
        rgb=colors[a:b]
        rgba=np.ones((b-a,4),dtype='f4');rgba[:,:3]=rgb/255.
        attr=mesh.color_attributes.new(name='Paint',type='FLOAT_COLOR',domain='CORNER')
        attr.data.foreach_set('color_srgb',rgba.ravel());mesh.color_attributes.active_color=attr
        cloth(mesh,a,b)

    if part=='bag':
        # Use the modeller's section boundaries whenever subdivisions exist.
        tags={a//3:'包身  |  Body'}
        for tag,j in take['groups']:
            tags[j]={'bagHandles':'提手  |  Handles','bagMetal':'五金  |  Metal'}.get(tag,tag)
        limits=sorted(tags)+[b//3]
        if len(limits)>2:
            for lo,hi in zip(limits,limits[1:]):
                ids=np.unique(inv[lo*3-a:hi*3-a])
                ob.vertex_groups.new(name=tags[lo]).add(ids.tolist(),1.,'REPLACE')
        else:strap_groups(ob,inv,a,b)
    return ob
pieces={part:build(part,i) for i,part in enumerate(specs,1)}
assert sum(len(o.data.polygons) for o in pieces.values())==S['end']
# Match the normals across each independently editable ankle. The temporary
# welded mesh is discarded immediately after transferring the boundary normals.
meshes={key:o.data for key,o in pieces.items()}
for side in ('right','left'):
    a=specs[side+'Leg'];b=specs[side+'Instep']
    joined=np.concatenate((world[slice(*a)],world[slice(*b)]))
    idx,inv=unique(joined)
    temp=bpy.data.meshes.new('ankle')
    temp.from_pydata(joined[idx].tolist(),[],inv.reshape(-1,3).tolist());temp.update()
    joined_normals={tuple(v.co):tuple(v.normal) for v in temp.vertices}
    bpy.data.meshes.remove(temp)
    leg=meshes[side+'Leg'];toe=meshes[side+'Instep']
    common={tuple(v.co) for v in leg.vertices}&{tuple(v.co) for v in toe.vertices}
    assert common and common.issubset(joined_normals)
    for me in (leg,toe):
        normals=[joined_normals[tuple(v.co)] if tuple(v.co) in common else (0.,0.,0.) for v in me.vertices]
        me.normals_split_custom_set_from_vertices(normals)
        me.update()

def part(key):
    return world[slice(*specs[key])]
def joined(*keys):
    return np.concatenate([part(k) for k in keys])

# Game (x,y,z) maps to Blender (-x,z,y). Rotate the snow, not the player.
# This exact plane is checked against the valley samples again after reload.
slope=np.array([-take['footing']['x'],take['footing']['z']],dtype=float)
normal=Vector((-slope[0],-slope[1],1.)).normalized()
bank=Vector((0.,0.,1.)).rotation_difference(normal)
sc.world=bpy.data.worlds.new('薄雪  |  Daylight');sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.792,.843,.899,1.)
floor=bpy.data.meshes.new('雪地  |  Ground')
floor.from_pydata([(-8,-8,0),(8,-8,0),(8,8,0),(-8,8,0)],[],[(0,1,2,3)])
ground=obj(stage,'雪地  |  Ground',floor)
ground.rotation_mode='QUATERNION';ground.rotation_quaternion=bank
ground['lakeBank']=True
floorMat,T,emit=mat('鞋底投影  |  Contact')
floor.materials.append(floorMat)
uv=node(T,'ShaderNodeTexCoord',-1740,0)
# The shader reads Object coordinates. Project the actual two contact bands
# vertically onto the slope and fit the print in the surface's tangent axes.
support=take['shoes']['left']
sole=world[support['toe']+support['heel']].astype(float)
sole[:,2]=sole[:,:2]@slope
sole=(sole@np.array(bank.to_matrix()))[:,:2]
axes=np.linalg.eigh(np.cov(sole.T))[1]
xy=sole@axes
lo=xy.min(axis=0);hi=xy.max(axis=0)
centre=axes@((lo+hi)*.5)
radii=(hi-lo)*.5
delta=node(T,'ShaderNodeVectorMath',-1510,0);delta.operation='SUBTRACT'
delta.inputs[1].default_value=(*centre,0.)
T.links.new(uv.outputs['Object'],delta.inputs[0])
coord=node(T,'ShaderNodeCombineXYZ',-1030,0)
for i in range(2):
    dot=node(T,'ShaderNodeVectorMath',-1280,-270*i);dot.operation='DOT_PRODUCT'
    dot.inputs[1].default_value=(*(axes[:,i]/radii[i]),0.)
    T.links.new(delta.outputs[0],dot.inputs[0]);T.links.new(dot.outputs['Value'],coord.inputs[i])
def radius(pin,y,lo,hi):
    length=node(T,'ShaderNodeVectorMath',-790,y);length.operation='LENGTH'
    fade=node(T,'ShaderNodeMapRange',-556,y);fade.interpolation_type='SMOOTHERSTEP'
    fade.inputs['From Min'].default_value=lo;fade.inputs['From Max'].default_value=hi
    T.links.new(pin,length.inputs[0]);T.links.new(length.outputs['Value'],fade.inputs[0])
    return fade.outputs[0]
def mix(fac,x,a,b):
    blend=node(T,'ShaderNodeMixRGB',x,0);T.links.new(fac,blend.inputs[0])
    if isinstance(a,tuple):blend.inputs[1].default_value=(*a,1.)
    else:T.links.new(a,blend.inputs[1])
    blend.inputs[2].default_value=(*b,1.)
    return blend.outputs[0]
broad=mix(radius(delta.outputs[0],316,0.,.55),-280,(.53,.57,.62),(.70,.754,.81))
ink=mix(radius(coord.outputs[0],-110,.31,1.52),-32,(.114,.133,.17),(.7,.754,.81))
dark=node(T,'ShaderNodeMixRGB',152,0);dark.blend_type='DARKEN';dark.inputs[0].default_value=1.
T.links.new(broad,dark.inputs[1]);T.links.new(ink,dark.inputs[2])
# Blend the distant edge into the neutral background so no corner of the
# finite reference plane shows in an oblique view of the opposite bank.
mist=mix(radius(delta.outputs[0],-392,.93,4.18),370,dark.outputs[0],(.792,.843,.899))
emit.location.x=595
next(n for n in T.nodes if n.type=='OUTPUT_MATERIAL').location.x=825
T.links.new(mist,emit.inputs[0])

def camera(label,pos,target,scale):
    lens=bpy.data.cameras.new(label);lens.type='ORTHO';lens.ortho_scale=scale;lens.passepartout_alpha=1
    a=obj(cams,label,lens);a.location=pos
    a.rotation_euler=(Vector(target)-a.location).to_track_quat('-Z','Y').to_euler()
    return a

fit={}
def lens(key,title,pos,co=world,pad=.89):
    mid=(co.min(axis=0)+co.max(axis=0))*.5
    if co is world:
        # Keep azimuth and safe margins. The uphill lenses need just enough
        # elevation to see the sole over the bank in orthographic projection.
        pos=(*pos[:2],max(pos[2],float(slope@pos[:2])+.056*math.hypot(*pos[:2])))
    c=camera('%02d   '%(len(fit)+1)+title+'  |  '+key,Vector(pos)+Vector(mid),mid,1.)
    if co is not world:c.data.clip_start=Vector(pos).length*.55
    axes=np.asarray(c.rotation_euler.to_matrix(),dtype='f4')[:,:2]
    proj=co@axes;lo=proj.min(axis=0);hi=proj.max(axis=0)
    w,h=hi-lo
    aspect=sc.render.resolution_x/sc.render.resolution_y
    c.data.ortho_scale=max(float(w)/aspect,float(h))/pad
    shift=(lo+hi)*.5-np.asarray(c.location)@axes
    c.location+=Vector(axes@shift)
    fit[key]=co
    return c
# The lake view uses the game's full-length perspective lens with no
# interface inset. Keep the original elevated orthographic inspection
# view as a separate camera for accurate garment comparisons.
view=take['lakeView']
bearing=math.pi+view['angle']
s,c=math.sin(bearing),math.cos(bearing)
d,pan=view['distance'],view['pan']
origin=(d*s+pan*c,d*c-pan*s,view['eye'])
target=(pan*c,-pan*s,view['aim'])
hero=camera('01   迎风提包  |  Windward',origin,target,1.)
hero.data.type='PERSP';hero.data.sensor_fit='VERTICAL'
hero.data.sensor_height=32.;hero.data.lens=hero.data.sensor_height*view['lens']
fit['Windward']=world
lens('Measure','全身测量',(.42,-7,.38),pad=.903)
lens('Front','正面',(0,-7,.34))
lens('Oblique','斜前',(-3.54,-5,.64))
lens('Profile','正侧',(6,0,.29))
lens('Rear','背面',(-.75,6,.42))
lens('Bag','提手与双手',(.79,-6,1.03),joined('bag','leftHand','rightHand'),.79)
lens('Grip','提手侧面',(-4.78,-4.06,1.85),joined('bag','leftHand','rightHand'),.79)
lens('Portrait','面部与围巾',(.46,-6,.05),joined('face','scarf','neck'),.72)
sc.camera=hero
sc['sampling']=json.dumps(take,ensure_ascii=False)
sc['balance']=1
bpy.data.texts.new('00  使用说明.txt').write("""《松雪》  /  迎风提包
选中角色部件，按 Tab 单独编辑。角色的右脚抬起，左脚着地。手提包和手掌分开保留。
雪地采用湖岸实测坡度，鞋影沿坡面投射。左脚鞋跟和前掌与雪地之间保留 0.8 毫米的竖直间距。
编辑提包时，可从物体数据属性中的顶点组选取包身、提带和五金等部分。左右掌握持角度不同，调整握柄时请同时检查双手。
默认透视相机使用湖畔的全身镜头。也可在「03 湖岸与正交机位」中选择相机，按 Ctrl + 数字键盘 0 切换，按 F12 渲染。
主机位保留发梢、围巾和两只鞋。提手近景和侧视机位方便检查手指与包带。
每个部件在「01 角色」中按衣物和身体部位分组，可分别调整材质和形态。
脚背使用针织材质。黑色皮革与漆皮鞋头分别对应实机材质 19 和 20。可在两套材质的「雪地和天光」和「鞋头光泽」节点中调整反光。
面部原画与纤维纹理已打包。材质沿用《松雪》服装工程的 Paint、Knit 和 Wool。
本工程保留实机定格，可与同系列站姿、跳跃工程对照。所有尺寸以米为单位，Z 是高度。
""")
root.select_set(True);bpy.context.view_layer.objects.active=root
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.overlay.show_overlays=False
            v.region_3d.view_perspective='CAMERA';v.region_3d.view_camera_zoom=6.
            if screen.name.startswith('Layout'):
                v.shading.type='MATERIAL';v.shading.use_scene_world=True;v.shading.use_scene_lights=True
bpy.context.view_layer.update();bpy.data.orphans_purge(do_recursive=True)
assert not bpy.data.shape_keys and not bpy.data.actions
bpy.ops.wm.save_as_mainfile(filepath=str(OUT),compress=True,relative_remap=False)

# Validate the saved file, not just the in-memory scene used to build it.
bpy.ops.wm.open_mainfile(filepath=str(OUT),load_ui=False,use_scripts=False)
sc=bpy.context.scene
objects={o['source']:o for o in sc.objects if 'source' in o}
assert set(objects)==set(specs) and not bpy.data.shape_keys and not bpy.data.actions
assert json.loads(sc['sampling'])==take and sc.camera.name.endswith('Windward')
report={'blender':bpy.app.version_string,'source':take['version'],'seconds':take['seconds'],
        'parts':{},'wrists':{},'bag':{},'cameras':{},'triangles':S['end'],
        'gaze':{**take['gaze'],'actualX':take['pose']['gazeX'],'actualY':take['pose']['gazeY']}}
packed=[im.name for im in bpy.data.images if im.packed_file]
assert len(packed)==2;report['images']=packed
emitted=np.full_like(world,np.nan)
def read(array,field,components,dtype='f4'):
    a=np.empty(len(array)*components,dtype=dtype)
    array.foreach_get(field,a)
    return a.reshape(-1,components) if components>1 else a
for key,ob in objects.items():
    a,b=specs[key];me=ob.data
    assert len(me.loops)==b-a and 3*len(me.polygons)==b-a and ob.parent
    emitted[a:b]=read(me.vertices,'co',3)[read(me.loops,'vertex_index',1,'i4')]
    if key=='face':
        uv=read(me.uv_layers['Portrait'].data,'uv',2)
        assert np.max(np.abs(uv[:,0]-original[a:b,3]/255))<1e-6
        assert np.max(np.abs(1.-uv[:,1]-original[a:b,4]/255))<1e-6
    else:
        paint=read(me.color_attributes['Paint'].data,'color_srgb',4)
        assert np.max(np.abs(paint[:,:3]*255-colors[a:b]))<.08
    for k,fibre in fibres.items():
        mask=kind[a:b]==k
        if not mask.any():continue
        uv=read(me.uv_layers[fibre['layer']].data,'uv',2)[mask]
        rgb=original[a:b,3:6][mask];info=fibre['data']
        expected=(rgb[:,1:]-rgb[:,:1]-info['offset'])/info['scale']
        assert np.max(np.abs(uv-expected))<1e-6
    report['parts'][key]=len(me.polygons)
report['shoeMaterials']=check_shoes(objects,kind,S)
err=float(np.max(np.abs(world-emitted)))
assert err<1e-6;report['maxVertexErrorMetres']=err
# Compare the actual mesh of the reopened stage with game heights at every
# distinct shoe position. The game measures vertically, not along the normal.
surface=next(o for o in sc.objects if o.get('lakeBank'))
plane=np.array([surface.matrix_world@v.co for v in surface.data.vertices])
axis=np.cross(plane[1]-plane[0],plane[2]-plane[0]);axis/=np.linalg.norm(axis)
assert axis[2]>0 and np.linalg.norm(axis-np.array(normal))<1e-6
gradient=-axis[:2]/axis[2]
assert np.max(np.abs(gradient-slope))<1.e-6
bank_report=report['bank']={'stage':take['stage'],'footing':take['footing'],
    'blenderSlopeXY':gradient.tolist(),'tiltDegrees':math.degrees(math.acos(axis[2])),
    'shadowCentreLocalXY':centre.tolist(),'shoes':{}}
for side,shoe in take['shoes'].items():
    indices=np.array([i for i,h in shoe['points']])
    heights=np.array([h for i,h in shoe['points']])
    vertices=emitted[indices].astype(float)
    assert len(vertices)==len(np.unique(part(side+'Flat'),axis=0))
    floor_z=vertices[:,:2]@gradient+(axis@plane[0])/axis[2]
    error=float(np.max(np.abs(floor_z-heights)))
    gaps=vertices[:,2]-floor_z
    assert error<1e-6 and np.min(gaps)>=0
    def measure(key):
        mask=np.isin(indices,shoe[key])
        assert mask.sum()==len(shoe[key])
        return float(np.min(gaps[mask])*1000)
    toe=measure('toe');heel=measure('heel')
    if side=='left':assert max(abs(toe-.8),abs(heel-.8),abs(float(gaps.min())*1000-.8))<.01
    else:assert min(toe,heel)>200
    bank_report['shoes'][side]={'points':len(indices),'forefootMm':round(toe,5),
        'heelMm':round(heel,5),'minimumMm':round(float(np.min(gaps)*1000),5),
        'maxTerrainErrorMm':error*1000}
report['raisedRightMm']=bank_report['shoes']['right']['minimumMm']
report['sourceLeftSoleMm']=bank_report['shoes']['left']['minimumMm']
print('Bank',json.dumps(bank_report),flush=True)
from mathutils.bvhtree import BVHTree
def tree(ob):
    return BVHTree.FromPolygons([v.co for v in ob.data.vertices],[list(p.vertices) for p in ob.data.polygons],all_triangles=True)
bag=tree(objects['bag'])
hair=tree(objects['hair'])
# The neck attachment is intentional. Check the loose hair against the
# coat, both hands, sleeves and free end of the scarf after reopening.
report['hairContacts']={key:len(hair.overlap(tree(objects[key]))) for key in
    ('top','rightSleeve','leftSleeve','rightHand','leftHand','tail','bag')}
for side,pairs in take['wrists'].items():
    gap=max(float(np.linalg.norm(emitted[a]-emitted[b])) for a,b in pairs)
    assert len(pairs)==18 and gap<1.e-6
    report['wrists'][side]={'points':len(pairs),'gapMetres':gap}
    hand=objects[side+'Hand']
    distance=min(bag.find_nearest(v.co)[3] for v in hand.data.vertices)
    report['bag'][side]={'closestPalmVertexMm':round(distance*1000,4),
                         'touchingTrianglePairs':len(bag.overlap(tree(hand)))}
report['bag']['vertexGroups']=[g.name for g in objects['bag'].vertex_groups]
for key in ('top','leftLeg','rightLeg','leftSleeve','rightSleeve'):
    report['bag'][key+'Contacts']=len(bag.overlap(tree(objects[key])))
# Read the waist ring from the actual garment's yarn coordinates. Test the
# complete hem, including trims. The intentional armhole seam is above it.
lo,hi=specs['top']
cloth_uv=read(objects['top'].data.uv_layers['Wool'].data,'uv',2)
waist_ring=(kind[lo:hi]==18)&(np.abs(cloth_uv[:,1]-.636/1.636)<.0001)
assert waist_ring.any()
waist=float(emitted[lo:hi,2][waist_ring].max())
hem_pts=emitted[lo:hi].reshape(-1,3,3)
hem_pts=hem_pts[hem_pts[:,:,2].min(axis=1)<=waist+.000001].reshape(-1,3)
hem=BVHTree.FromPolygons(hem_pts.tolist(),np.arange(len(hem_pts)).reshape(-1,3).tolist(),all_triangles=True)
clashes={}
for key in ('leftHand','rightHand','leftSleeve','rightSleeve','leftLeg','rightLeg',
            'leftShorts','rightShorts','hips'):
    clashes[key]=len(hem.overlap(tree(objects[key])))
report['hem']={'waistMetres':waist,'triangles':len(hem_pts)//3,'intersections':clashes}
print('Hem',json.dumps(report['hem']),flush=True)
cameras={c.name.split('|')[-1].strip():c for c in sc.objects if c.type=='CAMERA'}
assert set(cameras)==set(fit)
for key,c in cameras.items():
    view=np.asarray(c.matrix_world.inverted(),dtype='f4')
    if c.data.type=='PERSP':
        assert key=='Windward' and float(axis@np.array(c.location))>0,'Lake lens below bank'
        assert abs(c.data.lens/c.data.sensor_height-take['lakeView']['lens'])<1e-6
    elif fit[key] is world:
        assert float(axis@view[2,:3])>0,(key,'Lens below bank')
    depth=-(fit[key]@view[2,:3]+view[2,3])
    assert depth.min()>c.data.clip_start and depth.max()<c.data.clip_end
    xy=fit[key]@view[:2,:3].T+view[:2,3]
    aspect=sc.render.resolution_x/sc.render.resolution_y
    height=depth[:,None]*c.data.sensor_height/c.data.lens if c.data.type=='PERSP' else c.data.ortho_scale
    uv=.5+xy/height/(aspect,1.)
    edge=float(min(uv.min(),1.-uv.max()))
    assert edge>.02,(key,edge)
    report['cameras'][key]=round(edge,5)
print('Verified',json.dumps(report['bag'],ensure_ascii=False),flush=True)
draft='--draft' in sys.argv
sc.render.threads_mode='FIXED';sc.render.threads=3
sc.cycles.samples=5 if draft else 14
sc.render.image_settings.color_mode='RGB';sc.render.image_settings.compression=15
sc.render.resolution_percentage=57 if draft else 100
for key in (['Windward','Bag','Grip'] if draft else list(cameras)):
    sc.camera=cameras[key]
    name=('Draft-' if draft else 'Windward-')+('Full' if key=='Windward' else key)+'.png'
    sc.render.filepath=str(ROOT/name)
    bpy.ops.render.render(write_still=True)
    print('Rendered',name,flush=True)
(ROOT/('draft.json' if draft else 'verified.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
