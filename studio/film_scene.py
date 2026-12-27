"""Build a portable animation layout in Blender 4.5 LTS from the game stage.
Run after shore.py, stage.cjs and paint.cjs. This does not require a GUI.
"""
from pathlib import Path
from mathutils import Vector,Matrix
from bpy_extras.anim_utils import action_get_channelbag_for_slot
import bpy, numpy as np, json, math, os, gc
from math import sin,cos,pi,tau
root=Path(__file__).resolve().parent
job=root/'build'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.open_mainfile(filepath=str(job/'shore.blend'))
sc=bpy.context.scene
frame=json.loads((job/'frame.json').read_text(encoding='utf-8'))
takes=json.loads((job/'takes.json').read_text(encoding='utf-8'))
atlas=json.loads((job/'expressions.json').read_text(encoding='utf-8'))
columns,tile,gutter=(atlas[k] for k in ('columns','tile','gutter'))
rows=math.ceil(len(atlas['cells'])/columns)
cx,cy,cz,yaw=(frame[k] for k in ('x','y','z','yaw'))
ct,st=cos(yaw),sin(yaw)
V=Vector
sc.frame_start=1;sc.frame_end=takes[-1]['frame']
assert atlas['poseFrames']==[s['frame'] for s in takes],'Motion stream and expression sheet differ'
sc.render.fps=atlas['fps']
sc.render.fps_base=1
sc.render.film_transparent=False
sc.render.resolution_percentage=100
sc.render.resolution_x=1920;sc.render.resolution_y=1080
sc.render.image_settings.file_format='PNG'
sc.render.filepath='//frames/snow-'
sc.render.engine='CYCLES'
sc.cycles.samples=20;sc.cycles.use_denoising=True
sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=1;sc.cycles.glossy_bounces=2
sc.cycles.use_adaptive_sampling=True
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.view_settings.exposure=-.1
# Every image is packed and all material names in the Outliner are meaningful.
def picture(name,title):
    im=bpy.data.images.load(str(job/(name+'.png')))
    im.pack()
    im.name=title
    im.filepath='//textures/'+name+'.png'
    return im
sky=picture('dome','01  北国群山 • dawn panorama')
face=picture('face','02  面部手绘 • expression atlas')
assert tuple(face.size)==(columns*tile,rows*tile) and len(atlas['order'])==sc.frame_end
face['Columns']=columns;face['Cell pixels']=tile;face['Gutter pixels']=gutter
face['Source frames']=[cell['frame'] for cell in atlas['cells']]
# These are references for hand editing, not a runtime script. Retain the
# recorded frame numbers and normalized eye / lip targets inside the file.
bpy.data.texts.new('01   表情采样  |  Poses.json').write(json.dumps(atlas,indent=2))
def col(name,parent=None):
    a=bpy.data.collections.new(name)
    (parent or sc.collection).children.link(a)
    return a
cast=col('04   旅行者与雪狐    •    Characters')
costume=col('旅人  |  Layers & folds',cast)
animal=col('雪铃狐  |  Coat & whiskers',cast)
coast=col('05   星镜湖    •    Lake & footbridge')
castle=col('06   星霜城    •    Starfrost court')
village=col('07   铃风镇    •    Town')
valley=col('08   山野    •    Valley')
forest=col('09   针叶林    •    Forest')
back=col('10   远景    •    Painted horizon')
def obj(group,name,data):
    o=bpy.data.objects.new(name,data);group.objects.link(o);return o
def ctrl(group,name,xyz):
    e=obj(group,name,None);e.location=xyz;e.empty_display_type='PLAIN_AXES';e.empty_display_size=.33
    return e
girl=ctrl(cast,'旅人 • placement',(0,0,0))
fox=ctrl(cast,'雪狐 • placement',(-1.29,.32,0))
# Mesh color is deliberately a warm/cool base wash. In Cycles a small
# emission term preserves the original hand-colored albedo in deep shade.
def newmat(name):
    a=bpy.data.materials.new(name);a.use_nodes=True
    t=a.node_tree;t.nodes.clear()
    output=t.nodes.new('ShaderNodeOutputMaterial');output.location=(420,0)
    return a,t,output
