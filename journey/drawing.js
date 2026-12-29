// Small colored-mesh toolkit. Models face local -Z, Y is up.
// Studio tools also evaluate instrumented copies of traveler.js in memory.
// Load their pose dependency before they install the instrumentation.
if(typeof module!=='undefined'&&module.exports&&typeof require==='function'&&!window.createSnowHumanoid)
  require('./humanoid.js');
(() => {
  'use strict';
  const {sin,cos,PI,abs,hypot,min,max}=Math, raw=new Map();
  const color=c=>{
    const cached=raw.get(c);if(cached)return cached;
    const rgb=parseInt(c.slice(1),16), v=[rgb>>16,(rgb>>8)&255,rgb&255,c[0]==='!'];
    raw.set(c,v);return v;
  };
  // A separate compact normal stream keeps positions usable for terrain baking.
  const materials={plain:0,fabric:1,skin:2,hair:3,fur:4,gold:5,glass:6,ice:7,
    pine:8,snow:9,stone:10,lake:11,wood:12,glow:13,paint:14,jersey:17,melton:18,leather:19,patent:20};
  // Weld coincident corners but retain creases. Two-sided ribbons can have
  // opposite winding at a seam, so align each contribution to the first face.
  const bins=new Int32Array(65536);
  let owners=new Uint32Array(0),next,sums;
  function smooth(d,s){
    const n=d.length/6,packedSurface=new Int32Array(s.buffer,s.byteOffset,n);
    if(n>owners.length){
      const size=Math.ceil(n/8192)*8192;
      owners=new Uint32Array(size);next=new Int32Array(size);sums=new Float32Array(3*size);
    }
    // Keep the hash grid positive over the entire valley. Adding 2^24
    // leaves the low 16 bits intact, so truncation implements rounding
    // even at negative coordinates.
    bins.fill(0);
    for(let i=0,j=0,k=0;i<n;i++,j+=6,k+=4){
      const kind=s[k+3];
      // emit() assigns a single material to all three corners. Record
      // the end of a flat run as a complemented index for the second pass.
      if((kind>=13&&kind<=15)||kind===11){
        const start=i;
        do{i+=3;j+=18;k+=12;}while(i<n&&s[k+3]===kind);
        owners[start]=~i;
        i--;j-=6;k-=4;continue;
      }
      const x=d[j],y=d[j+1],z=d[j+2],nx=s[k],ny=s[k+1],nz=s[k+2];
      const h=(Math.imul(x*5000+16777216.5,73856093)^Math.imul(y*5000+16777216.5,19349663)^
        Math.imul(z*5000+16777216.5,83492791))&65535;
      let r=bins[h]-1;
      while(r>=0){
        const b=r*4,a=r*6;
        if(s[b+3]===kind&&abs(d[a]-x)<.00011&&abs(d[a+1]-y)<.00011&&abs(d[a+2]-z)<.00011){
          const dot=nx*s[b]+ny*s[b+1]+nz*s[b+2];
          if(abs(dot)>(kind===3||kind===4||kind===2?4850:8100)){
            const sign=dot<0?-1:1;
            sums[3*r]+=nx*sign;sums[3*r+1]+=ny*sign;sums[3*r+2]+=nz*sign;
            break;
          }
        }
        r=next[r];
      }
      if(r===-1){
        r=i;next[i]=bins[h]-1;bins[h]=i+1;
        sums[3*i]=nx;sums[3*i+1]=ny;sums[3*i+2]=nz;
      }
      owners[i]=r;
    }
    for(let i=0;i<n;i++){
      if((owners[i]|0)<0){i=~owners[i]-1;continue;}
      const r=owners[i];
      if(r===i){
        packedSurface[i]=packed(sums[i*3],sums[i*3+1],sums[i*3+2],s[i*4+3]);
      }else packedSurface[i]=packedSurface[r];
    }
    return s;
  }
  const table=new Map();
  function circle(n,yaw) {
    if(!yaw&&table.has(n))return table.get(n);
    const pts=[];
    for(let i=0;i<n;i++){const a=2*PI*i/n+yaw;pts.push([cos(a),sin(a)]);}
    if(!yaw)table.set(n,pts);
    return pts;
  }
  // A small artist-defined palette interpolates along a stroke. Ramps
  // are shared across frames so animated linework allocates no colours.
  const ramps=new Map();
  function ramp(from,to){
    let byEnd=ramps.get(from);
    if(!byEnd)ramps.set(from,byEnd=new Map());
    if(!byEnd.has(to)){
      const a=color(from),b=color(to);
      byEnd.set(to,Array.from({length:65},(_,i)=>[
        a[0]+(b[0]-a[0])*i/64,a[1]+(b[1]-a[1])*i/64,a[2]+(b[2]-a[2])*i/64
      ]));
    }
    return byEnd.get(to);
  }
  const stop=t=>Math.max(0,Math.min(64,Math.round(t*64)));
  class Mesh {
    constructor(sink,x=0,y=0,z=0,yaw=0,scale=1,kind=0){
      this.kind=kind;this.sink=sink;this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.s=scale;
      this.a=cos(yaw)*scale;this.b=sin(yaw)*scale;
    }
    local(x,y,z,yaw=0,scale=1){
      return new Mesh(this.sink,this.x+x*this.a-z*this.b,this.y+y*this.s,this.z+x*this.b+z*this.a,this.yaw+yaw,this.s*scale,this.kind);
    }
    mat(name){
      return new Mesh(this.sink,this.x,this.y,this.z,this.yaw,this.s,materials[name]??0);
    }
    p(x,y,z){return [this.x+x*this.a-z*this.b,this.y+y*this.s,this.z+x*this.b+z*this.a];}
    glow(x,y,z,c,r){const p=this.p(x,y,z);this.sink.lights.push({x:p[0],y:p[1],z:p[2],c:'#'+c.slice(1),r:r*this.s});}
    face(a,b,c,d,col,hint){
      const m=b[0]-a[0],n=b[1]-a[1],k=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
      let x=n*w-k*v,y=k*u-m*w,z=m*v-n*u;
      if(hint&&x*hint[0]+y*hint[1]+z*hint[2]<0){x=-x;y=-y;z=-z;}
      const rgb=color(col),tag=rgb[3]?13:this.kind;
      if(this.sink.flat){
        this.sink.flat(a,b,c,d,rgb,tag,x,y,z);
        return;
      }
      this.sink.add(a,b,c,rgb,rgb,rgb,tag,x,y,z);
      if(d)this.sink.add(a,c,d,rgb,rgb,rgb,tag,x,y,z);
    }
    // Two triangles, keeping colour joins continuous at shared knots.
    wash(a,b,c,d,from,to,start,end,farEnd=end,farStart=start){
      const map=ramp(from,to),A=map[stop(start)],B=map[stop(end)];
      const C=map[stop(farEnd)],D=map[stop(farStart)];
      this.sink.add(a,b,c,A,B,C,this.kind);
      this.sink.add(a,c,d,A,C,D,this.kind);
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
  // Pack one face normal for all its corners. In memory it remains the
  // same signed-byte attribute as the static geometry.
  const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
  function packed(x,y,z,tag){
    const f=127/(Math.sqrt(x*x+y*y+z*z)||1);
    const a=(((x*f+128.5)|0)-128)&255;
    const b=(((y*f+128.5)|0)-128)&255;
    const c=(((z*f+128.5)|0)-128)&255;
    return littleEndian?a|b<<8|c<<16|tag<<24:a<<24|b<<16|c<<8|tag;
  }
  function reserve(part){
    const items=new Float32Array(part.items.length*2);
    items.set(part.items);part.items=items;
    const surf=new Int8Array(part.surface.length*2);
    surf.set(part.surface);part.surface=surf;part.ints=new Int32Array(surf.buffer);
  }
  function vertex(data,i,p,c){
    data[i]=p[0];data[i+1]=p[1];data[i+2]=p[2];
    data[i+3]=c[0];data[i+4]=c[1];data[i+5]=c[2];
  }
  window.artist=function(staticMesh=false){
    const chunks=new Map(),lights=[];
    function batch(){
      const surface=new Int8Array(staticMesh?1536:120000);
      return {surface,ints:new Int32Array(surface.buffer),items:new Float32Array(staticMesh?2304:180000),
        count:0,minX:1e9,maxX:-1e9,minY:1e9,maxY:-1e9,minZ:1e9,maxZ:-1e9};
    }
    const live=staticMesh?null:batch();
    function chunk(a,b,c){
      const key=Math.floor((a[0]+b[0]+c[0])/45)*1024+Math.floor((a[2]+b[2]+c[2])/45);
      let part=chunks.get(key);
      if(!part){part=batch();chunks.set(key,part);}
      part.minX=min(part.minX,a[0],b[0],c[0]);part.maxX=max(part.maxX,a[0],b[0],c[0]);
      part.minY=min(part.minY,a[1],b[1],c[1]);part.maxY=max(part.maxY,a[1],b[1],c[1]);
      part.minZ=min(part.minZ,a[2],b[2],c[2]);part.maxZ=max(part.maxZ,a[2],b[2],c[2]);
      return part;
    }
    const sink={lights};
    function emit(part,a,b,c,v,v1,v2,tag,x,y,z){
      if(x===undefined){
        const m=b[0]-a[0],n=b[1]-a[1],k=b[2]-a[2],u=c[0]-a[0],j=c[1]-a[1],w=c[2]-a[2];
        x=n*w-k*j;y=k*u-m*w;z=m*j-n*u;
      }
      const i=part.count,j=i/6;
      if(i+18>part.items.length)reserve(part);
      const surface=part.ints,data=part.items;
      surface[j]=surface[j+1]=surface[j+2]=packed(x,y,z,tag);
      vertex(data,i,a,v);vertex(data,i+6,b,v1);vertex(data,i+12,c,v2);
      part.count=i+18;
    }
    if(!live){
      sink.add=(a,b,c,v,v1=v,v2=v,tag=14,x,y,z)=>emit(chunk(a,b,c),a,b,c,v,v1,v2,tag,x,y,z);
    }else{
      sink.add=(a,b,c,v,v1=v,v2=v,tag=14,x,y,z)=>emit(live,a,b,c,v,v1,v2,tag,x,y,z);
      // Animated uniform-colour quads share a normal. Reserve both
      // triangles at once, bypassing the static world chunk lookup.
      sink.flat=(a,b,c,d,v,tag,x,y,z)=>{
        const i=live.count,j=i/6,n=i+(d?36:18);
        if(n>live.items.length)reserve(live);
        const surface=live.ints,data=live.items,k=packed(x,y,z,tag);
        surface[j]=surface[j+1]=surface[j+2]=k;
        vertex(data,i,a,v);vertex(data,i+6,b,v);vertex(data,i+12,c,v);
        if(d){
          surface[j+3]=surface[j+4]=surface[j+5]=k;
          vertex(data,i+18,a,v);vertex(data,i+24,c,v);vertex(data,i+30,d,v);
        }
        live.count=n;
      };
    }
    const g=new Mesh(sink);
    g.lights=lights;
    // Let offline exporters collect named triangle ranges from this stream.
    // Normal rendering allocates no section records.
    if(live)g.onSection=visit=>{sink.section=name=>visit(name,live.count/18);};
    g.reset=()=>{live.count=0;lights.length=0;};
    g.build=()=>staticMesh?[...chunks.values()].map(p=>({
      x:(p.minX+p.maxX)/2,y:(p.minY+p.maxY)/2,z:(p.minZ+p.maxZ)/2,
      r:hypot(p.minX-p.maxX,p.minY-p.maxY,p.minZ-p.maxZ)*.5,data:p.items.slice(0,p.count),surface:smooth(p.items.subarray(0,p.count),p.surface.slice(0,p.count/6*4))
    })):{data:live.items.subarray(0,live.count),dynamic:true,surface:smooth(live.items.subarray(0,live.count),live.surface.subarray(0,live.count/6*4))};
    return g;
  };
})();
