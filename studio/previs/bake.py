import bpy, math, sys, json
from pathlib import Path
from mathutils import Vector as V, Quaternion as Q, Matrix
from math import sin, cos, tau, atan2, sqrt

base=Path(__file__).resolve().parent
mode='Bind'
bind=json.loads((base/'Bind.json').read_text(encoding='utf8'))
chains=bind['chains']
curves=bind['curves']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Snow | Bind | Wind'
bpy.context.preferences.filepaths.save_version=0
scene.render.fps=60
scene.render.fps_base=1
scene.frame_start=1
scene.frame_end=133
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1
arm=bpy.data.armatures.new('Snow skeleton')
rig=bpy.data.objects.new('Armature',arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
joints={}
def bone(name,a,b,parent=None):
    o=arm.edit_bones.new(name)
    o.head=a
    o.tail=b
    o.use_deform=True
    if parent:o.parent=arm.edit_bones[parent]
    joints[name]=(V(a),V(b),parent)
    return o
H=1.024
bone('Hips',(0,0,H),(0,0,1.149))
bone('Spine',(0,0,1.149),(0,0,1.303),'Hips')
bone('Spine1',(0,0,1.303),(0,.006,1.463),'Spine')
bone('Spine2',(0,.006,1.463),(0,.006,1.527),'Spine1')
bone('Neck',(0,.006,1.527),(0,.006,1.641),'Spine2')
bone('Head',(0,.006,1.641),(0,.006,1.897),'Neck')
sides=[('Left',1),('Right',-1)]
for side,s in sides:
    x=s*.083
    def p(u):return (u*s,.006,1.463)
    bone(side+'Shoulder',p(.037),p(.183),'Spine2')
    bone(side+'Arm',p(.183),p(.434),'%sShoulder'%side)
    bone(side+'ForeArm',p(.434),p(.683),side+'Arm')
    bone(side+'Hand',p(.683),p(.798),side+'ForeArm')
    bone(side+'UpLeg',(x,0,H),(x,0,.572),'Hips')
    bone(side+'Leg',(x,0,.572),(x,0,.124),side+'UpLeg')
    bone(side+'Foot',(x,0,.124),(x,-.123,.029),side+'Leg')
    bone(side+'ToeBase',(x,-.123,.029),(x,-.189,.029),side+'Foot')
assert len(joints)==22
def crown(row):
    x,y,z=(row[i]-bind['pivot'][i] for i in range(3))
    return V((0,.006,1.641))+bind['scale']*V((x,z,y))
def lock_name(label,i):return 'Hair'+label+'_%02d'%(i+1)
for label,(key,*knots) in chains.items():
    parent='Head'
    for i,(a,b) in enumerate(zip(knots,knots[1:])):
        name=lock_name(label,i)
        branch=bone(name,crown(curves[key][a]),crown(curves[key][b]),parent)
        if i:branch.use_connect=True
        parent=name
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type='STICK'
rig.show_in_front=False
verts=[];faces=[];mats=[];weights={}
palette={'Navy':(.058,.113,.21),'Sky':(.15,.316,.439),'Cuff':(.674,.435,.28),
 'Snow':(.927,.832,.716),'Scarf':(.57,.055,.084),'Leg':(.083,.083,.133),
 'Boot':(.213,.102,.075),'Sole':(.056,.031,.04),'Skin':(.927,.626,.463),'Hair':(.102,.05,.051)}
palette.update(Ink=(.024,.016,.030),Under=(.044,.026,.042),Walnut=(.077,.038,.050),
               Auburn=(.116,.052,.058),Chestnut=(.155,.067,.056),
               Cinnamon=(.252,.105,.075),Copper=(.44,.189,.095))
def add(v,w):
    idx=len(verts);verts.append(tuple(v))
    if isinstance(w,str):w={w:1}
    for k,val in w.items():weights.setdefault(k,{}).setdefault(val,[]).append(idx)
    return idx
def face(v,mat):
    faces.append(v);mats.append(list(palette).index(mat))
def ring(name,color,rows,x=0,y=0,n=16,side=0):
    start=[]
    for row in rows:
        z,w,d=row[:3];cx,cy=(row[3],row[4]) if len(row)>4 else (x,y)
        group=row[5] if len(row)>5 else name
        rr=[]
        for i in range(n):
            u=w*cos(tau*i/n);v=d*sin(tau*i/n)
            pt=(z*side,cy+u,cx+side*v) if side else (cx+u,cy+v,z)
            rr.append(add(pt,group))
        if start:
            for i in range(n):face((start[i-1],start[i],rr[i],rr[i-1]),color)
        else:face(tuple(reversed(rr)),color)
        start=rr
    face(tuple(start),color)
def ball(name,mat,location,rx,ry,rz,n=12):
    x,y,z=location
    ring(name,mat,[(z+rz*sin(tau*i/24),rx*max(.025,cos(tau*i/24)),ry*max(.025,cos(tau*i/24))) for i in range(-6,7)],x,y,n)
def body(z,w,d,group):return (z,w,d,0,0,group)
ring('Hips','Navy',[body(.922,.16,.12,'Hips'),body(1.008,.169,.126,'Hips'),body(1.103,.151,.116,'Hips'),
 body(1.158,.137,.112,'Spine'),body(1.245,.142,.115,'Spine'),body(1.31,.15,.117,'Spine1'),
 body(1.386,.182,.13,'Spine1'),body(1.439,.198,.121,'Spine2'),body(1.479,.188,.103,'Spine2'),body(1.519,.104,.079,'Spine2')],n=22)
ring('Hips','Sky',[(.982,.176,.132),(1.022,.172,.134),(1.101,.153,.122)],n=22)
ring('Hips','Navy',[(.929,.164,.095),(.96,.168,.126),(.992,.163,.124)],n=22)
ring('Hips','Cuff',[(1.093,.157,.126),(1.123,.152,.122)])
ring('Neck','Skin',[(1.496,.054,.062),(1.67,.05,.055)])
ring('Neck','Scarf',[(1.489,.14,.129),(1.535,.128,.127),(1.571,.106,.102)])
ring('Spine2','Scarf',[(1.428,.213,.13),(1.452,.211,.131),(1.503,.154,.131)])
ball('Head','Skin',(0,-.003,1.749),.103,.112,.132,20)
ring('Head','Hair',[(1.71,.106,.095,0,.038),(1.754,.113,.117,0,.025),
 (1.793,.112,.122,0,.003),(1.837,.098,.111),(1.881,.058,.066),(1.897,.011,.015)],n=20)
ball('Head','Skin',(0,-.11,1.729),.011,.016,.012)
for side,s in sides:
    x=s*.083
    ball('Head','Hair',(s*.041,-.103,1.748),.008,.008,.009)
    ball('Head','Skin',(s*.104,.001,1.746),.013,.017,.026)
    for z,name in [(1.375,'Spine1'),(1.3,'Spine1'),(1.221,'Spine')]:
        ball(name,'Cuff',(s*.044,-.118,z),.008,.009,.009,8)
    def sleeve(b,c,rows):ring(side+b,c,rows,1.463,.006,14,s)
    sleeve('Shoulder','Navy',[(.076,.059,.057),(.171,.069,.066),(.199,.06,.054)])
    sleeve('Arm','Sky',[(.156,.047,.047),(.187,.068,.066),(.229,.066,.062),(.381,.053,.055),(.449,.048,.05)])
    sleeve('ForeArm','Sky',[(.405,.046,.043),(.454,.054,.055),(.491,.057,.056),(.625,.046,.047),(.667,.044,.043)])
    sleeve('ForeArm','Cuff',[(.63,.049,.049),(.657,.048,.048)])
    sleeve('Hand','Boot',[(.646,.032,.032),(.687,.035,.033),(.733,.043,.029),(.788,.029,.024),(.799,.015,.015)])
    ball(side+'Hand','Boot',(s*.723,-.032,1.457),.031,.018,.019)
    ring(side+'UpLeg','Leg',[(.553,.05,.05),(.633,.058,.061),(.813,.071,.072),(.952,.078,.081),(1.053,.072,.068)],x)
    ring(side+'UpLeg','Navy',[(.815,.073,.079),(.883,.08,.083),(.969,.082,.089),(1.04,.077,.078)],x)
    ring(side+'UpLeg','Sky',[(.82,.074,.08),(.845,.077,.082)],x)
    ball(side+'Leg','Leg',(x,0,.572),.055,.056,.054)
    ring(side+'Leg','Boot',[(.092,.043,.044),(.159,.048,.049),(.276,.054,.057),(.393,.068,.069),(.484,.069,.069),(.504,.058,.059)],x)
    ring(side+'Leg','Leg',[(.471,.057,.056),(.575,.054,.054)],x)
    ring(side+'Leg','Cuff',[(.461,.07,.07),(.481,.07,.07)],x)
    ring(side+'Leg','Cuff',[(.158,.049,.051),(.174,.05,.052)],x)
    # Slightly rounded toe. Match the actual sole contact patches.
    for mat,rows in [('Sole',[(.002,.049,.024,.038),(.017,.054,.029,.037)]),
                     ('Sole',[(.009,.051,.101,-.084),(.026,.061,.126,-.056)]),
                     ('Boot',[(.026,.061,.126,-.056),(.057,.061,.127,-.056),(.087,.056,.102,-.034),(.135,.051,.062,-.002)])]:
        start=[]
        for z,w,d,oy in rows:
            rr=[]
            for i in range(16):
                y=oy+d*sin(tau*i/16)
                blend=max(0,min(1,(-y-.115)/.05))
                rr.append(add((x+w*cos(tau*i/16),y,z),{side+'Foot':1-blend,side+'ToeBase':blend}))
            if start:
                for i in range(16):face((start[i-1],start[i],rr[i],rr[i-1]),mat)
            else:face(tuple(reversed(rr)),mat)
            start=rr
        face(tuple(start),mat)
# The pinned temple and crown move with Head. Blend at adjacent hinges and
# between neighbouring banks, at most four ordinary FBX influences per point.
def ease(t):
    t=min(1,max(0,t));return t*t*(3-2*t)
def drivers(key):
    n=int(key[1:])
    if key[0]=='b':
        if n>=18:return [('EarR' if n<22 else 'EarL',1)],2
        prefix='Inner' if n<9 else 'Outer'
        x=(1,4,7) if n<9 else (9,12,17)
        j=int(n>=x[1])
        u=min(1,max(0,(n-x[j])/(x[j+1]-x[j])))
        return [(prefix+'RCL'[j],1-u),(prefix+'RCL'[j+1],u)],4
    if 11<=n<=24:
        return [('BangL' if n<=14 else 'BangC' if n<=18 else 'BangR',1)],0
    if 64<=n<=71:
        side=('Top','Top','Mid','Top','Mid','Low','Mid','Top')[n-64]
        return [('Sail'+side,1)],0
    if n in (80,81):return [('BangL',1)],0
    return [],0
def skin(key,f):
    pairs,anchor=drivers(key)
    if not pairs or f<=anchor:return {'Head':1}
    u=(f-anchor)/(len(curves[key])-1-anchor)
    weights={}
    def put(name,val):
        if val>1e-7:weights[name]=weights.get(name,0)+val
    for label,part in pairs:
        if part<1e-7:continue
        knots=chains[label][1:]
        x=knots[0]+(knots[-1]-knots[0])*u
        k=next((i for i,b in enumerate(knots[1:]) if x<=b),len(knots)-2)
        d=(x-knots[k])/(knots[k+1]-knots[k])
        prev=1-ease(d/.46) if not k else 1-ease(.5+d/.75)
        nxt=ease(.5-(1-d)/.75) if k+2<len(knots) else 0
        put(lock_name(label,k-1) if k else 'Head',part*prev)
        put(lock_name(label,k),part*(1-prev-nxt))
        if nxt:put(lock_name(label,k+1),part*nxt)
    assert 0<len(weights)<=4 and abs(sum(weights.values())-1)<1e-5
    return weights

def evaluate(rows,t):
    n=len(rows)-1;i=min(n-1,int(t));u=t-i
    a,b,c,d=rows[max(0,i-1)],rows[i],rows[i+1],rows[min(n,i+2)]
    return [(2*q+(r-p)*u+(2*p-5*q+4*r-s)*u*u+(3*q-p+s-3*r)*u**3)*.5
            for p,q,r,s in zip(a,b,c,d)]

# A folded cross-section with a narrow warm ridge and an ink underside.
profile=[(1,0),(.92,.32),(.65,.71),(.32,.92),(.19,1),(.09,1),
         (-.43,.82),(-.90,.33),(-1,0),(-.62,-.66),(.08,-.86),(.79,-.48)]
def paint_lock(key,rows):
    rear=key.startswith('b');idx=int(key[1:]);ear=rear and idx>=18
    sail=not rear and 64<=idx<=71
    inner=rear and idx<9
    n=len(rows)-1
    steps=2 if rear or sail else 3
    count=n*steps
    primary='Under' if inner else ('Walnut','Auburn','Walnut','Chestnut','Auburn')[idx%5]
    shade='Ink' if inner else 'Under'
    ridge='Walnut' if inner else ('Cinnamon' if idx%3 else 'Chestnut')
    previous=None;direction=None
    for j in range(count+1):
        f=j/steps;u=j/count
        row=evaluate(rows,f)
        centre=crown(row)
        tangent=(crown(evaluate(rows,min(n,f+.06)))-crown(evaluate(rows,max(0,f-.06)))).normalized()
        if rear:
            normal=V((centre.x*2.3,1,.13))
            if ear:normal=V((-.72 if idx<22 else .72,.80,.2))
        elif sail:normal=V((.16,-1,.27))
        else:normal=V((centre.x*4.4,-1,.15))
        cross=normal.cross(tangent).normalized()
        if direction is not None:
            if cross.dot(direction)<0:cross=-cross
            cross=(cross*.68+(direction-tangent*tangent.dot(direction))*.32).normalized()
        direction=cross
        out=tangent.cross(cross).normalized()
        radius=max(.00018,row[3]*bind['scale'])
        depth=max(.00013,min(radius*.72,row[4]*bind['scale']))
        w=skin(key,f)
        rr=[add(centre+cross*(a*radius)+out*(b*depth),w) for a,b in profile]
        if previous is not None:
            glint=abs(u-(.40+.14*sin(idx*1.67)))<(.078+.025*cos(idx))
            for k in range(len(rr)):
                mat=shade if k in (0,9,10,11) else primary
                if k in (1,8):mat='Ink' if inner or idx%2 else 'Under'
                if k==4 or (k==5 and glint):mat=ridge
                if k==5 and glint and not inner and idx%2:mat='Copper'
                face((previous[k-1],previous[k],rr[k],rr[k-1]),mat)
        else:face(tuple(reversed(rr)),shade)
        previous=rr
    face(tuple(previous),shade)

for key,rows in curves.items():
    # The small split-tip accent curls are omitted on the motion proxy.
    if key.startswith('f') and 93<=int(key[1:])<=98:continue
    paint_lock(key,rows)
mesh=bpy.data.meshes.new('Winter layers')
mesh.from_pydata(verts,[],faces);mesh.update()
actor=bpy.data.objects.new('Snow',mesh)
scene.collection.objects.link(actor)
for name,col in palette.items():
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*col,1);mat.use_nodes=True
    mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*col,1)
    mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.72
    mesh.materials.append(mat)