def tint(name,power=.18,rough=.89,tex=False,diffuse=1.):
    a,t,out=newmat(name)
    bs=t.nodes.new('ShaderNodeBsdfPrincipled');bs.location=(50,0)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Specular IOR Level'].default_value=.106*diffuse
    bs.inputs['Emission Strength'].default_value=power
    if tex:
        src=t.nodes.new('ShaderNodeTexImage');src.image=face;src.extension='EXTEND'
        uv=t.nodes.new('ShaderNodeTexCoord');uv.location=(-1040,0)
        # Preserve a full-size editable UV island. Convert to atlas coordinates
        # in this material, leaving the half-texel border inside each gutter.
        size=t.nodes.new('ShaderNodeVectorMath');size.operation='MULTIPLY';size.location=(-825,0)
        size.name='Portrait Size';size.label='画幅  |  Cell scale'
        span=tile-2*gutter-1
        size.inputs[1].default_value=(span/face.size[0],span/face.size[1],1.)
        t.links.new(uv.outputs['UV'],size.inputs[0])
        delta=t.nodes.new('ShaderNodeVectorMath');delta.operation='ADD';delta.location=(-603,0)
        delta.name='Portrait Tile';delta.label='表情格  |  Expression offset'
        t.links.new(size.outputs[0],delta.inputs[0]);t.links.new(delta.outputs[0],src.inputs[0])
        shift=delta.inputs[1];last=None
        for f,cell in enumerate(atlas['order'],1):
            if cell==last:continue
            row,col=divmod(cell,columns)
            shift.default_value=((col*tile+gutter+.5)/face.size[0],
                                 1.-((row+1)*tile-gutter-.5)/face.size[1],0)
            for axis in (0,1):shift.keyframe_insert('default_value',index=axis,frame=f)
            last=cell
        t.animation_data.action.name='旅人 • 眼神与笑容  |  Facial timing'
        for fc in t.animation_data.action.fcurves:
            for k in fc.keyframe_points:k.interpolation='CONSTANT'
    else:
        src=t.nodes.new('ShaderNodeVertexColor');src.layer_name='Paint'
    src.location=(-303,0)
    tint_color=src.outputs['Color']
    if tex:
        # Warm reflection from the scarf on a face in open blue shade.
        src.location=(-332,0)
        bounce=t.nodes.new('ShaderNodeMixRGB');bounce.location=(-114,0)
        bounce.name='Scarf bounce';bounce.label='雪地反光与围巾暖色'
        bounce.blend_type='MULTIPLY';bounce.inputs[0].default_value=1.
        bounce.inputs[2].default_value=(.956,.747,.743,1.)
        t.links.new(tint_color,bounce.inputs[1])
        tint_color=bounce.outputs[0]
    t.links.new(tint_color,bs.inputs['Emission Color'])
    # The same physical lights reach the traveller as reach the snow.
    # Only a fraction of that light modulates the ink and face pigment.
    if diffuse<1.:
        out.location=(680,0);bs.location=(294,0)
        scatter=t.nodes.new('ShaderNodeVectorMath');scatter.operation='SCALE'
        scatter.location=(87,120);scatter.label='漫反射  |  Snow light'
        scatter.inputs['Scale'].default_value=diffuse
        t.links.new(tint_color,scatter.inputs[0]);tint_color=scatter.outputs[0]
    t.links.new(tint_color,bs.inputs['Base Color'])
    t.links.new(bs.outputs[0],out.inputs[0]);return a
materials=[tint('Stone & wool  |  漫反射'),tint('Figure  |  角色底色',.36),tint('Face  |  面部',.94,.93,True,.15),
    tint('Amber panes  |  灯光',1.82),tint('Painted glass  |  彩色玻璃',.41),tint('Powder  |  雪',.061)]
