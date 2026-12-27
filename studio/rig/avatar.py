"""Build an editable traveller from avatar.cjs, with no add-ons or imported code.

From the project root, run node studio/rig/avatar.cjs and then
blender --background --factory-startup --disable-autoexec -t 4 --python-exit-code 1 --python studio/rig/avatar.py
Set AVATAR_PROOF=0 to skip rendering. A saved file is always reopened and checked.
"""
from pathlib import Path
import json, os
import bpy
from mathutils import Vector
import numpy as np

job=Path(__file__).resolve().parents[1]/'build'/'avatar'
take=json.loads((job/'take.json').read_text(encoding='utf-8'))
poses,winds,cut=take['poses'],take['winds'],take['sections']
assert len({p['pose']['portrait'] for p in poses})==1,'Facial poses must share one shoulder angle'
assert len({p['pose']['breath'] for p in poses})==1,'Facial poses must share one breathing phase'
file=job/'Traveler.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.name='雪晴  |  旅人'
sc.render.engine='CYCLES'
sc.cycles.samples=24
sc.cycles.max_bounces=1
sc.cycles.transparent_max_bounces=4
sc.cycles.use_denoising=False
sc.render.film_transparent=False
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.resolution_x=1440
sc.render.resolution_y=1600
sc.render.resolution_percentage=100
sc.render.filepath='//portraits/snow-'
sc.render.fps=24
sc.view_settings.view_transform='Standard'
sc.view_settings.look='None'

def collection(name):
    col=bpy.data.collections.new(name)
    sc.collection.children.link(col)
    return col
cast=collection('01   旅人  |  Traveller')
cameras=collection('02   机位  |  Cameras')
studio=collection('03   棚景  |  Studio')
def obj(group,name,data):
    ob=bpy.data.objects.new(name,data)
    group.objects.link(ob)
    return ob

# Use the same units and handedness. Standing at -Y in Blender, the
# viewer sees exactly the same left/right assignment as in portrait mode.
def read(id):
    a=np.fromfile(job/(id+'.f32'),dtype='<f4').reshape(-1,3)
    assert len(a)==3*cut['end'] and np.isfinite(a).all(),id
    return a
def convert(p):
    return np.column_stack((-p[:,0],p[:,2],p[:,1])).astype('f4')
def section(name):
    return slice(3*cut[name],3*min(v for v in cut.values() if v>cut[name]))
basis=read('natural')
samples={p['id']:read(p['id']) for p in poses[1:]+winds}
for p in poses[1:]:
    body=slice(0,cut['face']*3)
    assert np.array_equal(samples[p['id']][body],basis[body]),'Unexpected body motion in '+p['id']
color=read('paint')/255.
surface=np.fromfile(job/'material.i8',dtype='i1').reshape(-1,4)
assert len(surface)==len(basis)
m=surface[:,3]
assert (m[section('face')]==16).all()
assert not (m[section('hair')]==16).any()

def check_apertures():
    # Cornea and mouth UV islands in features.js. Triangle area tests
    # actual eyelid closure regardless of head tilt or eyebrow height.
    face=section('face')
    u,v,_=color[face].reshape(-1,3,3).mean(axis=1).T
    regions=[(v>.69)&(u>lo)&(u<hi) for lo,hi in ((0.,.36),(.36,.694),(.694,1.))]
    def areas(id):
        a,b,c=samples.get(id,basis)[face].reshape(-1,3,3).transpose(1,0,2)
        size=np.linalg.norm(np.cross(b-a,c-a),axis=1)
        return np.array([size[mask].sum() for mask in regions])
    rest=areas('natural')
    assert min(rest[:2])>0.
    for i,id in enumerate(('left','right')):
        relative=areas(id)[:2]/rest[:2]
        assert relative[i]<.05 and relative[1-i]>.95,(id,relative)
    assert (areas('laugh')[:2]<.05*rest[:2]).all()
    assert (areas('awe')[:2]>rest[:2]).all()
    assert min(areas(id)[2] for id in ('joy','laugh','awe'))>rest[2]*2
    print('Verified eye closure, independent winks, surprise and jaw motion.')
check_apertures()

