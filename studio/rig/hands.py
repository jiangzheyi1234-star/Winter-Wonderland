"""Compile an articulated hand from the same CC0 beta mesh as the face.

Use sculpt.py for a complete rebuild. Running this script alone replaces
only the hand block of journey/rig.js, using the numeric, local source.
"""
from pathlib import Path
from collections import Counter
import argparse, hashlib, struct, json, base64
import numpy as np

ROOT=Path(__file__).resolve().parent
SOURCE=ROOT/'hands.npz'
OUTPUT=ROOT.parents[1]/'journey'/'rig.js'
MARK='// Articulated hands from the same CC0 Base_Female beta mesh.'
SHA='1995f174f6c8f2211f3c56c9e5fe4f9daf27ee5e648f129479582a259238149b'

def extract(path):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=SHA:
        raise ValueError('Expected the documented Base_Female beta file')
    size,=struct.unpack_from('<I',raw,12)
    doc=json.loads(raw[20:20+size])
    meta=doc['extensions']['VRM']['meta']
    assert (meta['title'],meta['licenseName'])==('Base_Female','CC0')
    def read(i):
        a=doc['accessors'][i]
        v=doc['bufferViews'][a['bufferView']]
        n={'VEC3':3,'VEC4':4,'SCALAR':1,'MAT4':16}[a['type']]
        assert 'byteStride' not in v
        return np.frombuffer(raw,{5121:'u1',5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],
            offset=28+size+v.get('byteOffset',0)+a.get('byteOffset',0),
            count=a['count']*n).reshape(-1,n)
    nodes=doc['nodes']
    body=next(n for n in nodes if n.get('name')=='Body' and 'mesh' in n)
    skin=doc['skins'][body['skin']]
    names=[nodes[i]['name'] for i in skin['joints']]
    joints=read(skin['inverseBindMatrices']).reshape(-1,4,4)
    # The source T-pose has parallel axes; bind origins are translations.
    assert np.allclose(joints[:,:3,:3],np.eye(3),atol=1e-5)
    base=names.index('J_Bip_R_Hand')
    wrist=-joints[base,3,:3]
    mesh=doc['meshes'][body['mesh']]['primitives'][2]
    a=mesh['attributes']; xyz=read(a['POSITION'])
    assert doc['materials'][mesh['material']]['name'].endswith('_SKIN')
    faces=read(mesh['indices']).reshape(-1,3)
    faces=faces[(xyz[faces,0]>.45).all(axis=1)]
    ids=np.unique(faces)
    # UV islands meet along identical coordinates. Weld only coincident
    # seam vertices. Keep source connectivity and a single wrist opening.
    xyz=(xyz[ids]-wrist)*1000
    _,keep,remap=np.unique(np.rint(xyz*100),axis=0,return_index=True,return_inverse=True)
    faces=remap[np.searchsorted(ids,faces)].astype('u2')
    assert (len(keep),len(faces))==(593,1151)
    normal=np.zeros((len(keep),3))
    np.add.at(normal,remap,read(a['NORMAL'])[ids])
    normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-8)
    order=['Index','Middle','Ring','Little','Thumb']
    boneids=[names.index('J_Bip_R_'+s+str(k)) for s in order for k in range(1,4)]
    pivots=(-joints[boneids,3,:3]-wrist)*1000
    # The forearm and palm share an identity transform in hand space.
    # The wrist-to-cuff bend is applied separately after finger skinning.
    joints4=read(a['JOINTS_0'])[ids[keep]]
    weights=read(a['WEIGHTS_0'])[ids[keep]]
    source={names.index('J_Bip_R_LowerArm'),base,*boneids}
    assert set(np.unique(joints4[weights>0])) <= source
    mapping=np.zeros(len(names),dtype='u1'); mapping[boneids]=np.arange(1,16)
    # Five closed nail shells intersect the fingertips in the beta file.
    # Keep the connected skin patch and paint the nails on the fingertips.
    component=np.arange(len(keep))
    for a,b,c in faces:
        component[component==component[b]]=component[a]
        component[component==component[c]]=component[a]
    use=np.flatnonzero(component==component[0])
    handfaces=faces[component[faces[:,0]]==component[0]]
    assert (len(use),len(handfaces))==(503,991)
    np.savez_compressed(SOURCE,xyz=xyz[keep][use],tri=np.searchsorted(use,handfaces).astype('u2'),
        normals=normal[use].astype('f4'),pivots=pivots,bones=mapping[joints4[use]],weights=weights[use])

def smooth(a,b,x):
    u=np.clip((x-a)/(b-a),0,1)
    return u*u*(3-2*u)