def lakeMaterial():
    a,t,out=newmat('Silver-blue lake ice  |  薄冰')
    bs=t.nodes.new('ShaderNodeBsdfPrincipled');bs.location=(37,0)
    bs.inputs['Base Color'].default_value=(.095,.246,.332,1.)
    bs.inputs['Roughness'].default_value=.105
    bs.inputs['Metallic'].default_value=.31
    bs.inputs['Specular IOR Level'].default_value=.88
    bs.inputs['IOR'].default_value=1.33
    # Tiny wind-polished grooves scatter the painted sky in the reflection.
    uv=t.nodes.new('ShaderNodeTexCoord');uv.location=(-944,-91)
    stretch=t.nodes.new('ShaderNodeVectorMath');stretch.operation='MULTIPLY';stretch.location=(-763,-112)
    stretch.inputs[1].default_value=(.82,16.,.7)
    t.links.new(uv.outputs['Object'],stretch.inputs[0])
    noise=t.nodes.new('ShaderNodeTexNoise');noise.location=(-547,-176)
    noise.inputs['Scale'].default_value=.78;noise.inputs['Detail'].default_value=2.
    t.links.new(stretch.outputs[0],noise.inputs[0])
    bump=t.nodes.new('ShaderNodeBump');bump.location=(-236,-172)
    bump.inputs['Strength'].default_value=.17;bump.inputs['Distance'].default_value=.007
    t.links.new(noise.outputs['Fac'],bump.inputs['Height']);t.links.new(bump.outputs[0],bs.inputs['Normal'])
    t.links.new(bs.outputs[0],out.inputs[0]);return a
materials.append(lakeMaterial())
wardrobe={'coat':tint('Boots & coat  |  靴子与外套',.61,diffuse=.48),
          'cape':tint('Cape  |  羊毛披肩',.71,diffuse=.35),
          'scarf':tint('Winter scarf  |  酒红围巾',.85,diffuse=.23),
          'face':materials[2],'hair':tint('Locks & hairpin  |  发束与星簪',.87,diffuse=.17)}
for o in sc.objects:
    if o.type=='LIGHT' and o.data.type=='SUN':o.visible_glossy=False
def airlight(a):
    t=a.node_tree;out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
    base=out.inputs[0].links[0].from_socket
    out.location=(838,28)
    depth=t.nodes.new('ShaderNodeCameraData');depth.location=(-95,-660)
    gate=t.nodes.new('ShaderNodeMapRange');gate.location=(131,-490)
    gate.inputs['From Min'].default_value=14.;gate.inputs['From Max'].default_value=173.
    gate.inputs['To Max'].default_value=.67;gate.clamp=True
    t.links.new(depth.outputs['View Distance'],gate.inputs['Value'])
    mist=t.nodes.new('ShaderNodeEmission');mist.location=(338,-263)
    mist.inputs[0].default_value=(.435,.581,.814,1)
    mix=t.nodes.new('ShaderNodeMixShader');mix.location=(608,15)
    t.links.new(gate.outputs[0],mix.inputs[0]);t.links.new(base,mix.inputs[1])
    t.links.new(mist.outputs[0],mix.inputs[2]);t.links.new(mix.outputs[0],out.inputs[0])
for i in (0,3,4,5,6):airlight(materials[i])
# A cylindrical panorama in latitude / longitude coordinates. No camera
# projection for the buildings, cast, trees, relief or boat. Those are meshes.
def dome():
    n=224;m=47
    verts=[];quads=[];coords=[]
    def row(j):return j*(n+1)
    for j in range(m+1):
        el=-.12+j*1.69/m
        for k in range(n+1):
            u=k/n;a=u*tau-yaw
            verts.append((451*cos(el)*sin(a),451*cos(el)*cos(a)-8.234,451*sin(el)+2.468))
            coords.append((max(.000001,min(.999999,u)),max(.00001,min(.9999,el/.82))))
            if j<m and k<n:
                i=row(j)+k
                quads.append((i,i+1,i+n+2,i+n+1))
    mesh=bpy.data.meshes.new('Horizon • UV')
    mesh.from_pydata(verts,[],quads);mesh.update()
    uv=mesh.uv_layers.new(name='Horizon')
    uv.data.foreach_set('uv',np.array(coords,dtype='f4')[np.array(quads).ravel()].ravel())
    a,t,out=newmat('Distant mountains  |  远山天光')
    src=t.nodes.new('ShaderNodeTexImage');src.image=sky;src.extension='EXTEND';src.location=(-448,0)
    em=t.nodes.new('ShaderNodeEmission');em.location=(18,0);em.inputs['Strength'].default_value=1.22
    t.links.new(src.outputs['Color'],em.inputs['Color']);t.links.new(em.outputs[0],out.inputs[0])
    mesh.materials.append(a)
    sphere=obj(back,'Morning • 360°',mesh)
    sphere.visible_shadow=False;sphere.visible_diffuse=False;sphere.visible_transmission=False
    sphere.visible_volume_scatter=False;sphere.display_type='TEXTURED'
    return sphere