def rigid(sample,reference):
    # Remove the sampled breathing motion from wind-only keys. The
    # neckline stays attached while the free end of the scarf can move.
    a=sample[reference].astype('f8')
    b=basis[reference].astype('f8')
    u,_,vt=np.linalg.svd((a-a.mean(0)).T@(b-b.mean(0)))
    rot=u@vt
    assert np.linalg.det(rot)>.999
    return lambda p:((p-a.mean(0))@rot+b.mean(0)).astype('f4')
for wind in winds:
    a=samples[wind['id']]
    hair=section('hair')
    scarf=section('scarf')
    a[hair]=rigid(a,section('face'))(a[hair])
    a[scarf]=rigid(a,slice(scarf.start,scarf.start+960))(a[scarf])

# Reference key, rim and sky fill from the game shader, in its sRGB
# working space. Store the wash as editable paint on corners. This
# preserves dark linework when changing camera or opening on a laptop.
def unit(x):return np.clip(x,0.,1.)
def smooth(a,b,x):
    q=unit((x-a)/(b-a))
    return q*q*(3.-2.*q)
def mix(a,b,f):return a+(np.asarray(b)-a)*f
def length(a):return np.linalg.norm(a,axis=1,keepdims=True)
def dot(a,b):return np.sum(a*b,axis=1,keepdims=True)
def shade(part):
    s=section(part)
    p=basis[s]
    c=color[s].copy()
    tag=m[s,None]
    n=surface[s,:3].astype('f4')/127.
    n/=np.maximum(length(n),1.e-5)
    view=np.array([-.285,1.675,-1.223])-p
    view/=length(view)
    n*=np.where(dot(n,view)<0.,-1.,1.)
    edge=1.-unit(dot(n,view))
    rim=edge**3
    nl=dot(n,[.3864,.2484,-.8882])
    if part=='face':
        u,v=c[:,0:1],c[:,1:2]
        temple=np.abs(u-.447)
        chin=smooth(.599,.695,v+.16*temple)
        turn=smooth(.267,.392,temple)
        wrap=smooth(-.48,.58,dot(n,[-.5,.57,-.645]))
        tint=mix([.816,.806,.847],[.888,.865,.869],.33+.65*wrap)
        tint*=mix(1.,[.913,.836,.865],np.minimum(.8,chin*.61+.31*turn))
        flank=smooth(.58,.89,edge)*smooth(-.14,.5,nl)*smooth(.12,.28,temple)
        tint+=flank*[.098,.073,.044]
        tint=np.where((u>.92)|(v>.69),[.858,.867,.894],tint*[.969,.946,.953])
        return unit(tint+.005)
    if part=='hair':
        a=p-np.array(take['crown'])
        height=a[:,1:2]
        root=1.-smooth(.126,.226,length(a))
        sun=smooth(-.075,.089,dot(a,[.428,.714,-.843]))
        shine=smooth(.175,.39,c[:,:1])
        high=smooth(-.029,.137,height)
        off=smooth(.055,.141,dot(a,[.74,.79,-.44]))
        contour=smooth(.087,.149,length(a-view*dot(a,view)))*root
        band=1.-smooth(.005,.026,np.abs(height-.056-.12*a[:,:1]+.019*np.sin(17*a[:,2:])))
        # Leave the warm metal and flyaway accents distinct from the
        # aubergine underpainting. The hair rim follows the outer mass.
        dark=1.-smooth(.42,.59,c[:,:1])
        c=c*[.955,.933,.905]+.014
        c+=dark*((1.-sun)*(.3+.7*high)*[.012,.014,.032]+off*shine*[.024,.019,.019])
        c+=dark*band*shine*root*(.36+.64*sun)*[.017,.011,.016]
        c+=dark*contour*sun*(.55+.45*high)*(.61+.39*shine)*[.112,.059,.031]
        c+=dark*sun*root*high*[.024,.019,.016]
        return unit(c*mix(1.,[.918,.947,.963],dark*shine))
    if part=='scarf':
        # The collar has its own painted folds and only a thin warm
        # plane facing the light from screen right.
        side=smooth(.064,.156,-p[:,:1]+.08*p[:,2:3])
        turn=smooth(-.54,.07,-n[:,:1]+.06*n[:,1:2])
        sun=side*(.32+.68*turn)
        wine=c*[.811,.914,.94]+[.012,.018,.007]
        wine+=sun*[.225,.104,.075]
        return unit(mix(wine,c*.915,smooth(.49,.76,c[:,:1])))
    top=unit(n[:,1:2]*.5+.5)
    gray=dot(c,[.25,.64,.11])
    key=.64*smooth(-.086,.034,nl+.034*(top-.6))+.36*np.maximum(0.,nl)
    # The studio's blue sky reflects into the light-coloured wool.
    # Fade the value across the shoulder rather than overexposing it.
    if part=='cape':
        band=smooth(-.27,.26,nl+.034*(top-.6))
        key=.54*band+.46*np.maximum(0.,nl)
        side=smooth(-.048,.104,-p[:,:1])
        light=mix([.767,.733,.714],[1.13,1.055,1.032],.16*key+.82*side)
        light*=1.-.054*smooth(1.286,1.49,p[:,1:2])
    else:
        light=mix((.885+.115*top)*[.819,.847,.932],[1.145,.973,.792],.86*key+.115*top)
    red=(tag==1)&(c[:,:1]>1.74*c[:,2:])&(c[:,1:2]<.51*c[:,:1])
    c=np.where(red,mix(gray,c,.90)*[.965,.984,1.035],c)
    c=c*light+(1.-gray)*[.021,.027,.039]
    c+=rim*smooth(-.54,.39,nl)*[.065,.036,.014]
    # Carry one smooth reflected tone across the neck rings. Only the
    # skin below the jaw receives this scarf bounce, never the face UV.
    shadow=smooth(1.542,1.616,p[:,1:2]-.21*p[:,:1])
    neck=mix([.806,.592,.548],[.591,.377,.394],shadow)
    if part=='coat':
        throat=((tag==2)|(tag==14))&(p[:,1:2]>1.47)&(np.abs(p[:,:1])<.08)
        c=np.where(throat,neck,c)
    return unit(np.where(tag==1,c*[.962,.969,1.023],c))

