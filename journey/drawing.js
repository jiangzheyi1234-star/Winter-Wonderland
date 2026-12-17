// Small colored-mesh toolkit. Models face local -Z, Y is up.
(() => {
  'use strict';
  const {sin,cos,PI,abs,hypot,min,max}=Math, raw=new Map();
  const color=c=>{
    if(raw.has(c))return raw.get(c);
    const rgb=parseInt(c.slice(1),16), v=[rgb>>16,(rgb>>8)&255,rgb&255,c[0]==='!'];
    raw.set(c,v);return v;
  };
  function colorize(c,dx,dy,dz){
    const v=color(c);if(v[3])return v;
    const f=1/(hypot(dx,dy,dz)||1),x=dx*f,y=dy*f,z=dz*f;
    const light=max(0,-.61*x+.69*y+.39*z);
    const l=.655+.094*y+.31*light;
    return [v[0]*l+9*light,v[1]*(l+.032),v[2]*(l+.115)+21*(1-light)];
  }
  const table=new Map();
  function circle(n,yaw) {
    if(!yaw&&table.has(n))return table.get(n);
    const pts=[];
    for(let i=0;i<n;i++){const a=2*PI*i/n+yaw;pts.push([cos(a),sin(a)]);}
    if(!yaw)table.set(n,pts);
    return pts;
  }
  class Mesh {
    constructor(sink,x=0,y=0,z=0,yaw=0,scale=1){
      this.sink=sink;this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.s=scale;
      this.a=cos(yaw)*scale;this.b=sin(yaw)*scale;
    }
    local(x,y,z,yaw=0,scale=1){
      return new Mesh(this.sink,this.x+x*this.a-z*this.b,this.y+y*this.s,this.z+x*this.b+z*this.a,this.yaw+yaw,this.s*scale);
    }
    p(x,y,z){return [this.x+x*this.a-z*this.b,this.y+y*this.s,this.z+x*this.b+z*this.a];}
    glow(x,y,z,c,r){const p=this.p(x,y,z);this.sink.lights.push({x:p[0],y:p[1],z:p[2],c:'#'+c.slice(1),r:r*this.s});}
    face(a,b,c,d,col,hint){
      const m=b[0]-a[0],n=b[1]-a[1],k=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
      let x=n*w-k*v,y=k*u-m*w,z=m*v-n*u;
      if(hint?x*hint[0]+y*hint[1]+z*hint[2]<0:(y<-.00001||abs(y)<.00001&&z<0)){x=-x;y=-y;z=-z;}
      const rgb=colorize(col,x,y,z);
      this.sink.add(a,b,c,rgb);
      if(d)this.sink.add(a,c,d,rgb);
    }
    tri(a,b,c,col){this.face(this.p(...a),this.p(...b),this.p(...c),null,col);}
    quad(a,b,c,d,col){this.face(this.p(...a),this.p(...b),this.p(...c),this.p(...d),col);}
    box(x,y,z,w,h,d,c,yaw=0){
      const g=this.local(x,y,z,yaw),X=w/2,Y=h/2,Z=d/2;
      const lo=[],hi=[];
      for(const [u,v] of [[X,Z],[-X,Z],[-X,-Z],[X,-Z]]){lo.push(g.p(u,-Y,v));hi.push(g.p(u,Y,v));}
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        this.face(lo[i],lo[j],hi[j],hi[i],c,[lo[i][0]+lo[j][0]-2*g.x,0,lo[i][2]+lo[j][2]-2*g.z]);
      }
      this.face(...hi,c,[0,1,0]);this.face(...lo,c,[0,-1,0]);
    }
    ell(x,y,z,rx,ry,rz,c,n=8,m=5,yaw=0){
      const g=this.local(x,y,z,yaw),ring=circle(n,0);
      let prev,low=g.p(0,-ry,0),top=g.p(0,ry,0);
      for(let j=1;j<m;j++){
        const ang=PI*(j/m-.5), Y=ry*sin(ang),K=cos(ang),row=[];
        for(let i=0;i<n;i++)row.push(g.p(rx*ring[i][0]*K,Y,rz*ring[i][1]*K));
        for(let i=0;i<n;i++){
          const k=(i+1)%n,a=row[i],b=row[k],center=prev?prev[i]:low;
          this.face(a,b,prev?prev[k]:low,prev?center:null,c,[a[0]+center[0]-2*g.x,a[1]+center[1]-2*g.y,a[2]+center[2]-2*g.z]);
          if(j===m-1)this.face(a,b,top,null,c,[a[0]-g.x,ry*g.s,a[2]-g.z]);
        }
        prev=row;
      }
    }
    disc(x,y,z,rx,rz,c,n=10,yaw=0){
      const g=this.local(x,y,z,yaw),ring=circle(n,0);
      const pts=ring.map(([i,j])=>g.p(i*rx,0,j*rz));
      this.cap(pts,c,[0,1,0]);
    }
    cap(points,c,hint){
      const p=points[0];for(let i=2;i<points.length;i++)this.face(p,points[i-1],points[i],null,c,hint);
    }
    tube(x,y,z,rb,rt,h,c,n=8,yaw=0,caps=true){
      const g=this.local(x,y,z,yaw);
      const a=g.p(0,0,0),b=g.p(0,h,0),lo=[],hi=[];
      for(const [u,v] of circle(n,0)){
        lo.push(rb?g.p(u*rb,0,v*rb):a);hi.push(rt?g.p(u*rt,h,v*rt):b);
      }
      this.sides(a,b,lo,hi,rb,rt,c,caps);
    }
    sides(a,b,lo,hi,rb,rt,c,caps){
      const n=lo.length;
      for(let i=0;i<n;i++){
        const j=(i+1)%n,P=lo[i],Q=hi[i],h=[P[0]+Q[0]-a[0]-b[0],P[1]+Q[1]-a[1]-b[1],P[2]+Q[2]-a[2]-b[2]];
        if(!rb)this.face(P,hi[j],Q,null,c,h);
        else this.face(P,lo[j],hi[j],rt?Q:null,c,h);
      }
      if(caps&&rb)this.cap(lo,c,[a[0]-b[0],a[1]-b[1],a[2]-b[2]]);
      if(caps&&rt)this.cap(hi,c,[b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
    }
    beam(A,B,r,s,c,n=6,caps=true){
      const a=this.p(...A),b=this.p(...B);
      let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],f=hypot(x,y,z);
      if(f<.00001)return;
      x/=f;y/=f;z/=f;
      const t=hypot(x,z),X=t<.0001?1:z/t,Z=t<.0001?0:-x/t;
      const lo=[],hi=[];
      for(const [u,v] of circle(n,0)){
        const i=this.s*(X*u+y*Z*v),j=this.s*((z*X-x*Z)*v),k=this.s*(Z*u-y*X*v);
        lo.push(r?[a[0]+r*i,a[1]+r*j,a[2]+r*k]:a);
        hi.push(s?[b[0]+s*i,b[1]+s*j,b[2]+s*k]:b);
      }
      this.sides(a,b,lo,hi,r,s,c,caps);
    }
  }
  window.artist=function(staticMesh=false){
    const chunks=new Map(),lights=[];
    function batch(){
      return {items:new Float32Array(staticMesh?2304:180000),count:0,minX:1e9,maxX:-1e9,minY:1e9,maxY:-1e9,minZ:1e9,maxZ:-1e9};
    }
    const live=staticMesh?null:batch();
    const sink={lights,add(a,b,c,v,v1=v,v2=v){
      let part=live;
      if(staticMesh){
        const key=Math.floor((a[0]+b[0]+c[0])/45)*1024+Math.floor((a[2]+b[2]+c[2])/45);
        part=chunks.get(key);
        if(!part){part=batch();chunks.set(key,part);}
        part.minX=min(part.minX,a[0],b[0],c[0]);part.maxX=max(part.maxX,a[0],b[0],c[0]);
        part.minY=min(part.minY,a[1],b[1],c[1]);part.maxY=max(part.maxY,a[1],b[1],c[1]);
        part.minZ=min(part.minZ,a[2],b[2],c[2]);part.maxZ=max(part.maxZ,a[2],b[2],c[2]);
      }
      let data=part.items,i=part.count;
      if(i+18>data.length){part.items=new Float32Array(data.length*2);part.items.set(data);data=part.items;}
      for(let p=0;p<3;p++){
        const point=p===0?a:p===1?b:c;
        data[i++]=point[0];data[i++]=point[1];data[i++]=point[2];const rgb=p===0?v:p===1?v1:v2;
        data[i++]=rgb[0];data[i++]=rgb[1];data[i++]=rgb[2];
      }
      part.count=i;
    }};
    const g=new Mesh(sink);
    g.lights=lights;
    g.reset=()=>{live.count=0;lights.length=0;};
    g.build=()=>staticMesh?[...chunks.values()].map(p=>({
      x:(p.minX+p.maxX)/2,y:(p.minY+p.maxY)/2,z:(p.minZ+p.maxZ)/2,
      r:hypot(p.minX-p.maxX,p.minY-p.maxY,p.minZ-p.maxZ)*.5,data:p.items.slice(0,p.count)
    })):{data:live.items.subarray(0,live.count),dynamic:true};
    return g;
  };
})();