dome_obj=dome()
# For portable rendering without add-ons or text scripts, the motion is
# carried by a few seconds of sparse, editable blend-shape keys.
dtype=[('p','<f4',3),('c','<f4',3),('n','i1',3),('m','i1')]
def read(name):return np.memmap(job/(name+'.bin'),dtype=dtype,mode='r')
def convert(a):
    x=a[:,0]-cx;y=a[:,1]-cy;z=a[:,2]-cz
    return np.stack((x*ct+z*st,x*st-z*ct,y),axis=1).astype('f4')
positions={o:convert(np.array([s[k] for s in takes],dtype='f4')) for o,k in [(girl,'hero'),(fox,'fox')]}
for handle,keys in positions.items():
    handle.location=keys[0]
def localnorm(a):
    x,y,z=a[:,0],a[:,1],a[:,2]
    return np.stack((x*ct+z*st,x*st-z*ct,y),axis=1).astype('f4')
triangles=0
def colour_attr(me,colors):
    a=me.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
    rgba=np.ones((len(colors),4),dtype='f4');rgba[:,:3]=np.clip(colors,0.,1.)
    a.data.foreach_set('color_srgb',rgba.ravel())
    me.color_attributes.active_color=a
def animated_corners(frames,take):
    # Merge only corners that remain together in every pose. Two strands
    # touching on the first frame may separate during a much later gust.
    # Successively split the ambiguous groups without holding the complete
    # trajectory of each corner in memory.
    ref=frames[0]['p'][take]
    _,ix,inv=np.unique(ref,return_index=True,return_inverse=True,axis=0)
    inv=inv.ravel()
    for sample in frames[1:]:
        xyz=sample['p'][take]
        if np.array_equal(xyz,xyz[ix][inv]):continue
        key=np.column_stack((inv,xyz))
        _,ix,inv=np.unique(key,return_index=True,return_inverse=True,axis=0)
        inv=inv.ravel()
    return ix,inv