# Native non-scripted drivers bind expressions to pigment and hair.
def link_value(target,prop,key):
    driver=target.driver_add(prop).driver
    driver.type='AVERAGE'
    v=driver.variables.new()
    v.type='SINGLE_PROP'
    src=v.targets[0]
    src.id_type='KEY'
    src.id=key.id_data
    src.data_path=key.path_from_id('value')
def node(tree,kind,x,y,label=None):
    n=tree.nodes.new('ShaderNode'+kind)
    n.location=(x,y)
    if label:n.name=n.label=label
    return n
def material(name,keys=None):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    tree=mat.node_tree
    tree.nodes.clear()
    connect=tree.links.new
    out=node(tree,'OutputMaterial',850,100)
    light=node(tree,'Emission',615,100)
    connect(light.outputs[0],out.inputs[0])
    attr=node(tree,'VertexColor',40,-175)
    attr.layer_name='Paint'
    result=attr.outputs['Color']
    if keys:
        # Each key drives one local 1024² image, with no UV jumps, bleed
        # between neighbouring charts or paths to an external texture.
        original=None
        for i,item in enumerate(poses):
            label=item['label']
            id=item['id']
            x=-2700+i*270
            im=bpy.data.images.load(str(job/(id+'.png')))
            im.pack()
            im.name='%02d   '%i+label
            im.filepath='//pigment/'+id+'.png'
            tex=node(tree,'TexImage',x,-175,label)
            tex.image=im
            tex.width=240
            tex.extension='EXTEND'
            if original is None:
                original=tex.outputs['Color']
                continue
            mixnode=node(tree,'MixRGB',x,170,'Paint · '+id)
            mixnode.label=label
            mixnode.inputs[0].default_value=0.
            connect(original,mixnode.inputs[1])
            connect(tex.outputs['Color'],mixnode.inputs[2])
            link_value(mixnode.inputs[0],'default_value',keys[id])
            original=mixnode.outputs[0]
        muted=node(tree,'HueSaturation',57,218,'雪光  |  Snowlight')
        muted.inputs['Saturation'].default_value=.925
        connect(original,muted.inputs['Color'])
        wash=node(tree,'MixRGB',315,130,'纸色  |  Wash')
        wash.blend_type='MULTIPLY'
        wash.inputs[0].default_value=1.
        connect(muted.outputs[0],wash.inputs[1])
        connect(result,wash.inputs[2])
        result=wash.outputs[0]
    connect(result,light.inputs[0])
    return mat