for face,idx in zip(mesh.polygons,mats):
    face.material_index=idx
    face.use_smooth=len(face.vertices)==4
for name,values in weights.items():
    group=actor.vertex_groups.new(name=name)
    for weight,ids in values.items():
        if weight>0:group.add(ids,weight,'REPLACE')
actor.parent=rig
actor.modifiers.new('Skeleton','ARMATURE').object=rig
actor.select_set(True)
assert len(actor.vertex_groups)==len(arm.bones)==len(joints)==67
for sc in bpy.data.screens:
    for area in sc.areas:
        if area.type=='VIEW_3D':
            sp=area.spaces.active
            sp.shading.color_type='MATERIAL';sp.overlay.show_overlays=False
            region=sp.region_3d;region.view_perspective='ORTHO'
            region.view_location=(0,0,1.48)
            region.view_rotation=V((-3.2,4.2,-.47)).to_track_quat('-Z','Y')
            region.view_distance=4.68
def export(name,moving):
    name+='Wind'
    bpy.ops.wm.save_as_mainfile(filepath=str(base/(name+'.blend')),compress=True)
    bpy.ops.export_scene.fbx(filepath=str(base/(name+'.fbx')),use_selection=True,
      object_types={'ARMATURE','MESH'},axis_forward='-Z',axis_up='Y',
      global_scale=1,apply_unit_scale=True,apply_scale_options='FBX_SCALE_UNITS',
      mesh_smooth_type='FACE',add_leaf_bones=False,use_armature_deform_only=True,
      armature_nodetype='NULL',bake_anim=moving,bake_anim_use_all_bones=True,
      bake_anim_use_all_actions=False,bake_anim_use_nla_strips=False,
      bake_anim_force_startend_keying=True,bake_anim_step=1,bake_anim_simplify_factor=0)
    print('EXPORTED',name,len(mesh.vertices),len(mesh.polygons))
