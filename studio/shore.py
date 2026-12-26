"""Create the native, editable foreground of 'Starbell • After the Snow'.
Run with Blender --background --factory-startup --python-exit-code 1 --python studio/shore.py
"""
import bpy, sys, random, math, os
from pathlib import Path
from math import sin,cos,pi,tau,sqrt,exp,atan2
from mathutils import Vector, Matrix, Euler
ROOT=Path(__file__).resolve().parent
(ROOT/'build').mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT))
from export_shore import export

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
sc=bpy.context.scene
sc.name='雪晴 | White birch cove'
sc.unit_settings.system='METRIC'
rng=random.Random(8522)
R=rng.random
U=rng.uniform
V=Vector
def point(x,v,h):return V((x,-v,h))
def collection(name,soft=False):
    c=bpy.data.collections.new(name);sc.collection.children.link(c)
    c['starbell_export']=True
    c['see_through']=soft
    return c
B=collection('01   山桦与雪枝    •    Birch & snow',True)
L=collection('02   旧渡船    •    Winter skiff')
S=collection('03   芦岸与积雪    •    Reeds & drifts')
def link(c,n,geo):
    o=bpy.data.objects.new(n,geo);c.objects.link(o);return o
def lin(v):
    v/=255.
    return v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4
def mat(n,hex,m=0,rough=.86):
    col=tuple(lin(c) for c in bytes.fromhex(hex))+(1.,)
    a=bpy.data.materials.new(n)
    a.diffuse_color=col;a['game_surface']=m
    a.use_nodes=True
    b=a.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=col
    b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=.15
    return a
snow=mat('Fresh powder','eaf1fc',9)
ice=mat('Blue shade on ice','c2d6e9',9)
cerulean=mat('Snow • reflected light','d6e4f4',9)
birch=mat('Parchment bark','c6b9aa',12)
ash=mat('River ash','8e8077',12)
dark=mat('Deepest branch','514142',12)
branch=mat('Warm umber limbs','695452',12)
ink=mat('Sepia lenticels','483d3e',12)
bud=mat('Dried berries','b23c37')
bud2=mat('Currant in light','dc5737')
seed=mat('Old gold cattails','b98749',12)
straw=mat('Bleached oat straw','d8b685',12)
wine=mat('Sienna reed','955b3f',12)
cedar=mat('Cedar','9d694a',12)
cut=mat('Exposed grain','cea271',12)
oak=mat('Water darkened wood','593e37',12)
line=mat('Deep seam','362c31',12)
navy=mat('Aged marine paint','345768',12)
salt=mat('Salt white paint','c2b79c',12)
patina=mat('Paint lid','396e77',12)
rope=mat('Hemp','a28160',12)
iron=mat('Forged iron','343439',0)
class Batch:
    def __init__(self):
        self.v=[];self.f=[];self.m=[];self.ids=[]
    def face(self,f,m):
        if m not in self.m:self.m.append(m)
        self.f.append(tuple(f));self.ids.append(self.m.index(m))
    def patch(self,pts,m):
        i=len(self.v);self.v.extend(pts);self.face(range(i,i+len(pts)),m)
    def solid(self,loop,delta,m):
        p=len(self.v);l=len(loop);self.v+=loop+[q+delta for q in loop]
        self.face(range(p+l-1,p-1,-1),m);self.face(range(p+l,p+l*2),m)
        for i in range(l):
            a=p+i;b=p+(i+1)%l;self.face([a,b,b+l,a+l],m)
    def span(self,pts,n,m,cycle=False):
        s=len(self.v);self.v.extend(pts)
        for i in range(len(pts)//n-1):
            for j in range(n if cycle else n-1):
                a=s+i*n+j;b=s+i*n+(j+1)%n
                self.face((a,b,b+n,a+n),m)
    def lump(self,p,r,m,n=8,l=4,jitter=.05,tilt=0):
        p=V(p);off=len(self.v)
        self.v.extend([p-V((0,0,r[2])),p+V((0,0,r[2]))])
        rings=[]
        for j in range(1,l):
            a=pi*(j/l-.5);sa,ca=sin(a),cos(a)
            for i in range(n):
                angle=tau*i/n
                k=1+jitter*U(-1,1)
                x,y=cos(angle)*ca*r[0]*k,sin(angle)*ca*r[1]*k
                h=r[2]*sa*(1+U(-.05,.05))
                rings.append(p+V((x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt),h)))
        self.span(rings,n,m,True)
        for i in range(n):
            j=(i+1)%n;a=off+2;b=off+2+(l-2)*n
            self.face((a+j,a+i,off),m);self.face((b+i,b+j,off+1),m)
    def finish(self,c,n,smooth=True,sub=0,bevel=0):
        if not self.f:return
        geo=bpy.data.meshes.new(n);geo.from_pydata(self.v,[],self.f);geo.update()
        for a in self.m:geo.materials.append(a)
        geo.polygons.foreach_set('material_index',self.ids)
        if smooth:geo.polygons.foreach_set('use_smooth',[True]*len(self.f))
        o=link(c,n,geo)
        if sub:
            a=o.modifiers.new('Cloth-soft contours','SUBSURF')
            a.levels=a.render_levels=sub
        if bevel:
            a=o.modifiers.new('Round the corners','BEVEL')
            a.width=bevel;a.segments=2;a.limit_method='ANGLE'
        return o