def weld(points):
    # A strand touching another in one pose must be free to separate
    # later. Only share corners with an identical trajectory in all keys.
    _,ix,inv=np.unique(points[0],return_index=True,return_inverse=True,axis=0)
    inv=inv.ravel()
    for xyz in points[1:]:
        if np.array_equal(xyz,xyz[ix][inv]):continue
        _,ix,inv=np.unique(np.column_stack((inv,xyz)),return_index=True,return_inverse=True,axis=0)
        inv=inv.ravel()
    return ix,inv.reshape(-1,3)

labels={entry['id']:'%02d   '%i+entry['label'] for i,entry in enumerate(poses+winds)}
names={'face':'01   表情  |  Face','hair':'02   发束  |  Hair','scarf':'03   围巾  |  Scarf',
       'cape':'04   披肩  |  Cape','coat':'05   冬装与身体  |  Figure'}
def part(id,pivot,controls=(),linked=None):
    s=section(id)
    mesh=bpy.data.meshes.new(names[id])
    xyz=convert(basis[s])
    anchor=np.array(pivot,dtype='f4')
    paths={k['id']:convert(samples[k['id']][s]) for k in controls}
    ix,tri=weld([xyz,*paths.values()])
    keep=(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,2]!=tri[:,0])
    corners=np.repeat(keep,3)
    mesh.from_pydata((xyz[ix]-anchor).tolist(),[],tri[keep].tolist())
    mesh.update()
    source=mesh.attributes.new('Source corner','INT','POINT')
    source.data.foreach_set('value',(ix+s.start).astype('i4'))
    # Paint is a per-corner sRGB layer so adjacent strands can have
    # different colours even when they share a root.
    a=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='CORNER')
    rgb=shade(id)[corners]
    rgba=np.ones((len(rgb),4),dtype='f4')
    rgba[:,:3]=rgb
    a.data.foreach_set('color_srgb',rgba.ravel())
    mesh.color_attributes.active_color=a
    if id=='face':
        uv=mesh.uv_layers.new(name='Portrait')
        values=color[s][corners,:2].copy()
        values[:,1]=1.-values[:,1]
        uv.data.foreach_set('uv',values.ravel())
    ob=obj(cast,names[id],mesh)
    ob.location=anchor
    keys={}
    if controls:
        ob.shape_key_add(name=labels['natural'] if id=='face' else '00   静止',from_mix=False)
        for tag,positions in paths.items():
            key=ob.shape_key_add(name=labels[tag],from_mix=False)
            key.data.foreach_set('co',(positions[ix]-anchor).ravel())
            keys[tag]=key
            if linked and tag in linked:link_value(key,'value',linked[tag])
    mesh.materials.append(material(names[id],keys if id=='face' else None))
    print(id,len(mesh.vertices),'vertices,',len(mesh.polygons),'triangles,',len(keys),'relative keys')
    return ob,keys

head,facekeys=part('face',(0.,.007,1.618),poses[1:])
hair,hairkeys=part('hair',(0.,.007,1.618),poses[1:8]+winds,facekeys)
scarf,_=part('scarf',(0.,0.,1.52),winds,hairkeys)
cape,_=part('cape',(0.,0.,1.47))
coat,_=part('coat',(0.,0.,0.))
for child in (head,scarf,cape):child.parent=coat
hair.parent=head
hair.location=(0.,0.,0.)
head['说明']='形态键在右侧数据面板。每次把一种表情调到 1，归零后切换。'
hair['说明']='拂风、回落是可单独调节的风姿。其余形态键跟随表情。'
sc['来源']='VRoid Project / pixiv Inc., CC0 Base_Female. Custom resculpt, clothes, hair, face paint and acting from the game.'
sc['License URL']='https://vroid.pixiv.help/hc/en-us/articles/4402614652569'
sc['Render']='Cycles · web pigment · 24 fps'
sc['Source triangles']=cut['end']
sc['Avatar version']=1
note=bpy.data.texts.new('00   人物编辑说明.txt')
note.write("""雪晴   ·   旅人

选中「01 表情」，在右侧物体数据属性的形态键中调整数值。
把一个表情调到 1，观察眼神、眉梢、嘴角和面颊。归零后回到自然。
左右闭眼以正面画面为准。两个闭眼键可以一起使用。
选中「02 发束」，调节最下方的拂风或回落。围巾会跟着飘动。
紫色数值由原生驱动器联动。常用表情和风姿没有预设关键帧，可以自行打帧。
从「05 冬装与身体」移动整个人物。转动「01 表情」会一起转动头发。

按 F12 渲染。选中摄影机，按 Ctrl 加小键盘 0 切换机位。
05 号为横幅特写，切换后在输出属性把分辨率改为 1920 × 1080。
其余摄影机使用默认的 1440 × 1600。
材质预览或渲染模式可以查看眼睛、口腔和线稿。每种神态使用一张内嵌贴图。
面部材质中的贴图节点可分别换画。其余物体可在顶点绘制模式修改 Paint 颜色。
本文件为可编辑站姿与表情工程，身体是静态网格。动作和游戏逻辑保留在网页源码中。

面部拓扑以 VRoid Project（pixiv Inc.）发布的 CC0 Base_Female 为基础重新雕刻。
头发、服装、绘色和姿态来自本作。原始授权说明见场景自定义属性 License URL。
""")
bpy.data.texts.new('01   采样记录.json').write(json.dumps(take,ensure_ascii=False,indent=2))

