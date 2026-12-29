"""Build a live garment preview from a Wool.blend with embedded Cloth caches.
blender -b -t 1 -Y Wool.blend -P finish.py [-- coat.blend]
"""
from pathlib import Path
from math import pi,sin,cos,floor,atan2,radians
import sys, json
import bpy
import numpy as np
from mathutils import Vector

root=Path(bpy.data.filepath).parent
dest=root/(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'Coat.blend')
assert dest.resolve()!=Path(bpy.data.filepath).resolve()
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.frame_set(1)
S=json.loads((root/'target.json').read_text(encoding='utf8'))
assert S['cut']['id']=='oat'
N=S['count']; assert N==scene.frame_end
sim=np.fromfile(root/'solved.f32',dtype='<f4').reshape(N,-1,3)
coat,=[o for o in scene.objects if o.get('linked_coat')]
sources={k:coat for k in S['parts']}
offsets={};count=0
for key,d in S['parts'].items():
    offsets[key]=count;count+=d['cols']*len(d['rows'])
assert count==len(coat.data.vertices)
proxies={o['collision_for']:o for o in scene.objects if 'collision_for' in o}
assert set(proxies)==set(sources)==set(S['parts'])
assert all(o.modifiers[0].point_cache.is_baked for o in sources.values())
def collection(name):
    c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