def curves(c,n,strokes,m,sides=0,bezier=0):
    if not strokes:return
    geo=bpy.data.curves.new(n,'CURVE')
    geo.dimensions='3D'
    geo.bevel_depth=1.;geo.bevel_resolution=sides;geo.use_fill_caps=True
    geo.resolution_u=max(1,bezier);geo.twist_smooth=2
    geo.materials.append(m)
    for path in strokes:
        if len(path)<2:continue
        s=geo.splines.new('BEZIER' if bezier else 'POLY')
        a=s.bezier_points if bezier else s.points
        a.add(len(path)-1)
        for node,(p,r) in zip(a,path):
            if bezier:
                node.co=p
                node.handle_left_type=node.handle_right_type='AUTO'
            else:node.co=(*p,1)
            node.radius=r
    return link(c,n,geo)
def path(data):return [(point(*a[:3]),a[3]) for a in data]
Z=V((0,0,1))

# A forked mountain birch. Hand-place the main gestures like the first
# pencil lines in a background painting; grow alternate twigs off those lines.
trunk=path([(-5.87,2.2,.035,.408),(-5.86,2.18,.75,.269),(-5.89,2.18,1.44,.233),
  (-5.84,2.21,2.29,.222),(-5.99,2.21,3.23,.182),(-5.93,2.29,3.99,.171),
  (-6.056,2.26,4.77,.144),(-6.42,2.25,5.92,.113),(-6.28,2.25,6.74,.083),
  (-6.46,2.33,7.64,.054),(-6.9,2.32,9.26,.01)])
fork=path([(-5.96,2.2,3.35,.137),(-5.68,2.19,4.27,.101),(-5.73,2.17,4.85,.079),
  (-5.39,2.17,5.50,.066),(-4.92,2.09,5.83,.05),(-4.72,2.14,6.37,.03),
  (-4.25,1.72,7.14,.014),(-4.12,1.73,7.88,.0016)])
curves(B,'01   斑驳主干  |  Birch',[trunk,fork],birch,3,5)
scars=Batch()
for t in [trunk,fork[:5]]:
    for i in range(1,len(t)-1):
        (a,ra),(b,rb)=t[i:i+2]
        axis=(b-a).normalized()
        right=axis.cross(V((0,1,0))).normalized()
        out=axis.cross(right)
        for j in range(int(46*ra/.22)):
            s=R();p=a.lerp(b,s)
            r=ra*(1-s)+rb*s
            ang=R()*tau
            length=U(.15,1.3)
            w=r*U(.008,.056)
            if R()<.1:w*=3
            row=[]
            for k in range(5):
                u=k/4
                h=ang+length*u
                o=p+(cos(h)*out+sin(h)*right)*r*1.02+axis*w*U(-.6,.6)
                dy=axis*w*(.17+sin(u*pi))
                row.extend([o+dy,o-dy])
            scars.span(row,2,ink if R()<.65 else ash)