def mesh_part(name,group,data,mask,parent=None,frames=None,part=None):
    global triangles
    ids=np.flatnonzero(mask)
    if ids.size==0:return
    take=(ids[:,None]*3+np.array([0,1,2])).ravel()
    a=data[take];p=convert(a['p']);m=a['m'].astype('i')
    if frames:
        ix,inv=animated_corners(frames,take)
    else:
        key=np.rint(p*100000).astype('i4')
        _,ix,inv=np.unique(key,return_index=True,return_inverse=True,axis=0)
    vert=p[ix];inv=inv.reshape((-1,3)).astype('i')
    keep=(inv[:,0]!=inv[:,1])&(inv[:,0]!=inv[:,2])&(inv[:,1]!=inv[:,2])
    faces=inv[keep]
    if not len(faces):return
    loops=faces.ravel()
    corners=np.repeat(keep,3);a=a[corners];m=m[corners]
    normals=localnorm(a['n'].astype('f4')/127.)
    colors=(a['c']/255.).astype('f4')
    # Material 16 encodes the current single portrait as [255*u,255*v,0].
    # Canvas has its origin at top left, Blender at bottom left.
    isface=m==16
    if isface.any():
        assert (np.abs(colors[isface,2])<1.e-6).all(),'Expected single-portrait UVs'
        uvs=np.stack((colors[:,0],1.-colors[:,1]),axis=1).astype('f4')
        colors[isface]=[1.,.814,.738]
    if part=='hair':
        # A narrow warm rim stays attached to the tips as the head turns.
        # Protect the bright metal hairpin and the ink at the silhouette.
        a=p[corners]-convert(np.array([frame['crown']]))[0]
        root=np.clip((.226-np.linalg.norm(a,axis=1))/.1,0.,1.)
        shine=np.clip((colors[:,0]-.17)/.19,0.,1.)*np.clip((.59-colors[:,0])/.17,0.,1.)
        reach=np.clip(.32+6.9*a[:,2]+4.*a[:,0],0.,1.)
        rim=np.clip((np.hypot(a[:,0],a[:,2])-.076)/.064,0.,1.)
        colors+=(shine*reach*root*(.24+.76*rim))[:,None]*[.113,.057,.03]
        colors+=np.clip((.57-colors[:,:1])/.22,0.,1.)*[.032,.042,.04]
    elif part=='scarf':
        sun=np.clip((-.045-p[corners,0])/.125,0.,1.)[:,None]
        colors=colors*[.845,.912,.946]+[.056,.086,.075]+sun*[.157,.067,.051]
    elif part=='cape':
        # Wool facing the blue snow is in soft shade, with a warmer
        # leading edge under the sunrise. Carry the wash into each pose.
        wrap=np.clip((.106-p[corners,0])/.25,0.,1.)[:,None]
        colors*=np.array([.861,.828,.86])+wrap*[.292,.22,.172]
    colors[m==11]=[.44,.652,.758]
    glow=m==13
    if glow.any():
        emission=colors[glow]*.67+.33*np.array([1.,.766,.45]);colors[glow]=emission
    usemat=np.where(m==16,2,np.where(m==13,3,np.where(m==11,6,np.where(m==14,4,np.where(m==9,5,1 if parent else 0)))))
    # Game palette 14 is shared by ink, cloth, hair and glass. Give
    # each garment its own independently editable material in Blender.
    if part:
        slot=[wardrobe[part]];slots=np.zeros(len(faces),dtype='i')
    else:
        ids,slots=np.unique(usemat[::3],return_inverse=True)
        slot=[materials[int(i)] for i in ids]
    # Keep the placement handle either on the ground or at the centre of a zone.
    anchor=np.array(parent.location,dtype='f4') if parent else (vert.max(0)+vert.min(0))*.5
    me=bpy.data.meshes.new(name)
    me.vertices.add(len(vert));me.vertices.foreach_set('co',(vert-anchor).ravel())
    me.loops.add(len(loops));me.loops.foreach_set('vertex_index',loops)
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start',np.arange(0,len(loops),3,dtype='i'))
    me.update(calc_edges=True)
    for material in slot:me.materials.append(material)
    me.polygons.foreach_set('material_index',slots.ravel().astype('i'))
    # The game uses two-sided shading. Align the packed split normals with
    # the winding of each patch before loading the normals on mesh corners.
    faceNormals=np.empty(len(faces)*3,dtype='f4')
    me.polygons.foreach_get('normal',faceNormals)
    fn=np.repeat(faceNormals.reshape((-1,3)),3,axis=0)
    normals[(normals*fn).sum(1)<0]*=-1
    me.polygons.foreach_set('use_smooth',np.ones(len(faces),dtype=bool))
    if len(faces)<52000:me.normals_split_custom_set(normals.tolist())
    colour_attr(me,colors)
    if isface.any():
        uv=me.uv_layers.new(name='Portrait UV')
        uv.data.foreach_set('uv',uvs.ravel())
    ob=obj(group,name,me)
    if parent:ob.parent=parent
    else:ob.location=anchor
    triangles+=len(faces)
    if frames:
        ob.shape_key_add(name='Basis',from_mix=False)
        prev=1;held=[]
        for i,sample in enumerate(frames[1:],1):
            where=convert(sample['p'][take[ix]])-positions[parent][i]
            at=takes[i]['frame']
            key=ob.shape_key_add(name=('Breeze ' if at<=97 else 'Step ')+'%03d'%at,from_mix=False)
            key.data.foreach_set('co',where.ravel())
            key.value=0.;key.keyframe_insert(data_path='value',frame=prev)
            key.value=1.;key.keyframe_insert(data_path='value',frame=at)
            key.value=0.
            if held:held[-1].keyframe_insert(data_path='value',frame=at)
            prev=at;held.append(key)
        action=me.shape_keys.animation_data.action
        action.name=name+' • 24 fps'
        for fc in action.fcurves:
            for k in fc.keyframe_points:k.interpolation='LINEAR'
    return ob