export('SnowBind',False)
def cv(x):return V((x[0],x[2],x[1]))
def yaw(a,b):
    x=cv(a)-cv(b)
    return atan2(x.y,x.x)
def direction(name,a,b):
    v=joints[name]
    return (v[1]-v[0]).rotation_difference(cv(b)-cv(a))
zaxis=(0,0,1)
xaxis=(1,0,0)
rest={b.name:b.matrix_local.to_quaternion() for b in arm.bones}
previous={}
def joint_pos(name,root,poses):
    rest_head,_,parent=joints[name]
    if not parent:return root
    return joint_pos(parent,root,poses)+poses[parent]@(rest_head-joints[parent][0])

def link(rot,root,first,second,pole,goal):
    start=joint_pos(first,root,rot)
    a,b=(joints[first][1]-joints[first][0]).length,(joints[second][1]-joints[second][0]).length
    axis=(goal-start).normalized()
    distance=min((goal-start).length,a+b-.00005)
    offset=(a*a-b*b+distance*distance)/(2*distance)
    perpendicular=pole-start
    perpendicular-=axis*axis.dot(perpendicular)
    elbow=start+offset*axis+perpendicular.normalized()*sqrt(max(0,a*a-offset*offset))
    for name,start,finish in [(first,start,elbow),(second,elbow,start+distance*axis)]:
        direction=joints[name][1]-joints[name][0]
        rot[name]=direction.rotation_difference(finish-start)