scars.finish(B,'02   横纹  |  Bark marks',False)
# Give the branches a broken layer of snow on top only. Several distinct
# curve objects keep the line weights and the snow independently editable.
branches=[];twigs=[];caps=[];buds=Batch();clumps=Batch()
def cluster(p,axis):
    if axis.z>.78:return
    ctr=p+V((.038,0,-.103))
    twigs.append([(p,.009),(p+V((.019,.016,-.06)),.006),(ctr,.004)])
    for j in range(rng.randint(5,11)):
        a=U(0,tau);dist=U(.0,.089)
        q=ctr+V((cos(a)*dist,sin(a)*dist,U(-.035,.03)))
        r=U(.019,.031)
        buds.lump(q,(r,r,r*1.12),bud if R()<.72 else bud2,6,3)
    if R()<.75:clumps.lump(ctr+Z*.044,(.086,.079,.036),snow,7,3,.19)
def snowcap(t):
    cap=[]
    for i,(a,r) in enumerate(t):
        v=(t[min(len(t)-1,i+1)][0]-t[max(0,i-1)][0]).normalized()
        snowed=abs(v.z)<.83 and r>.014
        if not snowed and len(cap)>1:
            caps.append(cap); cap=[]
        if not snowed:continue
        width=(r*.86+.022)*U(.65,1.18)
        q=a+V((.003,0,r*.76+width*.42))
        cap.append((q,width))
        if r>.025 and R()<.53:
            clumps.lump(q,(width*U(1.2,2.12),width*1.15,width*1.08),snow,7,4,.1)
    if len(cap)>1:
        cap[-1]=(cap[-1][0],cap[-1][1]*.44);caps.append(cap)
def limb(start,vec,r,level):
    a=V(start);v=V(vec);l=v.length;v.normalize()
    count=4 if level>0 else 3
    t=[(a,r)]
    for k in range(count):
        q=k/count
        v=(v+V((U(-.27,.27),U(-.21,.21),U(-.2,.25)+q*.064))).normalized()
        a=a+v*l/count*U(.72,1.27)
        t.append((a,r*((1-(k+1)/count)**.95*.94+.06)+.001))
    (branches if r>.022 else twigs).append(t)
    if r>.024:snowcap(t)
    if level>0:
        phase=U(-pi,pi)
        for k in range(1,count+1):
            h=phase+k*2.48
            d=(t[k][0]-t[k-1][0]).normalized()
            w=(d*.8+V((cos(h)*.76,sin(h)*.62,U(-.34,.73)))).normalized()
            limb(t[k][0],w*l*U(.33,.63),max(.0034,r*U(.28,.59)),level-1)
    elif r>.004 and R()<.076:cluster(a,v)
for t in [
   path([(-5.68,2.19,4.27,.081),(-5.32,2.06,4.73,.059),(-4.71,2.24,4.82,.05),
         (-4.14,2.29,5.26,.039),(-3.71,2.03,5.27,.028),(-3.34,2.07,5.62,.013)]),
   path([(-5.39,2.17,5.5,.067),(-4.53,2.56,5.82,.054),(-3.72,2.72,5.81,.043),
         (-3.37,2.7,6.02,.036),(-2.57,2.67,5.95,.021),(-2.23,2.49,6.02,.011)]),
   path([(-5.88,2.28,3.82,.086),(-6.41,2.38,4.33,.052),(-6.72,2.2,4.62,.04),
         (-7.74,2.23,4.83,.029),(-8.4,2.26,5.24,.009)]),
   path([(-5.91,2.21,2.38,.074),(-6.23,1.91,3.16,.05),(-6.89,1.02,3.38,.036),
         (-7.19,.96,3.94,.021),(-7.69,.96,4.46,.008)])]:
    branches.append(t);snowcap(t)
    for i in range(1,len(t)):
        a=t[i][0];b=t[i-1][0]
        v=(a-b).normalized()*.65+V((U(-.21,.21),U(-.68,.61),U(.12,.58)))
        limb(a,v*U(.74,1.46),t[i][1]*.53,2)
        if i%2:limb(a,V((U(-.68,.87),U(-.75,.72),U(-.19,.35))),.012,1)