def actor_samples(prefix):
    frames=[read(prefix+str(i)) for i in range(len(takes))]
    # Check every triangle corner before converting a single shape key.
    # UVs must retain the same order even when the jaw and cheeks move.
    m=frames[0]['m']
    face=m==16
    uv=frames[0]['c'][face]
    for i,sample in enumerate(frames):
        if not np.array_equal(sample['m'],m) or not np.array_equal(sample['c'][face],uv):
            raise ValueError('%s topology or UVs changed at frame %d'%(prefix,takes[i]['frame']))
        if not np.isfinite(sample['p']).all():
            raise ValueError('%s contains invalid coordinates at frame %d'%(prefix,takes[i]['frame']))
    return frames
def actors():
    frames=actor_samples('hero')
    data=frames[0];m=data['m'][::3]
    labels={'coat':'05   外套与靴子  |  Coat','cape':'04   披肩  |  Cape',
            'scarf':'03   围巾  |  Scarf','face':'01   表情  |  Face','hair':'02   发束  |  Hair'}
    cuts=[frame['sections'][k] for k in (*labels,'end')]
    assert cuts[0]==0 and cuts[-1]==len(m) and min(np.diff(cuts))>0,'Incomplete traveller layers'
    for (part,label),start,end in zip(labels.items(),cuts,cuts[1:]):
        mask=np.zeros_like(m,dtype=bool);mask[start:end]=True
        if part=='face':assert np.array_equal(mask,m==16),'Unexpected face chart'
        mesh_part(label,costume,data,mask,girl,frames,part)
    frames=actor_samples('fox')
    data=frames[0];m=data['m'][::3]
    mesh_part('01   雪狐  |  White fox',animal,data,np.ones_like(m,dtype=bool),fox,frames)
actors()
def linear(obj):
    # Camera transforms and optical data may share an Action. In Blender
    # 4.5 the legacy fcurves accessor exposes only its first slot.
    animation=obj.animation_data
    channels=action_get_channelbag_for_slot(animation.action,animation.action_slot)
    assert channels and len(channels.fcurves),obj.name
    for fc in channels.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
for handle,keys in positions.items():
    for s,x in zip(takes,keys):
        handle.location=x;handle.keyframe_insert('location',frame=s['frame'])
    linear(handle)
sc.frame_set(1)
print('Cast:',triangles,'triangles',flush=True)
# Work in districts, with a stable local origin for every major feature.
# Small material islands like snow caps remain with their buildings.
def scenery(name):
    data=read(name)
    x,y,z=data['p'].reshape(-1,3,3).mean(axis=1).T
    m=data['m'][::3];free=np.ones_like(m,dtype=bool)
    def region(group,label,match,cell=0):
        mask=free&match
        if not mask.any():return
        free[mask]=False
        blocks=(np.floor(x/cell)+100*np.floor(z/cell)).astype('i') if cell else np.zeros_like(m)
        n=0
        for value in np.unique(blocks[mask]):
            ids=np.flatnonzero(mask&(blocks==value))
            for part in range(0,ids.size,45000):
                tmp=np.zeros_like(free)
                tmp[ids[part:part+45000]]=True
                n+=1
                mesh_part(label+'   %02d'%n,group,data,tmp)
    if name=='fir':
        region(forest,'云杉  |  Conifers',free,35)
    elif name=='gifts':
        region(village,'礼物  |  Parcels',free)
    elif name=='details':
        region(valley,'远山  |  Relief',m==15)
        region(coast,'冰面  |  Lake',m==11)
        region(valley,'风景  |  Landforms',free,60)
    else:
        region(coast,'湖冰  |  Ice sheet',m==11)
        region(valley,'山体  |  Alpine ridge',m==15)
        region(castle,'正殿  |  Great hall',(z<-44)&(z>-103)&(abs(x)<11)&(y>.18))
        region(castle,'西翼  |  West spires',(z<-44)&(z>-103)&(x<-10)&(x>-37))
        region(castle,'东翼  |  East spires',(z<-44)&(z>-103)&(x>10)&(x<37))
        region(coast,'长桥  |  Causeway',(abs(x)<4.55)&(z<4.5)&(z>-46))
        region(village,'街巷  |  Village',(abs(x)<38)&(z>1)&(z<69),25)
        region(valley,'雪原  |  Winter valley',free,50)
    print(name,triangles,'triangles so far',flush=True)
    gc.collect()