# A paper-blue backdrop, with a cool soft contact shadow under the feet.
world=bpy.data.worlds.new('冬日天光  |  Studio')
world.use_nodes=True
sc.world=world
tree=world.node_tree
tree.nodes.clear()
window=node(tree,'TexCoord',-735,0)
xyz=node(tree,'SeparateXYZ',-525,0)
gradient=node(tree,'ValToRGB',-300,0)
ramp=gradient.color_ramp
ramp.interpolation='EASE'
ramp.elements[0].color=(.696,.691,.82,1.)
ramp.elements[1].color=(.442,.49,.721,1.)
stop=ramp.elements.new(.41)
stop.color=(.459,.494,.673,1.)
stop=ramp.elements.new(.78)
stop.color=(.632,.615,.739,1.)
sky=node(tree,'Background',20,0)
out=node(tree,'OutputWorld',250,0)
tree.links.new(window.outputs['Window'],xyz.inputs[0])
tree.links.new(xyz.outputs['Y'],gradient.inputs[0])
tree.links.new(gradient.outputs[0],sky.inputs[0])
tree.links.new(sky.outputs[0],out.inputs[0])

def shadow():
    mat=bpy.data.materials.new('接触影  |  Contact')
    mat.use_nodes=True
    t=mat.node_tree
    t.nodes.clear()
    tex=node(t,'TexCoord',-920,0)
    length=node(t,'VectorMath',-700,0)
    length.operation='LENGTH'
    curve=node(t,'ValToRGB',-492,0)
    curve.color_ramp.interpolation='EASE'
    curve.color_ramp.elements[0].color=(.52,.52,.52,1.)
    curve.color_ramp.elements[1].color=(0.,0.,0.,1.)
    clear=node(t,'BsdfTransparent',-105,0)
    ink=node(t,'Emission',-105,-178)
    ink.inputs[0].default_value=(.19,.23,.36,1.)
    mixnode=node(t,'MixShader',140,0)
    out=node(t,'OutputMaterial',394,0)
    t.links.new(tex.outputs['Object'],length.inputs[0])
    t.links.new(length.outputs['Value'],curve.inputs[0])
    t.links.new(curve.outputs[0],mixnode.inputs[0])
    t.links.new(clear.outputs[0],mixnode.inputs[1])
    t.links.new(ink.outputs[0],mixnode.inputs[2])
    t.links.new(mixnode.outputs[0],out.inputs[0])
    data=bpy.data.meshes.new('Footing')
    data.from_pydata([(-1,-1,0),(1,-1,0),(1,1,0),(-1,1,0)],[],[(0,1,2,3)])
    data.materials.append(mat)
    for i in (-1,1):
        ob=obj(studio,'靴底  |  Contact',data)
        ob.parent=coat
        # Offset the overlapping transparent sheets below the 2.5 mm
        # boot soles so both contacts are visible on all renderers.
        angle=-take['bodyYaw']
        x,y=i*.088,-.055-i*.028
        ob.location=(x*np.cos(angle)-y*np.sin(angle),x*np.sin(angle)+y*np.cos(angle),.00025*(i+1))
        ob.rotation_euler[2]=angle
        ob.scale=(.238,.393,1.)
        ob.hide_select=True
shadow()