for i,(a,r) in enumerate(trunk[4:-1]):
    phase=(i+1)*2.4
    limb(a,V((1.91*sin(phase),1.68*cos(phase),1.31)),r*.43,2)
for i in range(3):
    h=i*1.52+.2
    limb(fork[-3-i][0],V((1.45*sin(h),1.11*cos(h),.93)),.029,2)
curves(B,'03   迎风侧枝  |  Lateral branches',branches,branch,1,2)
curves(B,'04   枝梢  |  Pencil tips',twigs,dark)
curves(B,'05   枝上雪  |  Snow sleeves',caps,snow,1,2)
buds.finish(B,'06   山梨果  |  Winter berries')
clumps.finish(B,'07   松雪  |  Small tufts')

# Bent clinker strakes, rubbed-through marine paint and two hand-cut oars.
# All positions use metres. Stern tucked in the drift, bow over the ice.
o=point(5.46,1.23,.029)
A=point(cos(.485),sin(.485),.055)
D=point(-sin(.485),cos(.485),-.045)
def local(u,v=0,z=0):return o+A*u+D*v+Z*z
def hull(t,h,offset=0):
    rim=.605+.098*t*t-.072*t+.09*max(0,-t)**6
    w=.64*(1-t*t*(.764-.193*t))*(.62+.38*h)
    x=1.88*t*(.878+.116*h)
    return x,w+offset,rim*(h-.092)
keel=Batch(); trim=Batch();inside=Batch();seams=[];rubs=[]
tc=[-1+i/10 for i in range(21)]
for side in [-1,1]:
    for j,m in enumerate([oak,navy,navy,patina,salt,navy]):
        lo=j/6;hi=(j+1)/6
        rail=[]
        for t in tc:
            x,w,h0=hull(t,lo,.014)
            X,W,h1=hull(t,hi,-.004)
            rail+= [local(x,side*(w-.043),h0),local(x,side*w,h0),
                local(X,side*W,h1),local(X,side*(W-.046),h1)]
        keel.span(rail,4,m,True)
        seams.append([(local(x,w*side,z),.0052) for x,w,z in (hull(t,lo,.015) for t in tc)])
        for t in tc[1:-1:2]:
            x,w,z=hull(t,lo+.077,.012)
            trim.lump(local(x,side*w,z),(.009,.009,.009),iron,5,3)
        for _ in range(9):
            start=U(-.94,.81);end=start+U(.024,.139)
            h=U(lo+.012,hi-.01);stroke=[]
            for t in [start,(start+end)*.5,end]:
                x,w,z=hull(t,h,.018-(h-lo)*.108)
                stroke.append((local(x,side*w,z),.003 if t==start or t==end else U(.003,.008)))
            rubs.append(stroke)
    net=[]
    for t in tc:
        x,w,z=hull(t,1)
        net.extend([local(x,side*(w+u),z+h) for u,h in [(-.068,-.026),(.022,-.026),(.025,.024),(-.067,.019)]])
    keel.span(net,4,cedar,True)
    for start,stop in [(-1,-.43),(-.37,.21),(.29,.95)]:
        roll=[]
        for i in range(19):
            t=start+(stop-start)*i/18
            x,w,z=hull(t,1)
            for a in range(8):
                k=tau*a/8
                f=.3+.7*min(1,i/2,(18-i)/2)
                roll.append(local(x,side*(w-.025+f*cos(k)*.069),z+.015+sin(k)*f*U(.033,.067)))
        inside.span(roll,8,snow,True)
for t in [-1,1]:
    cap=[]
    for j in range(7):
        x,w,z=hull(t,j/6)
        cap+=[local(x,side*w,z) for side in (-1,1)]
    keel.span(cap,2,cedar)
    inside.lump(local(x,0,z+.052),(.105,w+.045,.072),snow,10,4,.1,-.485)