for file in ('world','fir','details','gifts'):scenery(file)
rig=sc.camera.users_collection[0]
def lens(name,place,aim,angle):
    data=bpy.data.cameras.new(name);data.clip_start=.025;data.clip_end=800.
    data.sensor_fit='VERTICAL';data.sensor_height=24.
    data.lens=12./math.tan(angle*.5)
    ob=obj(rig,name,data);ob.location=place
    ob.rotation_euler=(V(aim)-V(place)).to_track_quat('-Z','Y').to_euler()
    return ob
def look(ob,frame,origin,target,angle,focus=8.,stop=9.):
    ob.location=origin;ob.rotation_euler=(V(target)-V(origin)).to_track_quat('-Z','Y').to_euler()
    ob.data.lens=12./math.tan(.5*angle)
    ob.keyframe_insert('location',frame=frame)
    ob.keyframe_insert('rotation_euler',frame=frame)
    ob.data.keyframe_insert('lens',frame=frame)
    ob.data.dof.use_dof=True
    ob.data.dof.focus_distance=focus;ob.data.dof.aperture_fstop=stop
    ob.data.dof.aperture_blades=8
    ob.data.keyframe_insert('dof.focus_distance',frame=frame)
    ob.data.keyframe_insert('dof.aperture_fstop',frame=frame)
cam=sc.camera
look(cam,1,(0,-8.234,2.468),(0,20,4.134),1.138)
look(cam,54,(.23,-7.54,2.265),(-.26,20,3.92),1.108)
# The head stays in the right third, leaving negative space for the breeze.
# End the dolly at the same bearing, height and focal ratio as the lake view.
def lake_closeup(distance,orbit,pan,pitch):
    a=math.pi+orbit
    origin=V((-sin(a)*distance*cos(.047),-cos(a)*distance*cos(.047),1.692-distance*sin(.047)))
    direction=V((sin(a+pan)*cos(pitch),cos(a+pan)*cos(pitch),sin(pitch)))
    return origin,origin+direction
wide_place,wide_aim=lake_closeup(1.244,-.188,-.081,.006)
close_place,close_aim=lake_closeup(1.14,-.082,-.091,.018)
close_lens=2*math.atan(math.tan(math.radians(29))/(1.74*1.405))
look(cam,55,wide_place,wide_aim,.458,1.154,5.2)
look(cam,97,close_place,close_aim,close_lens,1.043,5.65)
angle=-2.47;shift=.096
for i,sample in enumerate(takes):
    if sample['frame']<98:continue
    d=3.48+.24*min(1.,max(0.,(sample['speed']-1.64)/2.88))
    xyz=V(positions[girl][i])
    eye=xyz+V((-sin(angle)*d,-cos(angle)*d,.941+d*.049))
    target=eye+V((sin(angle+shift)*d,cos(angle+shift)*d,-d*.049))
    look(cam,sample['frame'],eye,target,.761,d,4.62)
