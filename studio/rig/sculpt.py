"""Build the traveller's expressive face and hands from the CC0 VRoid beta female base.

Run python studio/rig/sculpt.py to use the small included mesh. The --vrm
option imports facial geometry, morphs and hand skinning from the source VRM.
The compiler works in millimetres relative to the chin, with -Z forward.
"""
from pathlib import Path
import argparse, struct, hashlib, json, base64
from collections import defaultdict
import numpy as np

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "base.npz"
SHA = "1995f174f6c8f2211f3c56c9e5fe4f9daf27ee5e648f129479582a259238149b"

def extract(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SHA:
        raise ValueError("Expected the documented Base_Female beta file")
    size, = struct.unpack_from("<I", raw, 12)
    gltf = json.loads(raw[20:20+size])
    meta = gltf["extensions"]["VRM"]["meta"]
    assert (meta["title"],meta["licenseName"])==("Base_Female","CC0")
    def read(i):
        a = gltf["accessors"][i]
        v = gltf["bufferViews"][a["bufferView"]]
        ncols = {"VEC3":3,"SCALAR":1}[a["type"]]
        return np.frombuffer(raw, {5126:"<f4",5123:"<u2",5125:"<u4"}[a["componentType"]],
            offset=28+size+v.get("byteOffset",0)+a.get("byteOffset",0),
            count=a["count"]*ncols).reshape(-1,ncols)
    parts = gltf["meshes"][0]["primitives"]
    face = parts[0]
    # The two skin patches include the jaw, rims, cheekbone and separate ears.
    # Keep the named original shapes for inspection, no clothes or textures.
    np.savez_compressed(SOURCE, xyz=read(face["attributes"]["POSITION"]),
        triangles=np.vstack([read(parts[i]["indices"]).reshape(-1,3) for i in (7,8)]),
        deltas=np.stack([read(t["POSITION"]) for t in face["targets"]]),
        names=np.array([n.split("Fcl_")[-1] for n in face["extras"]["targetNames"]]))

def smoothstep(a,b,x):
    k=np.clip((x-a)/(b-a),0.,1.)
    return k*k*(3.-2.*k)

def sculpt(v):
    x,y,z=v.T
    # A longer lower face, soft cheek planes and a slightly fuller chin.
    X=x*(1.181+.051*np.exp(-((y-21)/25)**2)-.044*smoothstep(117,200,y))
    Y=np.interp(y,[-4,0,12,32,57,76,90,110,157,232.2],
                    [-6,0,19,49,83,111,128,152,208,290])
    Z=z*1.237-10
    near=smoothstep(-46,-80,z)
    # Move the sockets toward the bridge and smooth the stock lip ridge.
    socket=np.exp(-((abs(x)-42)/30)**4-((y-91)/27)**4)
    Z-=near*socket*6.3
    center=np.exp(-(x/27)**2)*near
    Z-=center*7.1*np.exp(-((y-32)/6)**2)
    Z+=center*3.9*np.exp(-((y-56)/8.6)**2)
    Z-=center*2.5*np.exp(-((y-15)/11)**2)
    # The beta mesh puts the ear well behind the eye. Fit the two separate
    # auricles under the tucked plaits with the helix in the silhouette.
    ear=slice(1812,2004)
    X[ear]=np.sign(x[ear])*(82.+1.17*(abs(x[ear])-71.3))
    Y[ear]=70.5+.954*(y[ear]-49.)
    root=1-smoothstep(84,107,abs(X[ear]))
    Z[ear]=-60.5+.98*z[ear]+13.5*root
    # Round the free lobe. Bury the flat attachment of the stock ear in
    # the jaw, so that the edge under the side lock has no square corner.
    lobe=(1-smoothstep(76,95,Y[ear]))
    X[ear]*=1-.105*lobe*root
    Y[ear]+=lobe*(9.8*root-3.5)
    # Leave a narrow, taller rim alongside the temple. The lobe tucks
    # into the cheek while the upper helix stands free of the hairline.
    side=np.sign(X[ear])
    rim=(1.-root)*np.exp(-((Y[ear]-124.)/12.)**2)
    X[ear]+=4.95+side*(3.5*rim-.25)
    Y[ear]=102.4+1.19*(Y[ear]-105.)-1.32*side
    Z[ear]-=2.45*rim
    # Curl the exposed ear back across the top and roll the lobe in.
    curl=.27*(109.-Y[ear])*smoothstep(67,89,Y[ear])
    X[ear]+=(1.-root)*np.where(side<0,curl,-2.45)
    Y[ear]-=np.where(side<0,1.6*smoothstep(120,135,Y[ear]),0.)
    return np.stack((X,Y,Z),axis=-1)

def jaw_and_tilt(v):
    """Fit the cheek and chin together in the rest and expressive shapes."""
    x,y,z=np.moveaxis(v,-1,0)
    # Widen the mandibular angle but keep the bridge and lips delicate.
    # A small offset at the corner of the mouth follows the raised cheek.
    front=smoothstep(-17,-65,z)
    weight=front*(1.-smoothstep(91,106,y))
    jaw=.104*np.exp(-((y-35)/29)**2)*smoothstep(17,38,abs(x))
    jaw+=.058*np.exp(-((y-9)/18)**2)*smoothstep(6,21,abs(x))
    plane=(1.-smoothstep(52,101,y))*weight
    muzzle=(3.8+2.72*np.exp(-((y-49)/24)**2))*(1.-.8*smoothstep(28,67,abs(x)))
    cheek=2.93*np.exp(-((y-72)/25)**2)*smoothstep(38,76,abs(x))
    X=x*(1.+jaw*weight)-muzzle*plane+cheek*weight
    X-=2.18*np.exp(-((x+29)/22)**2)*(1.-smoothstep(11,48,y))*weight
    Y=y-.44*plane-1.79*smoothstep(9,28,abs(x))*(1.-smoothstep(14,38,y))*weight
    # Blend the two slopes into a short round chin, with the lowest
    # point just off centre. Keep the underside continuous in profile.
    Y-=(.24+1.64*np.exp(-((x+11.)/12.)**2))*(1.-smoothstep(2,19,y))*weight
    # Relax the outer corners with an affine transform across the whole
    # socket, including the tiny loops immediately beside the tear duct.
    side=np.sign(x)
    eyes=front*smoothstep(2,22,abs(x))*(1.-smoothstep(80,98,abs(x)))
    eyes*=1.-smoothstep(22,38,abs(y-126))
    X+=side*(1.35+.009*(abs(x)-25.6))*eyes
    Y+=(2.33-.081*(abs(x)-25.6)+.025*(1.+side)*(y-117))*eyes
    Y+=(1.+side)*(.69+.016*(abs(x)-51.))*eyes
    lips=weight*(1.-smoothstep(22,37,abs(y-49)))*(1.-smoothstep(22,49,abs(x)))
    X+=x*.059*lips
    Y-=.4*lips
    # A slight cant around the bridge carries both ears, lids and mouth.
    # Ease back into the skull cap so its attachment remains unchanged.
    tilt=.046*(1-smoothstep(163,243,Y))
    c,s=np.cos(tilt),np.sin(tilt)
    # Round the transition from the underside of the chin to the neck.
    hinge=(1.-smoothstep(28,59,abs(x)))*(1.-smoothstep(22,48,y))*smoothstep(-80,-55,z)
    Y+=1.82*hinge
    Y-=4.4*smoothstep(2,22,abs(x))*(1.-smoothstep(48,72,abs(x)))*smoothstep(-65,-47,z)*(1.-smoothstep(50,78,y))
    Z=z+(1.3+3.2*smoothstep(-58,-47,z))*hinge
    return np.stack((X*c+(Y-126)*s,126+(Y-126)*c-X*s,Z),axis=-1)

# Identify the inner corner, then order the half rims from tear duct to canthus.
UP=[1659,1669,1670,1672,1675,1678,1681,1684,1687,1690,1693,1696,1702]
DOWN=[1659,1656,1654,1655,1657,1661,1662,1664,1666,1711,1708,1705,1702]
LIP_UP=[1725,1723,1719,1717,1718,1721,1728,1732,1736,1748,1757,1760,1764,1767,1768,1773,1775]
LIP_DOWN=[1725,1743,1751,1754,1770,1784,1810,1805,1804,1802,1800,1797,1794,1790,1787,1782,1775]

def eyelid(p,side,blink=False,smile=False):
    # Preserve each unique rim vertex. An almond shape replaces the round
    # opening. The upper and lower margins share one arc on full closure.
    result={}
    for order,row in enumerate((UP,DOWN)):
        for i,j in enumerate(row):
            q=i/12
            t=.41*q+.59*(.5-.5*np.cos(np.pi*q))
            arch=(4*t*(1.-t))**.84
            x=25.6+50.7*t
            y=123.65+4.45*t+arch*((14.7-3.4*t) if not order else (-8.25-1.55*t))
            if blink:
                y=(124.9-.6*t+6.2*arch) if smile else 121.9+3.5*t-5.85*arch
            z=-112.1+.00378*(x*x-25.6**2)-2.05*arch
            result[j]=[x*side,y,z]
    return result

def neighbours(tris,n):
    d=defaultdict(set)
    for a,b,c in tris:
        d[a].update((b,c));d[b].update((a,c));d[c].update((a,b))
    return d

def spread(src,ring,adj,decay=.79,passes=12):
    # Harmonic falloff over edge adjacency avoids folds in the eye sockets.
    delta=np.zeros_like(src)
    frontier=set(ring)
    for j,v in ring.items():delta[j]=v-src[j]
    layers=set(frontier)
    for _ in range(6):
        frontier=set().union(*(adj[j] for j in frontier))-layers
        layers.update(frontier)
    free=list(layers-set(ring))
    sample=np.array([list(adj[j])+[0]*(max(len(adj[i]) for i in free)-len(adj[j])) for j in free])
    weights=np.array([1./len(adj[j]) for j in free])
    for k in range(passes):
        delta[free]=decay*delta[sample].sum(axis=1)*weights[:,None]
    return delta

def subdivide(data,tri,protected):
    # One Loop refinement on the cheeks and temples. The eyes and lips
    # keep their exact boundary so their animated lining stays watertight.
    edges=defaultdict(list)
    for a,b,c in tri:
        for i,j,l in ((a,b,c),(b,c,a),(c,a,b)):
            edges[(min(i,j),max(i,j))].append(l)
    adj=neighbours(tri,len(data))
    refined=data.copy()
    border=set()
    for (a,b),e in edges.items():
        if len(e)==1:border.update((a,b))
    # The two sides of the ear share positions but not IDs. Walk the
    # joined boundary in position space so a rounded helix has no slit.
    canonical={}
    ids={i:canonical.setdefault(tuple(data[i,0].round(3)),i) for i in sorted(border)}
    path=defaultdict(set)
    for (a,b),e in edges.items():
        if len(e)==1 and a not in protected and b not in protected:
            path[ids[a]].add(ids[b]);path[ids[b]].add(ids[a])
    for i,j in ids.items():
        if len(path[j])==2:
            a,b=path[j]
            refined[i]=.76*data[i]+.12*(data[a]+data[b])
    for i,ns in adj.items():
        if i in border or i in protected:continue
        beta=.245 if len(ns)>3 else .19
        refined[i]=(1.-beta)*data[i]+beta*data[list(ns)].mean(axis=0)
    extra=[];ix={}
    for edge,ns in edges.items():
        i,j=edge
        m=(data[i]+data[j])*.5
        if len(ns)==2 and i not in protected and j not in protected:
            m=.75*m+.125*(data[ns[0]]+data[ns[1]])
        if len(ns)==1 and i not in protected and j not in protected:
            a,b=ids[i],ids[j]
            m=(refined[i]+refined[j])*.5
            if len(path[a])==len(path[b])==2:
                before,=path[a]-{b}
                after,=path[b]-{a}
                m=1.125*m-.0625*(refined[before]+refined[after])
        ix[edge]=len(refined)+len(extra)
        extra.append(m)
    out=[]
    for a,b,c in tri:
        u,v,w=[ix[(min(i,j),max(i,j))] for i,j in ((a,b),(b,c),(c,a))]
        out.extend(((a,u,w),(u,b,v),(w,v,c),(u,v,w)))
    return np.concatenate([refined,np.stack(extra)]),np.array(out)

def reduce_lid_folds(faces, low, high, names):
    """Keep the skin beside the tear duct facing out throughout a blink."""
    rest=faces[:,0]
    x,y,z=rest.T
    local=(abs(abs(x)-27)<15)&(abs(y-125)<22)&(z<-95)
    # Keep every rim point fixed, including the subdivided midpoints. This
    # preserves the eyelid silhouette and the cornea's exact attachment.
    edges=defaultdict(int)
    for a,b,c in high:
        for i,j in ((a,b),(b,c),(c,a)):
            edges[(min(i,j),max(i,j))]+=1
    for (i,j),count in edges.items():
        if count==1:
            local[i]=local[j]=False

    # Both resolutions share the original vertices. Test both together.
    # The greatest compression can occur halfway through the motion.
    both=np.vstack((low,high))
    weights=np.array([.33,.5,.67,.83,1.])
    t=weights[:,None,None,None]
    for side,suffix in [(1,'R'),(-1,'L')]:
        free=local&(side*x>0)
        tri=both[free[both].any(axis=1)]
        a,b,c=rest[tri].transpose(1,0,2)
        ref=np.cross(b-a,c-a)
        size=np.linalg.norm(ref,axis=1)
        ref/=size[:,None]
        target=.225*size
        index=np.arange(len(tri))
        # The smile relaxes as the eyelids close, as in face.js.
        start=rest[tri][None]+(1-t)*faces[tri,1+names.index('EYE_Fun')]*.8
        for key in ('EYE_Close_','EYE_Joy_'):
            shape=faces[:,1+names.index(key+suffix)]
            for _ in range(128):
                samples=start+t*shape[tri]
                a,b,c=samples.transpose(2,0,1,3)
                area=np.sum(np.cross(b-a,c-a)*ref,axis=2)
                violation=(target-area)/weights[:,None]
                worst=violation.argmax(axis=0)
                error=violation[worst,index]
                bad=error>.0001
                if not bad.any():
                    break
                # Project the largest signed-area deficit onto the free
                # vertices only. Damping lets neighbouring triangles share
                # the correction without overcompensating at common edges.
                ids=tri[bad]
                a,b,c=samples[worst[bad],index[bad]].transpose(1,0,2)
                delta=np.stack((b-c,c-a,a-b),axis=1)
                grad=np.cross(delta,ref[bad,None,:])*free[ids,None]
                weight=error[bad]/np.sum(grad*grad,axis=(1,2))
                np.add.at(shape,ids,grad*weight[:,None,None]*.44)

def pack():
    with np.load(SOURCE) as f:
        points=f["xyz"].astype("f8")*1000.-[.25546,1354.39,0.]
        tri=f["triangles"].astype(int)
        shapes=f["deltas"].astype("f8")*1000.
        names=f["names"].tolist()
    assert len(names)==56
    p=sculpt(points)
    adj=neighbours(tri,len(p))
    used=np.unique(tri)
    ids=np.full(len(p),-1,dtype=int);ids[used]=np.arange(len(used))
    # Recover the mirrored seam by position, independent of exporter order.
    inverse={}
    for i in UP+DOWN:
        dist=np.linalg.norm(points[used]-points[i]*[-1.,1.,1.],axis=1)
        inverse[i]=used[dist.argmin()]
        assert dist.min()<.01
    def ring(side,*args):
        return {i if side>0 else inverse[i]:v for i,v in eyelid(p,side,*args).items()}
    rims={**ring(1),**ring(-1)}
    p+=spread(p,rims,adj,.88)
    # Reduce pinching around the default mouth and keep a readable edge.
    lip=set(LIP_UP+LIP_DOWN)
    liprim={i:[p[i,0]*1.06,49.3+(p[i,1]-49.65)*1.05,-128.4+.014*p[i,0]**2] for i in lip}
    p+=spread(p,liprim,adj,.86)
    # Recede the philtrum and blend the upper plane into the vermilion.
    # This is part of the rest shape, so vowels preserve their depth.
    x,y,z=p.T
    profile=np.interp(y,[30,40,46,49,54,61,68,74,82],
                         [122,125,126.5,126,126.5,126,127,130,138])
    z+=.83*np.maximum(0.,-z-profile)*smoothstep(30,42,y)*(1.-smoothstep(74,84,y))
    # Around a turned head the visible lip crosses the muzzle before
    # meeting the cheek. Preserve a curved, legible fold in profile.
    mouth=smoothstep(-84,-113,z)*np.exp(-((y-49)/17.)**2-(x/51.)**4)
    z+=mouth*(6.1*smoothstep(1,28,abs(x))-2.65*np.exp(-(x/11.)**2))
    stages=[p];keynames=[]
    for k in [12,14,15,16,18,19,20,21,22,28,29,30,31,32,33,37,38,39,40,41]:
        q=shapes[k]*[1.02,.96,1.]
        if k in (14,15,18,19):
            side=1 if k in (14,18) else -1
            q+=spread(p+q,ring(side,True,k in (18,19)),adj,.81)
        if k>=28:
            q[:,2]*=.56
            q[:,1]*=.94
        if k==30:
            q[:,1]*=1.43
            # Lips curl up together in the closed smile. Eliminate the
            # stock overlap before computing the high resolution midpoints.
            for a,b in zip(LIP_UP[1:-1],LIP_DOWN[1:-1]):
                q[a,1]=q[b,1]=(q[a,1]+q[b,1])*.5
        if k==32:q[:,1]*=.79
        stages.append(q)
        keynames.append(names[k].replace("Eye_","EYE_"))
    uvdata=np.stack(stages,axis=1)[used]
    # Form the complete poses before fitting. Applying a warp only to
    # the neutral mesh would leave the two eyelids apart on a blink.
    uvdata[:,1:]+=uvdata[:,:1]
    uvdata=jaw_and_tilt(uvdata)
    uvdata[:,1:]-=uvdata[:,:1]
    mapping=lambda row:[int(ids[i]) for i in row]
    eyes=[[mapping(UP),mapping(DOWN)],[mapping([inverse[i] for i in UP]),mapping([inverse[i] for i in DOWN])]]
    low=ids[tri]
    boundary=defaultdict(int)
    for a,b,c in low:
        for i,j in ((a,b),(b,c),(c,a)):
            boundary[min(i,j),max(i,j)]+=1
    border={int(i) for edge,n in boundary.items() if n==1 for i in edge}
    jaw=sorted((i for i in border if used[i]<1812 and uvdata[i,0,1]<70 and uvdata[i,0,2]>-80),
               key=lambda i:uvdata[i,0,0])
    hi,high=subdivide(uvdata,low,{int(ids[i]) for i in lip|set(rims)})
    reduce_lid_folds(hi,low,high,keynames)
    def encode(v,dt):
        return base64.b64encode(np.ascontiguousarray(v,dtype=dt).tobytes()).decode("ascii")
    def absolute(v):
        a=np.rint(v*100.)
        assert abs(a).max()<32767
        return encode(a,"<i2")
    delta={}
    for i,key in enumerate(keynames,1):
        d=np.rint(hi[:,i]*1000.)
        selected=np.where(abs(d).max(axis=1)>=3)[0]
        assert abs(d).max()<32767 and len(hi)<32767
        delta[key]=encode(np.column_stack((selected,d[selected])),"<i2")
    data=dict(points=absolute(hi[:,0]),low=len(uvdata),detail=encode(high,"<u2"),tri=encode(low,"<u2"),
              curves=delta,eyes=eyes,mouth=[mapping(LIP_UP),mapping(LIP_DOWN)],jaw=jaw)
    js=("// Sculpted from pixiv's CC0 VRoid Studio beta Base_Female. See THIRD_PARTY_NOTICES.md.\n"
        "// Generated by studio/rig/sculpt.py. Local millimetres, +Y up, -Z forward.\n"
        "window.snowFaceData="+json.dumps(data,separators=(",",":"))+";\n")
    (ROOT.parents[1]/"journey"/"rig.js").write_text(js,encoding="utf8",newline="\n")
    print(len(hi),"vertices",len(high),"triangles,",len(delta),"expressive shapes,",len(js),"bytes")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--vrm",type=Path,help="Reimport from the original CC0 beta model")
    args=parser.parse_args()
    if args.vrm:extract(args.vrm)
    pack()
    import hands
    if args.vrm:hands.extract(args.vrm)
    hands.pack()