for j in range(6):
    w=-.368+j*.123
    keel.solid([local(x,w+y,.044) for x,y in [(-1.46,0),(1.59,0),(1.59,.117),(-1.46,.117)]],Z*.035,oak)
for t in [-.51,.056,.572]:
    x,w,z=hull(t,.76)
    keel.solid([local(x+a,b*w,z) for a,b in [(-.121,-1),(.121,-1),(.121,1),(-.121,1)]],Z*.049,cedar)
    inside.lump(local(x,0,z+.042),(.162,w*.99,.084),snow,10,4,.15,-.485)
for t in [-.8,-.38,.412,.84]:
    x,w,z=hull(t,.52)
    inside.lump(local(x,0,z-.061),(.492,w,.143),cerulean,9,4,.14,-.485)
keel.finish(L,'01   搭接船板  |  Six strakes',False,bevel=.004)
trim.finish(L,'02   方头钉  |  Clinch nails',False)
curves(L,'03   板缝  |  Seams',seams,line,0)
curves(L,'04   旧漆  |  Worn highlights',rubs,cut,0)
inside.finish(L,'05   过冬  |  Snow in the skiff',True,1)
pairs=[];paddles=Batch()
for i in [0,1]:
    a=local(-1.094,-.213+.144*i,.53)
    b=local(1.358,.14+.121*i,.594)
    c=(b-a).normalized()
    pairs.append([(a,.024),(a+c*.195,.021),(a+c*.241,.031),(b,.031)])
    paddles.solid([b+c*u+D*v for u,v in [(-.39,-.018),(-.28,-.071),(.22,-.082),(.26,-.06),
        (.26,.061),(.22,.083),(-.28,.069),(-.39,.019)]],Z*.027,cedar)
curves(L,'06   桨把  |  Ash handles',pairs,cut,1)
paddles.finish(L,'07   双桨  |  Blades',False,bevel=.008)
# Weathered post, a narrow iron band, a doubled mooring line.
bollard=point(4.37,2.09,.087)
post=Batch();ironwork=Batch();topSnow=Batch()
def pole(a,r,z0,z1,obj,m):
    q=[]
    for h in [z0,z1]:
        for i in range(12):
            ang=tau*i/12
            q.append(a+V((r*cos(ang)+.048*h,r*sin(ang),h)))
    obj.span(q,12,m,True);obj.patch(q[12:],m)
pole(bollard,.106,-.19,1.11,post,oak)
pole(bollard,.109,.97,1.02,ironwork,iron)
pole(bollard,.091,1.111,1.113,post,cut)
topSnow.lump(bollard+V((.047,0,1.123)),(.126,.134,.099),snow,9,5,.06)
post.finish(L,'08   系缆桩  |  Oak post',False,bevel=.009)
ironwork.finish(L,'09   铁箍  |  Iron band',False,bevel=.002)
topSnow.finish(L,'10   一捧雪  |  Snow cap',True,1)
lash=[]
for k in range(3):
    wind=[]
    for i in range(19):
        a=tau*i/18
        wind.append((bollard+V((.04+cos(a)*.117,sin(a)*.117,.841+k*.029+.028*i/18)),.017))
    lash.append(wind)
a=local(-1.808,.038,.662)
b=bollard+V((-.035,.091,.862))
for j in [0,1]:
    lash.append([(a.lerp(b,i/9)+Z*((.21+j*.042)*((i/4.5-1)**2-1)),.012) for i in range(10)])
curves(L,'11   缆绳  |  Coils',lash,rope,1,2)

# Sculpted, irregular snow lips at the margin of the ice. The envelopes
# are broad on the windward side, with a shallow scalloped leading edge.
ridges=Batch();pebbles=Batch();tussock=Batch()
drift_list=[]
def drift(x,v,h,width,depth,angle=0,shade=0):
    drift_list.append([x,v,width,depth,h,.114+.079*width])
    ctr=point(x,v,h);phase=U(0,tau)
    rings=[]
    for rad,z in [(.003,1.),(.31,.96),(.64,.73),(.87,.43),(.984,.18),(1.,-.04),(.97,-.68),(.1,-1.75)]:
        for i in range(16):
            angle0=i*tau/16
            k=rad*(1+.098*cos(3*angle0+phase)+.042*sin(6*angle0+phase))
            u=k*cos(angle0)*width;w=k*sin(angle0)*depth
            a=u*cos(angle)-w*sin(angle);b=u*sin(angle)+w*cos(angle)
            height=z*(.114+.079*width)+.031*cos(angle0*3+phase)*rad+U(-.014,.014)
            rings.append(ctr+point(a,b,height))
    ridges.span(rings,16,snow if not shade else cerulean,True)
