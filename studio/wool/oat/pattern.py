"""Re-cut the overlapping raglan interiors before Cloth."""
import numpy as np
import json
from pathlib import Path

def unit(X):
    return X/np.maximum(np.linalg.norm(X,axis=-1,keepdims=True),1e-8)

def mask(t):
    s=np.clip(t,0.,1.)
    return s*s*(3.-2.*s)

def project(x,y):
    return np.einsum('n...i,ni->n...',x,y)

def envelope(out,indices,gap=.00330,K=.21):
    torso=out[:,:648].reshape(len(out),27,24,3)
    axis=unit(torso[:,3].mean(axis=1)-torso[:,13].mean(axis=1))
    root=torso[:,3].mean(axis=1)
    T=torso-root[:,None,None,:]
    S=out[:,indices].reshape(len(out),22,12,3)
    A=S-root[:,None,None,:]
    direction=A[:,6:9].mean(axis=(1,2))
    U=unit(direction-axis*project(direction,axis)[:,None])
    v=U+axis*K
    # The positive half-space is the sleeve side, negative the chest.
    b=project(T,v);a=project(A,v)
    top=b.max(axis=(1,2))
    bottom=a[:,6:13].min(axis=(1,2))
    level=top-.54*np.maximum(0,top-bottom+gap)
    row=np.arange(22)
    # Keep the upper seam attached. Relax the inside half of each sleeve
    # into the axilla, leaving the outside sleeve and wrist silhouette intact.
    w=mask((row-.5)/4.5)*mask((18-row)/5)
    d=level[:,None,None]+gap-a
    shift=np.logaddexp(0,d/.006)*.006*w[:,None]
    # Preserve roundness under compression by sharing load across the arc.
    shift=.95*shift+.05*shift.max(axis=2,keepdims=True)
    reduction=np.logaddexp(0,(b-level[:,None,None])/.006)*.006
    S[:]+=U[:,None,None,:]*shift[...,None]
    torso[:]-=U[:,None,None,:]*reduction[...,None]
    print('inner',round(shift.max()*1000,2),'body',round(reduction.max()*1000,2))
    # At full flexion the inside of the wider sleeve can place two mesh
    # rows within one self-contact thickness. Redistribute the inner wale
    # tangentially over the elbow. Shoulder, outer arc and cuff stay put.
    for _ in range(10):
        E=np.diff(S[:,9:16],axis=1)
        D=np.linalg.norm(E,axis=-1,keepdims=True)
        pull=.44*unit(E)*np.maximum(0.,.00625-D)
        S[:,10:15]+=pull[:,:-1]-pull[:,1:]
    return bottom,top,level

def fit(X,**kw):
    out=X.astype('f8').copy()
    for i in [648,912]:
        envelope(out,slice(i,i+264),**kw)
    return out.astype('f')

if __name__=='__main__':
    import sys
    root=Path(sys.argv[1]);X=np.fromfile(root/'target.f32',dtype='<f4').reshape(-1,1176,3)
    F=fit(X,**(json.loads(sys.argv[2]) if len(sys.argv)>2 else {}))
    F.tofile(root/'fitted.f32')
    for a,b,c in [(0,648,24),(648,912,12),(912,1176,12)]:
        def normals(x):
            x=x[:,a:b].reshape(len(x),-1,c,3);a1=x[:,:-1];b1=np.roll(a1,-1,2);d=x[:,1:];c1=np.roll(d,-1,2)
            return np.concatenate([np.cross(b1-a1,c1-a1),np.cross(c1-a1,d-a1)],axis=1)
        u=normals(X);v=normals(F)
        score=(unit(u)*unit(v)).sum(axis=-1)
        print('worst',float(score.min()),'flips',np.sum(score<0),'area',np.linalg.norm(v,axis=-1).min()*5e5)