show=collection('03  面料与成衣  |  Garment')
stage=collection('04  摄影与灯光  |  Studio')
# Wool grain uses the cut's coordinates, never global or camera space.
def material(name,color,texture=True):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    tree=m.node_tree;links=tree.links;nodes=tree.nodes
    p=nodes['Principled BSDF'];p.location=(480,180)
    nodes['Material Output'].location=(800,180)
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=.86 if texture else .34
    p.inputs['Sheen Weight'].default_value=.19 if texture else .04
    if not texture:return m
    tex=nodes.new('ShaderNodeAttribute');tex.attribute_name='pattern_m';tex.location=(-660,160)
    fleck=nodes.new('ShaderNodeTexNoise');fleck.location=(-390,160)
    fleck.inputs['Scale'].default_value=715;fleck.inputs['Detail'].default_value=2.4
    links.new(tex.outputs['Vector'],fleck.inputs['Vector'])
    dye=nodes.new('ShaderNodeValToRGB');dye.location=(-100,220)
    for i,gain in enumerate((.57,1.43)):
        e=dye.color_ramp.elements[i];e.position=(.21,.79)[i];e.color=(*(c*gain for c in color),1)
    links.new(fleck.outputs['Fac'],dye.inputs['Fac'])
    links.new(dye.outputs['Color'],p.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump');bump.location=(130,-80)
    bump.inputs['Distance'].default_value=.00036;bump.inputs['Strength'].default_value=.37
    links.new(fleck.outputs['Fac'],bump.inputs['Height'])
    links.new(bump.outputs['Normal'],p.inputs['Normal'])
    return m
palette=[material('01  杏白双面呢',(.654,.556,.417)),
         material('02  翻领与侧袋',(.702,.597,.468)),
         material('03  罗纹滚边',(.434,.337,.253)),
         material('04  栗色里衬',(.169,.116,.089)),
         material('05  黄铜包边',(.363,.216,.117),False),
         material('06  琥珀扣面',(.211,.100,.061),False),
         material('07  扣眼',(.016,.012,.017),False),
         material('08  缝线',(.644,.442,.254),False),
         material('09  茶色扣底',(.093,.046,.036),False)]
palette[4].node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.76

def live_controller():
    """Reproject every point, including the facings, onto the live solver.
    i00...i11 name four original cage vertices; field values never need a script
    or frame handler after saving. A surface vertex samples its own index.
    """
    tree=bpy.data.node_groups.new('成衣  ·  四点随动  |  Live Cloth','GeometryNodeTree')
    tree.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    cage=tree.interface.new_socket(name='Cloth',in_out='INPUT',socket_type='NodeSocketObject')
    tree.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    link=tree.links.new
    def node(id,x,y):
        n=tree.nodes.new(id);n.location=(x,y);return n
    def attr(key,kind,x,y):
        n=node('GeometryNodeInputNamedAttribute',x,y);n.data_type=kind
        n.inputs['Name'].default_value=key;return n.outputs['Attribute']
    def mix(a,b,t,x,y):
        n=node('ShaderNodeMix',x,y);n.data_type='VECTOR'
        for v,i in [(t,0),(a,4),(b,5)]:link(v,n.inputs[i])
        return n.outputs['Result'] if n.outputs['Result'].enabled else n.outputs[1]
    i=node('NodeGroupInput',-1550,700);o=node('NodeGroupOutput',1510,700)
    base=node('GeometryNodeObjectInfo',-1300,510);link(i.outputs['Cloth'],base.inputs['Object'])
    t=attr('pattern_u','FLOAT',-460,780)
    v=attr('pattern_v','FLOAT',-150,790)
    h=attr('rise_m','FLOAT',440,100)
    result=[]
    for c,field in enumerate(['GeometryNodeInputPosition','GeometryNodeInputNormal']):
        field=node(field,-1290,-140-c*1290)
        vals=[]
        for j,k in enumerate(['i00','i10','i01','i11']):
            y=400-290*j-1290*c
            index=attr(k,'INT',-980,y)
            n=node('GeometryNodeSampleIndex',-700,y);n.data_type='FLOAT_VECTOR';n.domain='POINT'
            link(index,n.inputs['Index']);link(base.outputs['Geometry'],n.inputs['Geometry'])
            link(field.outputs[0],n.inputs['Value']);vals.append(n.outputs['Value'])
        y=340-1290*c
        ab=mix(*vals[:2],t,-430,y)
        cd=mix(*vals[2:],t,-430,y-540)
        result.append(mix(ab,cd,v,-150,y-250))
    normal=node('ShaderNodeVectorMath',140,-800);normal.operation='NORMALIZE'
    link(result[1],normal.inputs[0])
    scale=node('ShaderNodeVectorMath',720,-70);scale.operation='SCALE'
    link(normal.outputs[0],scale.inputs[0]);link(h,scale.inputs['Scale'])
    pos=node('GeometryNodeSetPosition',1160,700)
    link(i.outputs['Geometry'],pos.inputs['Geometry'])
    link(result[0],pos.inputs['Position']);link(scale.outputs[0],pos.inputs['Offset'])
    link(pos.outputs['Geometry'],o.inputs['Geometry'])
    return tree,cage.identifier
project,source_pin=live_controller()

class Cut:
    def __init__(self,kind):
        d=S['parts'][kind]
        self.kind=kind;self.rows=d['rows'];self.n=d['cols']
        self.pts=[];self.cells=[];self.mat=[];self.attr=[]
        self.V=np.array([v.co[:] for v in coat.data.vertices])[offsets[kind]:]
    def vertex(self,a,v,h=0):
        u=a/(2*pi)*self.n
        row=np.interp(v,self.rows,np.arange(len(self.rows)))
        i=floor(u);j=min(len(self.rows)-2,int(row))
        f=u-i;g=row-j
        A=j*self.n+i%self.n;B=j*self.n+(i+1)%self.n
        C=A+self.n;D=B+self.n
        p=(self.V[A]*(1-f)+self.V[B]*f)*(1-g)+(self.V[C]*(1-f)+self.V[D]*f)*g
        r=.173 if self.kind=='body' else .062
        self.pts.append(p.tolist())
        z=offsets[self.kind]
        self.attr.append((A+z,B+z,C+z,D+z,f,g,h,[r*sin(a),r*cos(a),(.43 if self.kind=='body' else .24)*v]))
        return len(self.pts)-1
    def strip(self,rows,material,closed=False,reverse=False):
        prev=None
        for j,row in enumerate(rows):
            cur=[self.vertex(*pt) for pt in row]
            if prev is not None:
                for i in range(len(row)-(0 if closed else 1)):
                    b=(i+1)%len(row)
                    F=[prev[i],prev[b],cur[b],cur[i]]
                    self.cells.append(F[::-1] if reverse else F)
                    self.mat.append(material(j-1,i) if callable(material) else material)
            prev=cur
    def finish(self,title,garment=True,thickness=.0032,subdiv=1):
        me=bpy.data.meshes.new(title);me.from_pydata(self.pts,[],self.cells);me.update()
        o=bpy.data.objects.new(title,me);show.objects.link(o)
        o['preview_for' if garment else 'trim_for']=self.kind
        for m in palette:me.materials.append(m)
        for field,values in zip(['i00','i10','i01','i11','pattern_u','pattern_v','rise_m','pattern_m'],zip(*self.attr)):
            dim=3 if field=='pattern_m' else 1
            dtype='INT' if field[0]=='i' else ('FLOAT_VECTOR' if dim==3 else 'FLOAT')
            a=me.attributes.new(field,dtype,'POINT')
            a.data.foreach_set('vector' if dim==3 else 'value',np.array(values,dtype='i' if dtype=='INT' else 'f').ravel())
        for pol,ix in zip(me.polygons,self.mat):pol.material_index=ix;pol.use_smooth=True
        mod=o.modifiers.new('从 Cloth 读取表面','NODES')
        mod.node_group=project;mod[source_pin]=sources[self.kind]
        if subdiv:
            sub=o.modifiers.new('整理衣纹','SUBSURF')
            sub.levels=subdiv;sub.render_levels=subdiv+1
        if thickness:
            sol=o.modifiers.new('呢绒厚度','SOLIDIFY')
            sol.thickness=thickness;sol.offset=-1
            sol.material_offset=3 if garment else 0;sol.material_offset_rim=2 if garment else 0
        return o
def smooth(t):
    t=max(0.,min(1.,t));return t*t*(3-2*t)
def front(v):
    return .545-.432*smooth((v+.426)/1.258)-.062*smooth((v-.62)/.417)

shell={}
for name,title in [('body','01  前后身与下摆'),('left','02  左袖'),('right','03  右袖')]:
    P=Cut(name)
    P.strip([[(2*pi*i/P.n,v) for i in range(P.n)] for v in P.rows],0,closed=True)
    # The cap edge sits inside the overlapping raglan yoke. Close the
    # display copy at this edge, leaving all solver vertices untouched.
    if name!='body':
        P.cells.append(list(reversed(range(P.n))))
        P.mat.append(0)
    shell[name]=P.finish(title)
    if name=='body':continue
    cuff=Cut(name)
    cuff.strip([[(2*pi*i/P.n,v,h) for i in range(P.n)] for v,h in
            [(.539,-.002),(.547,.001),(.552,.0028),(.558,.003),(.562,.002),(.57,.0003),(.59,-.002)]],
            lambda j,i:2 if j<3 else 0,closed=True)
    cuff.finish(title+'  ·  袖袢',False,.0009)
# The collar, pocket lips and front turnback are actual oat pattern-space
# contours reattached to the solved garment. They are not separate Cloth panels.
P=Cut('body')
wrap=[(-.236,-.002),(-.172,.002),(-.115,.005),(-.045,.008),(-.006,.010),(.012,.011),(.035,.007),(.036,-.005)]
P.strip([[(front(v)+a,v,h*(.29+.71*smooth((v+.507)/.271))*(1+.19*smooth((v-.34)/.5))) for a,h in wrap] for v in P.rows],
        lambda j,i:3 if i==6 else 0)
collar=[(0,-.002),(.19,.016),(.42,.031),(.66,.041),(.84,.041),(.941,.038),(1,.035),(.981,.026),(.9,.012),(.827,-.002)]
arr=[]
for t in np.linspace(0,1,27):
    ease=smooth(t/.34)*smooth((1-t)/.307)
    arr.append([(-.811+1.435*t+.093*(f-.8),-.592+.024*t+f*(.072*ease+.096+.104*t+.058*sin(pi*t))*(.79+.21*ease),
                 (.512*r+.009*np.exp(-((t-.744)/.172)**2))*ease-.005*(1-ease)) for f,r in collar])
P.strip(arr,lambda j,i:3 if i>5 else 1,reverse=True)
for s in (-1,1):
    welt=[(.097,-.003),(.051,.002),(.005,.0035),(-.019,.006),(-.028,.01),(-.037,.009),(-.139,.008),(-.211,.006),(-.23,.003),(-.236,-.003)]
    arr=[]
    for t in np.linspace(0,1,19):
        end=smooth(t/.085)*smooth((1-t)/.085)
        arr.append([(s*(.955-.23*t+.023*sin(pi*t)+da),.251+.312*t+.054*da,.78*r*(.23+.77*end)-.005*(1-end)-.002*(1-t)) for da,r in welt])
    P.strip(arr,lambda j,i:3 if 1<=i<=2 else 0,reverse=s>0)
P.finish('04  翻领、门襟及两侧嵌线袋',False,.00165)
P=Cut('body')
def fastening(a0,v0):
    # The button centres are the same (angle, length) pairs as the live
    # double front. Raise the shank when resting on the placket turnback.
    k=.014/.019
    dy=.313/.636 if v0<0 else .354-.055
    base=.002+.007*smooth((a0-front(v0)+.20)/.2)
    def pt(x,y,z):
        return (a0+x*k/.205,v0+y*k/dy,base+z*k)
    def button(x,y,contour,mat,count=24):
        P.strip([[pt(x+r*cos(t),y+r*sin(t),z) for t in np.arange(count)*(2*pi/count)]
                 for r,z in contour],mat,closed=True)
    button(0,0,[(.009,-.004),(.018,.002),(.019,.005),(.019,.008),(.018,.011),(.016,.013),
                (.014,.013),(.013,.011),(.012,.011),(.0001,.011)],lambda j,i:4 if j<4 else (8 if j<7 else 5))
    for a in [-1,1]:
        for b in [-1,1]:
            button(a*.0035,b*.0035,[(.0019,.010),(.0017,.0119),(.0001,.012)],6,10)
        P.strip([[pt(.0035*a+u,v,.0129) for u in [-.00084,.00084]]
                 for v in [-.004,-.003,.003,.004]],7)
for v in [-.237,-.045,.269]:
    for sign in (-1,1):fastening(sign*(.32-.039*v),v)
buttons=P.finish('05  双排琥珀扣  ·  黄铜包边',False,0)
buttons['button_count']=6
for o in [coat,*proxies.values()]:
    o.hide_render=True;o.hide_set(True)
# Subject-follow composition. Use one smoothed target for all three orthographic
# cameras: no handheld jitter and sufficient margin at full sleeve extension.
def smooth_track(points,radius):
    kernel=np.hanning(2*radius+3)[1:-1]
    kernel/=sum(kernel)
    return np.array([np.convolve(np.pad(ax,radius,mode='edge'),kernel,'valid') for ax in points.T]).T
def animate(ob,prop,values):
    init=values[0]
    setattr(ob,prop,tuple(init) if np.ndim(init)>0 else float(init))
    ob.keyframe_insert(data_path=prop,frame=1)
    # A camera and its data share one action with different slots.
    action=ob.animation_data.action
    slot=ob.animation_data.action_slot
    curves=action.layers[0].strips[0].channelbag(slot).fcurves
    assert any(c.data_path==prop for c in curves)
    for curve in curves:
        if curve.data_path!=prop:continue
        vs=values if values.ndim==1 else values[:,curve.array_index]
        curve.keyframe_points.add(N-1)
        for f,pt in enumerate(curve.keyframe_points):
            pt.co=(f+1,float(vs[f]));pt.interpolation='LINEAR'
        curve.update()
        assert abs(curve.evaluate(N)-vs[-1])<1e-5
aim=smooth_track((sim[:,:648,:].min(axis=1)+sim[:,:648,:].max(axis=1))*.5,16)
frame=sim-aim[:,None,:]
scene.render.resolution_x=1280;scene.render.resolution_y=1024;scene.render.resolution_percentage=100
aspect=scene.render.resolution_x/scene.render.resolution_y
def camera(title,offset):
    cam=bpy.data.cameras.new(title);cam.type='ORTHO';cam.clip_start=.03;cam.clip_end=20
    o=bpy.data.objects.new(title,cam);stage.objects.link(o)
    q=(-Vector(offset)).to_track_quat('-Z','Y');o.rotation_euler=q.to_euler()
    animate(o,'location',aim+np.array(offset))
    xy=frame@np.array(q.to_matrix())[:,:2]
    extent=np.max(np.abs(xy)*[1.,aspect],axis=(1,2))*2
    # Keep the focal length steady for all walking, stopping and jumping.
    # Ease outward to reveal both sleeve ends ahead of the gliding pose.
    before=max(extent[:520])*1.13
    after=max(extent)*1.21
    scales=np.array([before+(after-before)*smooth((j-480)/58) for j in range(N)])
    if np.min(scales/extent)<1.101:
        scales*=max(1.,1.101*np.max(extent/scales))
    animate(cam,'ortho_scale',scales)
    print(title,'width',round(before,3),round(after,3),'min margin',round((1-max(extent/scales))/2,4))
    return o
scene.camera=camera('A  门襟  ·  Front',(-1.1,-3.45,.73))
camera('B  侧身  ·  Profile',(3.34,-1.35,.47))
camera('C  后身  ·  Back',(1.22,3.65,.79))
def light(title,offset,size,power,color):
    lamp=bpy.data.lights.new(title,type='AREA');lamp.energy=power;lamp.size=size;lamp.shape='DISK';lamp.color=color
    o=bpy.data.objects.new(title,lamp);stage.objects.link(o)
    animate(o,'location',aim+np.array(offset))
    o.rotation_euler=(-Vector(offset)).to_track_quat('-Z','Y').to_euler()
light('北窗  |  Key',(-1.1,-1.6,1.55),1.42,92,(1,.927,.842))
light('柔光  |  Fill',(1.15,-.62,.35),1.5,25,(.776,.86,1.))
light('背光  |  Rim',(.43,1.53,1.12),.89,121,(.79,.876,1.))
world=bpy.data.worlds.new('雪窗');scene.world=world;world.use_nodes=True
nodes=world.node_tree.nodes;link=world.node_tree.links.new
env=nodes['Background'];env.inputs[0].default_value=(.66,.748,1,1);env.inputs[1].default_value=.43
env.location=(-160,90)
path=nodes.new('ShaderNodeLightPath');path.location=(-470,340)
paper=nodes.new('ShaderNodeBackground');paper.inputs[0].default_value=(.799,.854,.914,1);paper.location=(-115,-100)
mix=nodes.new('ShaderNodeMixShader');mix.location=(165,180)
link(path.outputs['Is Camera Ray'],mix.inputs[0]);link(env.outputs[0],mix.inputs[1]);link(paper.outputs[0],mix.inputs[2])
out=nodes['World Output'];out.location=(430,180);link(mix.outputs[0],out.inputs['Surface'])
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.cycles.max_bounces=4;scene.cycles.diffuse_bounces=2;scene.cycles.preview_samples=8
scene.view_settings.view_transform='AgX'
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//frames/coat-'
scene.sync_mode='FRAME_DROP'
for s,title in zip(S['samples'],['01  静立','02  迈步','03  疾跑','04  急停','05  再起步','06  跑跳','07  展翼']):
    scene.timeline_markers.new(title,frame=1+s['start'])
scene['cloth_samples']=N
scene['sample_fps']=S['fps']
scene['source']='初霁 / 杏白双排短大衣'
scene['cut_id']='oat'
scene['integration']='Live Cloth → Geometry Nodes → Subdivision → Solidify'
scene['clock_scale']='sqrt(1000)/60'
doc=bpy.data.texts.new('先读我  |  播放与编辑.txt')
doc.write("""杏白双排短大衣     /     跨片接触     ·     60 fps     ·     630 帧

按空格播放，或拖动时间线查看静止、步行、跑动、急停、跑跳与展翼。
如果当前界面用空格打开搜索，可使用时间线下方的播放按钮。
A 拍门襟，B 拍袖筒，C 拍后身。选择相机后按 Ctrl + 数字键 0 切换。
渲染用冷暖柔光与毛呢材质，实体视图适合快速检查。

03  面料与成衣
成衣的三个主体、翻领、门襟、袖口、袋唇及扣子由几何节点读取 01 的
实际解算结果。表面细分、厚度、面料纹理和装饰只在这一层出现。
装饰通过原版的裁片坐标跟随衣身，并不单独进行物理解算。

01  布料
在大纲里关掉 03，点亮 01 中对象右侧的眼睛，便可看到 1,176 个布点。
三件布片共用原生 Cloth 修改器。肩领及袖山固定，向下逐渐放松。
绝对形态键保留实机动作，并已在腋下收进重叠。Cloth 缓存在其后求解。
统一缓存已嵌入工程。修改物理前请另存副本并释放烘焙。

02  碰撞体
支撑躯干和双臂的动态碰撞壳，默认隐藏。共享的自碰撞包含衣片间接触。
每侧袖山前六圈固定，所夹的五条搭接带保留为插肩缝接区。衣片未焊接。
这是衣料检查工程，不含完整人体。未将头发、围巾或皮肤当作接触面。
根部位移按三轴缩放用于惯性激励，保留真实姿态和袖口轨迹。

原始源版本为《初霁》。前摆缩短 55 毫米，外袖增量 6 毫米。\n缓存单位为米，采样表 wool.json 位移单位为毫米。
""")
scene.frame_set(1);bpy.context.view_layer.update()
bpy.context.view_layer.objects.active=shell['body']
for ar in bpy.context.screen.areas:
    if ar.type=='VIEW_3D':
        v=ar.spaces.active
        v.camera=scene.camera
        v.region_3d.view_perspective='CAMERA'
        v.region_3d.view_camera_zoom=11
        v.overlay.show_overlays=False
        v.shading.type='SOLID';v.shading.light='STUDIO';v.shading.color_type='MATERIAL'
        v.shading.show_cavity=True;v.shading.cavity_type='BOTH'
        v.shading.show_object_outline=False
        v.shading.background_type='VIEWPORT';v.shading.background_color=(.23,.266,.327)
        v.show_gizmo=False
    elif ar.type=='PROPERTIES':
        ar.spaces.active.context='MODIFIER'
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
print('Delivered',dest,flush=True)