for a in [(-6.18,2.72,.375,2.32,1.66,-.15),(-4.45,2.18,.217,1.63,1.23,.17,1),
    (-3.08,2.93,.266,1.67,1.14,.3),(-2.05,3.37,.236,1.73,1.16),
    (-4.72,.95,.035,1.49,.53,.21),(-3.21,1.77,.085,1.1,.61),(-1.85,2.44,.104,.72,.64),
    (4.32,2.87,.21,1.53,1.08,.23),(5.76,2.86,.209,1.69,1.38,.28),
    (2.97,3.33,.187,1.18,.97,.34),(2.13,3.6,.29,1.47,.97,-.25),
    (4.15,2.08,.097,.72,.41),(3.37,2.66,.148,1.11,.63,-.15),
    (1.33,3.31,.158,1.23,.75,-.08),(7.78,2.7,.278,1.16,.99,-.08),
    (-7.24,3.23,.45,1.64,1.24),(-2.89,2.75,.23,1.3,.87,.37),
    (-4.86,3.77,.945,1.65,1.22,.34),(-3.54,3.56,.52,1.41,1.13,.5),(-4.23,4.22,1.13,1.43,.94,.156),(-2.77,4.73,1.03,1.82,1.12,.45),(-1.69,5.12,1.11,1.35,.98,.46),(-4.17,4.51,1.337,.878,.79,.33),(-5.61,4.27,1.51,1.37,.97,.23)]:
    drift(*a)
for x,v,h in [(-3.85,1.26,.07),(-5.65,.66,.075),(2.97,2.45,.1),(4.07,1.69,.111),
               (-1.85,2.31,.114),(-5.07,2.91,.57),(-3.1,3.21,.46),(4.41,2.31,.17)]:
    for j in range(7):
        r=U(.038,.144)
        a=point(x+U(-.6,.6),v+U(-.13,.38),h-r*.56)
        pebbles.lump(a,(r*1.38,r,r*.96),ash if j%2==0 else ink,7,4,.19)
        pebbles.lump(a+Z*.66*r,(r*1.35,r,r*.57),snow,8,4,.13)
ridges.finish(S,'01   风积雪  |  Subdivision drifts',True,1)
pebbles.finish(S,'02   岸石  |  River stones')
# Each seed head is drawn along its curved stalk. A light cross section
# makes the reed read as an ink stroke even when looking along the bank.
stems=[];fruit=Batch();down=Batch()
def reeds(x,v,z,h,count,seeded=True):
    origin=point(x,v,z)
    for i in range(count):
        a=origin+point(U(-.143,.143),U(-.14,.14),-.146)
        ang=U(0,tau);lean=point(cos(ang),sin(ang),0)
        high=seeded and i%4==0
        k=U(.88,1.21) if high else U(.42,.94)
        height=h*k
        breadth=h*(U(.09,.34) if high else U(.22,.67))
        d=lean*breadth
        def stalk(t):
            return a+Z*((height+.135)*t*(1 if high else 1-.62*t*t*t))+d*(t*t+.12*t)+V((.12*t*t*h,0,0))
        if high:
            t=[(stalk(u/5),.0089-.0035*u/5) for u in range(6)]
            stems.append(t)
            direction=(stalk(1)-stalk(.92)).normalized()
            cross=direction.cross(V((0,1,0))).normalized()
            wide=cross.cross(direction).normalized()
            span=[];r=U(.014,.027);length=U(.123,.191)
            for delta,width in [(-.07,.21),(.13,.851),(.74,1),(1.06,.15)]:
                for m in range(5):
                    ang=m*tau/5
                    span.append(stalk(1)+direction*(length*delta)+r*width*(sin(ang)*cross+cos(ang)*wide))
            tussock.span(span,5,seed if R()>.24 else wine,True)
            for j in range(8):
                u=U(.07,1);p=stalk(1)+direction*length*u
                b=cross*U(-.043,.043)+wide*U(-.036,.036)
                down.patch((p,p+.013*cross,p+b+direction*.043),straw)
            if i%8==0:
                down.lump(stalk(1)+direction*length,(.022,.018,.027),snow,6,3)
        else:
            side=point(-sin(ang),cos(ang),0)
            w=U(.004,.016)
            blades=[]
            for j in range(6):
                left=side*w*(1-(j/5)**2)+lean*.0019
                p=stalk(j/5)
                blades.extend([p-left,p+left])
            tussock.span(blades,2,rng.choice([seed,seed,wine,straw,dark]))