linear(cam);linear(cam.data)
closeup=lens('04   微风 • Portrait',close_place,close_aim,close_lens)
closeup.data.dof.use_dof=True
closeup.data.dof.focus_distance=1.043;closeup.data.dof.aperture_fstop=5.65
medium=lens('05   冰上 • Side view',(3.6,-.25,1.26),(-.66,.295,1.034),.709)
lake=lens('06   清晨 • Horizon',(-1.5,-3.1,.83),(-14.,68.,12.),.86)
sc.camera=cam
for frame,name in [(1,'湖畔  |  First light'),(55,'微风  |  Breeze'),(63,'回望  |  Glance'),
                   (75,'微笑  |  Smile'),(85,'闭眼  |  Laugh'),(95,'睁眼  |  Reopen'),(98,'跟拍  |  Tracking'),
                   (107,'起步  |  Walk'),(179,'轻跑  |  Run'),(237,'收步  |  Settle')]:
    sc.timeline_markers.new(name,frame=frame)
sc.frame_set(1)
sc['Animation']='1–264 @ 24fps. Lake, portrait, tracking, walk, run and stop.'
sc['Game triangles']=triangles
sc['Paintings']='Original painted panoramas. Source plates and art notes are in the source archive.'
brief=bpy.data.texts.new('00   阅读说明  |  Start here.txt')
brief.write("""星铃物语  ·  雪晴  |  风与雪          After the snow
────────────────────────────────────────
用空格键预览 11 秒的动画。第 1 至 54 帧湖面推进，第 55 至 97 帧是人物近景。
第 98 至 264 帧切到侧面，人物和雪狐起步、加速奔跑、放慢后收步。
按 F12 用 Cycles 渲染。材质预览或渲染模式可查看脸部贴图、天空和冰面。
在 90 摄影机集合中选中 04，按 Ctrl + 数字键 0 切至人物近景。
面部图集和全天穹图片已打包。打开此工程不需要插件或执行脚本。

01–03   原生可改的白桦、积雪、芦苇与木船。局部原点在旅人的脚下。
04      两个十字形父物体控制旅人和雪狐的轨迹，可编辑位置关键帧。
        形态键记录发束、围巾、转头、呼吸与迈步。第 63 帧回望，75 帧微笑，
        85 帧闭眼笑，95 帧睁眼。切换到材质预览后查看这些动作。
        面部网格保留完整 UV。在面部材质的 Portrait Tile 节点调整表情关键帧。
        贴图每行六格，从左上开始排列。要改表情时可解包图片后重绘相应格子。
        01 表情采样记录每格的来源帧和动作值，供查阅。每格保留四像素外边。
05–09   从同一游戏版本导出的实景网格。可独立编辑，未绑定到网页的导出逻辑。
10      原创绘景天球。它给远山着色，近景的城堡与树木为三维建模。
90      六个可切换机位与太阳光。

仅当要将 01–03 中的岸边模型回写网页时，手动运行文本 export_shore.py。
它只在当前工程旁生成 shore.js。将此文件移至源码的 journey 目录后重建离线版。
工程内其余更改用于独立的美术和影片制作。网页的实时光影和 Cycles 渲染会有差别。
""")
# Keep the opening viewport lightweight even on a laptop. The actual
# render uses the packed textures, lake material and physical morning sun.
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active;v.clip_end=850.;v.clip_start=.015
        v.region_3d.view_perspective='CAMERA'
        v.region_3d.view_camera_zoom=3.5
        v.overlay.show_overlays=False
        v.shading.type='SOLID';v.shading.color_type='VERTEX'
        v.shading.show_cavity=True
        v.shading.show_object_outline=False
        v.shading.show_specular_highlight=False
for o in bpy.context.selected_objects:o.select_set(False)
bpy.context.view_layer.objects.active=girl
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(job/'AfterSnow.blend'),compress=True)
print('Saved',len(sc.objects),'objects,',triangles,'imported triangles',flush=True)
if os.environ.get('STAR_PROOF'):
    sc.render.resolution_percentage=50
    sc.cycles.samples=3
    for view,label,f in [(cam,'wide',1),(cam,'portrait',65),(cam,'laugh',85),(cam,'tracking',154),(cam,'run',202)]:
        sc.frame_set(f)
        sc.camera=view
        sc.render.filepath=str(job/('preview-'+label+'.png'))
        bpy.ops.render.render(write_still=True)