def dye(xyz,normal,pivots,bones):
    x,y,z=xyz.T
    knuckle=np.zeros(len(x))
    tips=np.zeros(len(x));nails=np.zeros(len(x))
    for i,(a,b,c) in enumerate(pivots.reshape(-1,3,3)):
        dorsal=np.clip(normal[:,1],0,1)
        for p,r in ((a,12.),(b,8.),(c,7.)):
            dist=(xyz-p)*[1.,.4,1.]
            knuckle=np.maximum(knuckle,np.exp(-np.sum(dist**2,axis=1)/r**2)*dorsal)
        axis=(c-b)/np.linalg.norm(c-b)
        u=(xyz-c)@axis
        across=(xyz-c)@np.array([-axis[2],0,axis[0]])
        digit=(bones[:,0]==3*(i+1))
        tips+=digit*smooth(3,17,u)
        nails+=digit*smooth(6.5,12,u)*smooth(5,3,abs(across))*smooth(.34,.77,dorsal)
    light=np.clip(.36+.49*normal[:,1]-.19*normal[:,2]+.12*y/14,0,1)
    warmth=np.clip(.85*knuckle+.78*tips,0,1)
    colors=(np.array([204.,155.,147.])+light[:,None]*[34.,49.,41.]
        +warmth[:,None]*[5.,-10.,-7.]+nails[:,None]*[10.,15.,17.])
    # The loose sleeve shades the wrist and fades across the palm.
    # Use the same wrist origin and scale as fit(). Keep the rosy tips.
    length=.886*(x+19.)
    colors-=[13.,12.,9.]
    colors-=(1-smooth(1,72,length))[:,None]*[52.,46.,36.]
    return np.rint(np.clip(colors,0,255)).astype('u1')

def fit(xyz,pivots,tri):
    edges=Counter((min(a,b),max(a,b)) for face in tri for a,b in zip(face,np.roll(face,1)))
    rim=np.unique([edge for edge,n in edges.items() if n==1])
    assert len(rim)==13 and max(edges.values())==2
    # Uniform scale in hand space ensures the phalanges rotate rigidly.
    def place(v):
        return (v+np.array([19.,0.,0.]))*.886
    p=place(xyz);q=place(pivots)
    # The stock finger hinges sit next to the dorsal knuckles. Move
    # the flexion axes towards their palmar creases. Otherwise the two
    # opposing folds travel through each other on a deeper running curl.
    q[:12,1]-=np.array([3.9,7.5,4.2, 5.6,8.6,4.3, 5.3,7.4,4.1, 3.1,6.2,3.1])
    # Refit the wrist, preserving the angular order of the seam.
    blend=1-smooth(0,31,p[:,0])
    angle=np.arctan2((xyz[:,2]-1.5)/22.,xyz[:,1]/15.)
    p[:,1]+=blend*(16.5*np.cos(angle)-p[:,1])
    p[:,2]+=blend*(21.8*np.sin(angle)-p[:,2])
    # Keep the original seam order, fit it to the knitted cuff. Bridge
    # the 13 wrist corners to 18 inner sleeve corners in angular order.
    angle=np.arctan2((xyz[rim,2]-1.5)/22.,xyz[rim,1]/15.)
    p[rim,0]=.65
    p[rim,1]=16.8*np.cos(angle)
    p[rim,2]=21.2*np.sin(angle)
    assert np.all(p[len(rim):,0]>1.5)
    turns=[(float(t%(2*np.pi)),int(j),False) for t,j in zip(angle,rim)]
    turns += [((2*np.pi*(i-.25)/18)%(2*np.pi),len(p)+i,True) for i in range(18)]
    turns.sort()
    inn=next(j for t,j,o in reversed(turns) if not o)
    out=next(j for t,j,o in reversed(turns) if o)
    bridge=[]
    for t,j,o in turns:
        bridge.append([out,j,inn])
        if o:out=j
        else:inn=j
    return p,q,np.vstack((tri,bridge))

def pack():
    d=np.load(SOURCE,allow_pickle=False)
    xyz=d['xyz'].astype('f8')
    p,q,faces=fit(xyz,d['pivots'],d['tri'])
    colors=dye(xyz,d['normals'],d['pivots'],d['bones'])
    weights=np.rint(d['weights']*255.).astype(int)
    weights[:,0]+=255-weights.sum(axis=1)
    assert np.all((weights>=0)&(weights<=255))
    def encode(v,dt):
        return base64.b64encode(np.ascontiguousarray(v,dtype=dt).tobytes()).decode('ascii')
    data=dict(points=encode(np.rint(p*100),'<i2'),pivots=encode(np.rint(q*100),'<i2'),
        faces=encode(faces,'<u2'),skin=encode(np.column_stack((d['bones'],weights)),'u1'),
        color=encode(colors,'u1'))
    script=(ROOT/'hands.js').read_text(encoding='utf-8-sig')
    assert script.count('/*SOURCE*/')==1
    block=MARK+'\n'+script.replace('/*SOURCE*/',json.dumps(data,separators=(',',':')))
    previous=OUTPUT.read_text(encoding='utf8').split(MARK,1)[0]
    OUTPUT.write_text(previous+block,encoding='utf8',newline='\n')
    print(len(p),'skin vertices,',len(faces),'triangles incl. cuff,',len(block),'bytes')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--vrm',type=Path)
    args=parser.parse_args()
    if args.vrm:extract(args.vrm)
    pack()