for mode in ('Jump','Run'):
    frames=json.loads((base/(mode+'.json')).read_text(encoding='utf8'))
    assert len(frames)==133
    rig.animation_data_clear()
    for action in list(bpy.data.actions):
        if action.users==0:bpy.data.actions.remove(action)
    previous.clear()
    scene.timeline_markers.clear()
    scene.name='Snow | '+mode+' | Wind'
    for frame in frames:
        n=frame['frame'];L,R=frame['Left'],frame['Right']
        rot={'Hips':Q(zaxis,yaw(L['hip'],R['hip']))}
        chest=yaw(L['shoulder'],R['shoulder'])
        for name,a,b,t in [('Spine','waist','rib',.4),('Spine1','rib','shoulders',.78),('Spine2','shoulders','neck',1),
                            ('Neck','neck','head',1),('Head','head','top',1)]:
            rot[name]=direction(name,frame[a],frame[b])@Q(zaxis,chest*t)
        for side,s in sides:
            f=frame[side]
            rot[side+'Shoulder']=Q(zaxis,chest)
            for name,a,b in [('Arm','shoulder','elbow'),('ForeArm','elbow','wrist'),('Hand','wrist','finger'),
                            ('UpLeg','hip','knee'),('Leg','knee','ankle')]:
                rot[side+name]=direction(side+name,f[a],f[b])
            rot[side+'Foot']=Q(zaxis,f['angle'])@Q(xaxis,f['tilt'])
            rot[side+'ToeBase']=rot[side+'Foot'].copy()
        root=cv(frame['hips'])
        bend=rot['Hips'].inverted()@(cv(frame['waist'])-root)
        rot['Hips']=rot['Hips']@Q(xaxis,-atan2(bend.y,bend.z))
        up=(cv(frame['top'])-cv(frame['head'])).normalized()
        right=(cv(frame['head'])-cv(frame['gaze'])).cross(up).normalized()
        rot['Head']=Matrix((right,up.cross(right),up)).transposed().to_quaternion()
        for side,s in sides:
            f=frame[side]
            clav=joint_pos(side+'Shoulder',root,rot)
            rot[side+'Shoulder']=V((s,0,0)).rotation_difference(cv(f['shoulder'])-clav)
            link(rot,root,side+'Arm',side+'ForeArm',cv(f['elbow']),cv(f['wrist']))
            link(rot,root,side+'UpLeg',side+'Leg',cv(f['knee']),cv(f['ankle']))
        # Swing around the true head frame. Fixed bone lengths and rotation
        # keys only. The guide positions have already been tilted by the game.
        for label,points in frame['hair'].items():
            for i,(a,b) in enumerate(zip(points,points[1:])):
                name=lock_name(label,i)
                rest_axis=joints[name][1]-joints[name][0]
                rot[name]=(rot['Head']@rest_axis).rotation_difference(cv(b)-cv(a))@rot['Head']
        for name,(_,_,parent) in joints.items():
            pose=rig.pose.bones[name]
            q=rot[name]
            if parent:q=rot[parent].inverted()@q
            else:
                pose.location=arm.bones[name].matrix_local.inverted()@cv(frame['hips'])
                pose.keyframe_insert(data_path='location',frame=n,group=name)
            local=rest[name].inverted()@q@rest[name]
            if name in previous and local.dot(previous[name])<0:local.negate()
            previous[name]=local.copy()
            pose.rotation_mode='QUATERNION'
            pose.rotation_quaternion=local
            pose.keyframe_insert(data_path='rotation_quaternion',frame=n,group=name)
    rig.animation_data.action.name='Snow'+mode+'Wind | 60 fps'
    for fc in rig.animation_data.action.fcurves:
        for k in fc.keyframe_points:k.interpolation='LINEAR'
    marks=[25,27,29,49,69,73,89] if mode=='Run' else [25,28,30,50,71,75,92]
    for frame,title in zip(marks,['Press','Load','Toe off','Peak','Touch','Absorb','Recover']):
        scene.timeline_markers.new(title,frame=frame)
    scene.frame_set(1)
    export('Snow'+mode,True)