def camera(label,place,aim,lens):
    data=bpy.data.cameras.new(label)
    data.clip_start=.01
    data.clip_end=40.
    data.sensor_fit='VERTICAL'
    data.sensor_height=24.
    data.lens=lens
    ob=obj(cameras,label,data)
    ob.location=place
    ob.rotation_euler=(Vector(aim)-Vector(place)).to_track_quat('-Z','Y').to_euler()
    return ob
shotnames=['01   近景  |  Portrait','02   全身  |  Standing','03   侧颜  |  Profile',
           '04   长发  |  Reverse','05   回望  |  Cinema']
sc.camera=camera(shotnames[0],(.285,-1.223,1.675),(-.033,0.,1.626),46.)
camera(shotnames[1],(.59,-4.6,1.46),(-.145,.022,.933),50.)
camera(shotnames[2],(-.91,-.97,1.714),(-.016,.012,1.596),41.)
camera(shotnames[3],(1.42,3.34,1.66),(-.08,.10,1.29),55.)
camera(shotnames[4],(.215,-1.29,1.65),(-.099,-.045,1.636),60.)
head.select_set(True)
head.active_shape_key_index=1
bpy.context.view_layer.objects.active=head
bpy.context.view_layer.update()
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=4.
        space.overlay.show_overlays=False
        space.shading.type='MATERIAL'
        space.shading.use_scene_world=True
        space.clip_start=.01
    if area.type=='PROPERTIES':area.spaces.active.context='DATA'
bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)


# Check the portable file in a clean session, including driver evaluation.
bpy.ops.wm.open_mainfile(filepath=str(file),use_scripts=False)
sc=bpy.context.scene
assert len([o for o in sc.objects if o.type=='CAMERA'])==len(shotnames)
images=[i for i in bpy.data.images if i.source=='FILE']
assert len(images)==len(poses)
assert all(i.packed_file and tuple(i.size)==(1024,1024) for i in images)
parts={id:sc.objects[name] for id,name in names.items()}
head,hair=parts['face'],parts['hair']
def select_pose(mood='natural',gust=None):
    for obj,choices,id in [(head,poses[1:],mood),(hair,winds,gust)]:
        for item in choices:
            obj.data.shape_keys.key_blocks[labels[item['id']]].value=float(item['id']==id)
    bpy.context.view_layer.update()

def verify_geometry(id,key):
    ob=parts[id]
    ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    index=np.empty(len(ob.data.vertices),dtype='i4')
    ob.data.attributes['Source corner'].data.foreach_get('value',index)
    buf=np.empty(3*len(index),dtype='f4')
    ev.data.vertices.foreach_get('co',buf)
    points=buf.reshape(-1,3)+np.array(ev.matrix_world.translation)
    ref=convert(samples.get(key,basis)[index])
    err=float(np.abs(points-ref).max())
    assert err<2.e-6,(id,key,err)
for item in poses:
    key=item['id']
    select_pose(key)
    for id in names:verify_geometry(id,key)
    nodes=head.data.materials[0].node_tree.nodes
    for other in poses[1:]:
        value=nodes['Paint · '+other['id']].inputs[0].default_value
        assert abs(value-float(key==other['id']))<.0001,(key,other['id'],value)
for item in winds:
    key=item['id']
    select_pose(gust=key)
    verify_geometry('hair',key)
    verify_geometry('scarf',key)
    verify_geometry('face','natural')
select_pose()
for id in names:verify_geometry(id,'natural')
print('Reopened file matches every source pose. Verified',len(images),'packed textures.',flush=True)

if os.environ.get('AVATAR_PROOF','1')!='0':
    def render(name,camera=0,mood='natural',gust=None,quality=75,samples=10):
        sc.camera=sc.objects[shotnames[camera]]
        sc.render.resolution_percentage=quality
        sc.cycles.samples=samples
        sc.render.filepath=str(job/(name+'.png'))
        select_pose(mood,gust)
        bpy.ops.render.render(write_still=True)
    render('portrait',quality=100,samples=20)
    render('standing',1,quality=100,samples=16)
    render('profile',2,'shy')
    render('reverse',3, gust='gust')
    for i,item in enumerate(poses):
        render('proof/%02d-%s'%(i,item['id']),mood=item['id'],quality=35,samples=10)
    sc.render.resolution_x=1920
    sc.render.resolution_y=1080
    render('cinematic',4,'soft',quality=100,samples=16)
    print('Saved views under',job,flush=True)