for a in [(-3.83,4.11,1.452,.547,24),(-2.87,4.58,1.31,.54,15),(-2.45,4.68,1.27,.43,13,False),(-4.85,2.86,.71,.64,17),(-3.81,2.41,.36,.51,24),
  (-4.14,2.7,.48,.83,28),(-3.66,2.93,.51,.28,17,False),
  (-2.28,3.64,.5,.44,13),(-2.62,3.36,.41,.31,17,False),(-5.08,1.41,.2,.85,23),
  (-3.55,1.59,.18,.4,11),(-5.95,2.56,.602,.42,23),(-7.14,.4,.17,.57,33),
  (4.35,2.61,.44,.81,29),(3.84,2.98,.39,.45,21),(3.14,3.11,.39,.5,22),
  (3.32,2.89,.37,.86,17),(1.63,3.78,.37,.328,9),(2.17,3.65,.434,.21,19,False),
  (3.86,2.2,.233,.61,21),(7.14,2.38,.29,.61,35)]:
    reeds(*a)
curves(S,'03   芦苇  |  Reed stems',stems,wine)
tussock.finish(S,'04   金穗  |  Reed heads',False)
down.finish(S,'05   芒  |  Fine strokes',False)
# Native cameras, materials and hand-editable curves remain live here.
sc['shore_banks']=str(drift_list)
stats=export(ROOT.parent/'journey'/'shore.js')
bpy.data.texts.load(str(ROOT/'export_shore.py')).use_module=False
sc['Exported native triangles']=stats
sc['Local frame']='Origin = traveler. XY in metres. +Y faces the lake. Use export_shore.py to save new geometry.'
def camera(c,name,eye,target,angle):
    data=bpy.data.cameras.new(name)
    obj=link(c,name,data);obj.location=eye
    obj.rotation_euler=(V(target)-V(eye)).to_track_quat('-Z','Y').to_euler()
    data.sensor_fit='VERTICAL';data.sensor_height=24
    data.lens=12/math.tan(angle/2)
    data.clip_end=650
    return obj
rig=bpy.data.collections.new('90   构图与光照  |  Cameras & light')
sc.collection.children.link(rig)
sc.camera=camera(rig,'01  湖面 • Lake', (0,-8.234,2.468),(0,20,4.134),1.138)
camera(rig,'02  系缆 • Mooring',(2.85,-4.71,1.75),(5.27,-1.39,.484),.79)
camera(rig,'03  树影 • Silver birch',(-3.06,-6.73,1.31),(-5.7,-2,3.49),1.32)
sc.render.resolution_x=1920;sc.render.resolution_y=1080;sc.render.resolution_percentage=100
light=bpy.data.lights.new('Pale morning sun','SUN');light.energy=2.15;light.angle=.09
light.color=(1,.753,.549);sun=link(rig,light.name,light);sun.location=(12,17,17)
sun.rotation_euler=V((-.536,-.812,-.25)).to_track_quat('-Z','Y').to_euler()
sc.world=bpy.data.worlds.new('Air • powder blue');sc.world.use_nodes=True
bg=sc.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.48,.636,.94,1);bg.inputs[1].default_value=.87
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'
sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'build'/'shore.blend'),compress=True)




