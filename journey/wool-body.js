// Heavy, lined coat. Positions are local to the moving hips, in metres.
// The contact-fitted render panels ride on this lower resolution cloth.
// Shoulder pins share the yoke with the two separate sleeve cages.
'use strict';
(()=>{
  const {sin,cos,PI,max,min,sqrt,exp,abs}=Math;
  const cols=24,rows=14,size=3*cols*rows,tau=PI*2,top=1.430,bottom=.814;
  const base=new Float64Array(size),weight=new Float64Array(size),edges=[];
  const sat=a=>max(0,min(1,a)),limit=(a,n)=>max(-n,min(n,a));
  const id=(j,i)=>3*(j*cols+(i+cols)%cols);
  // Decode each bake once. The two coats share the motion controller,
  // but not their rest shapes, sleeve corrections or stride residuals.
  const cache=new WeakMap();
  function decode(data){
    if(cache.has(data))return cache.get(data);
    const bytes={};
    for(const k of ['body','right','left']){
      const bin=atob(data[k]),buf=new Int8Array(bin.length);
      for(let i=0;i<buf.length;i++)buf[i]=bin.charCodeAt(i);
      bytes[k]=buf;
    }
    cache.set(data,bytes);
    return bytes;
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const u=j/(rows-1),a=i*tau/cols,k=id(j,i);
    const w=.202+.032*u**3+.014*max(0,1-3*u);
    const d=.127+.051*u*u;
    // Pattern ease hangs from the armholes and splits around the placket.
    const pleat=(.005*sin(5*a+.66-u)+.003*sin(8*a-.93+u)+.004*cos(3*a+2*u))*u;
    base[k]=(w+pleat)*sin(a);
    base[k+1]=top+(bottom-top)*u+(.004*sin(3*a+.9)+.002*sin(7*a-.5))*u*u;
    base[k+2]=-(d+pleat)*cos(a);
    weight[k]=j<2?0:min(1,(j-1)/3)*(j===rows-1?.76:1);
  }
  function join(a,b,compliance){
    if(!weight[a]&&!weight[b])return;
    const len=Math.hypot(base[a]-base[b],base[a+1]-base[b+1],base[a+2]-base[b+2]);
    edges.push(a,b,len,compliance);
  }
  for(let j=1;j<rows;j++)for(let i=0;i<cols;i++){
    const a=id(j,i);
    join(a,id(j,i+1),.000008);join(a,id(j-1,i),.000002);
    join(a,id(j-1,i+1),.000072);join(a,id(j-1,i-1),.000072);
    if(j>1)join(a,id(j-2,i),.00026);
    join(a,id(j,i+2),.00031);
  }
  const links=new Float64Array(edges);
  function project(x,lambda,h){
    const inv=1/(h*h);
    lambda.fill(0);
    for(let pass=0;pass<4;pass++){
      // Reverse sweep on alternate passes so the closure has no bias.
      const step=pass%2?-4:4;
      for(let l=step>0?0:links.length-4;l>=0&&l<links.length;l+=step){
        const k=l>>2,a=links[l],b=links[l+1],alpha=links[l+3]*inv;
        const dx=x[a]-x[b],dy=x[a+1]-x[b+1],dz=x[a+2]-x[b+2];
        const d=sqrt(dx*dx+dy*dy+dz*dz+1e-16);
        const dl=(links[l+2]-d-alpha*lambda[k])/(weight[a]+weight[b]+alpha);
        lambda[k]+=dl;
        const ka=weight[a]*dl/d,kb=weight[b]*dl/d;
        x[a]+=ka*dx;x[a+1]+=ka*dy;x[a+2]+=ka*dz;
        x[b]-=kb*dx;x[b+1]-=kb*dy;x[b+2]-=kb*dz;
      }
    }
  }
  // Circular bilinear lookup for any signed angle, including the folded
  // overlap at the front. 'answer' is scratch and never part of the pose.
  function read(buf,n,ny,theta,y,answer){
    let a=theta*(n/tau);a-=n*Math.floor(a/n);if(a>=n)a=0;
    const u=Math.floor(a),v=min(ny-2,Math.floor(y)),tx=a-u,ty=y-v;
    const k=(v*n+u)*3,m=k+(u===n-1?1-n:1)*3;
    for(let c=0;c<3;c++){
      const i=k+c,j=m+c;
      const p=buf[i]+tx*(buf[j]-buf[i]),q=buf[i+3*n]+tx*(buf[j+3*n]-buf[i+3*n]);
      answer[c]=p+ty*(q-p);
    }
    return answer;
  }
  function solvePanel(p,fields){
    const x=new Float64Array(base),prev=x.slice(),vel=new Float64Array(size),lambda=new Float64Array(links.length>>2);
    const displacement=new Float32Array(size),out=[0,0,0],arm=[0,0,0];
    const ref={body:new Float32Array(size),right:new Float32Array(432),left:new Float32Array(432)};
    const gains=new Float64Array(8);
    let last,oldVX,oldVY,oldVZ,omega,brake,impact;
    function reset(){
      last=[p.x||0,p.y||0,p.z||0,p.yaw||0];oldVX=oldVY=oldVZ=omega=brake=impact=0;
      x.set(base);vel.fill(0);displacement.fill(0);gains.fill(0);
      for(const a of Object.values(ref))a.fill(0);
    }
    function updateShapes(dt,speed,vy){
      if(!fields)return;
      const bytes=decode(fields);
      const deploy=p.motion?.deploy||0,ground=p.grounded!==false;
      const run=sat((speed-1.65)/2.4),pace=sat(speed/1.6);
      const lift=ground?0:sat(.5+.18*vy);
      const target=[ground*pace*(1-run),ground*run,brake,lift,ground?0:1-lift,impact,deploy];
      let total=0;
      for(let i=0;i<7;i++){
        const blend=i===6?deploy:target[i]*(1-deploy);
        gains[i]+=(blend-gains[i])*(1-exp(-dt*24));total+=gains[i];
      }
      // Use the relaxed cloth for the unoccupied part of the motion blend.
      // Legacy seven-clip data has no relaxed shape.
      gains[7]=max(0,1-total);
      const clips=fields.clips?.[7]==='rest'?8:7;
      const scale=fields.scale/max(1,total);
      for(const key of ['body','right','left']){
        const buf=ref[key],raw=bytes[key],length=buf.length;
        buf.fill(0);
        for(let i=0;i<clips;i++){
          if(gains[i]<.001)continue;
          const off=i*length,g=gains[i]*scale;
          for(let j=0;j<length;j++)buf[j]+=g*raw[off+j];
        }
      }
    }
    function tick(dt){
      if(!(dt>0)||dt>.25){reset();return}
      const yaw=p.yaw||0,c=cos(yaw),s=sin(yaw);
      const vx=((p.x||0)-last[0])/dt,vy=((p.y||0)-last[1])/dt,vz=((p.z||0)-last[2])/dt;
      const dx=(vx-oldVX)/dt,dy=(vy-oldVY)/dt,dz=(vz-oldVZ)/dt;
      const turn=limit(Math.atan2(sin(yaw-last[3]),cos(yaw-last[3]))/dt,8);
      const angular=limit((turn-omega)/dt,55);omega=turn;
      const air=p.motion?.airflow,side=air?.side||0,back=air?.back||0;
      const steps=p.motion?.outgoing||p.steps,walk=steps?.walk||0;
      const speed=sqrt(vx*vx+vz*vz),prior=Math.hypot(oldVX,oldVZ);
      brake=max(brake*exp(-dt*9),sat((prior-speed)/dt/22));
      impact=max(impact*exp(-dt*12),p.grounded&&oldVY<-.9?sat(-oldVY/4):0);
      const ax=limit(-.57*(dx*c+dz*s),27)+side*10,az=limit(-.57*(dz*c-dx*s),27)+back*8.5;
      const ay=-9.81-limit(dy*.72,65);
      last[0]=p.x||0;last[1]=p.y||0;last[2]=p.z||0;last[3]=yaw;
      oldVX=vx;oldVY=vy;oldVZ=vz;
      updateShapes(dt,speed,vy);
      const count=max(1,Math.ceil(dt*120-1e-9)),h=dt/count,damp=exp(-h*10);
      const beat=steps?.phase||0;
      const stride=walk*cos(beat-.18),heave=walk*sin(2*beat-.56);
      for(let sub=0;sub<count;sub++){
        prev.set(x);
        for(let k=6*cols;k<size;k+=3){
          const u=((k/(3*cols))|0)/(rows-1),free=u*u;
          const rx=base[k],rz=base[k+2],lateral=rx/.23,front=max(0,-rz/.18);
          const lag=1-.56*free,restore=185*lag+32;
          // Local-frame acceleration includes the inertia of the hips
          // and the opposite thigh as it lifts under the front panel.
          const knee=.018*max(0,-stride*lateral)*front*free;
          const curl=.0018*free*heave*front;
          const fx=ax+angular*rz+turn*turn*rx+stride*2;
          const fz=az-angular*rx+turn*turn*rz;
          const gx=ref.body[k],gy=ref.body[k+1]+curl,gz=ref.body[k+2]-knee;
          vel[k]=vel[k]*damp+h*(fx*free+restore*(base[k]+gx-x[k]));
          vel[k+1]=vel[k+1]*damp+h*(ay+restore*(base[k+1]+gy-x[k+1]));
          vel[k+2]=vel[k+2]*damp+h*(fz*free+restore*(base[k+2]+gz-x[k+2]));
          x[k]+=vel[k]*h;x[k+1]+=vel[k+1]*h;x[k+2]+=vel[k+2]*h;
        }
        project(x,lambda,h);
        for(let k=6*cols;k<size;k+=3){
          const u=((k/(3*cols))|0)/(rows-1),rx=base[k],rz=base[k+2];
          const dx=x[k]-rx,dz=x[k+2]-rz;
          // Inner lining contact. Never pull the side seams inside the
          // fitted torso. Detailed thigh and hand contacts follow in dress().
          const normalX=rx*22,normalZ=rz*39;
          const dist=normalX*normalX+normalZ*normalZ;
          const inward=min(0,normalX*dx+normalZ*dz+.019+.03*u);
          x[k]-=inward*normalX/dist;x[k+2]-=inward*normalZ/dist;
          for(let i=k;i<k+3;i++){
            const d=i===k+1?.012:.029;
            x[i]=base[i]+limit(x[i]-base[i],d);
            vel[i]=limit((x[i]-prev[i])/h,1.15);
          }
        }
      }
      for(let k=6*cols;k<size;k++){
        const cap=k%3===1?.010:.022;
        displacement[k]=cap*Math.tanh((x[k]-base[k]+.69*ref.body[k])/cap);
      }
    }
    reset();
    const cloth={displacement};
    Object.defineProperties(cloth,{tick:{value:tick},reset:{value:reset},
      sample:{value:(a,y)=>read(displacement,cols,rows,a,sat((top-y)/(top-bottom))*(rows-1),out)},
      sleeve:{value:(a,theta,s)=>read(s<0?ref.right:ref.left,12,12,theta,sat((a+1.164)/1.93)*11,arm)}
    });
    return cloth;
  }
  // The two cuts have different neutral shapes. Advance their small cages
  // with the same input, even while hidden. Switching clothes then selects
  // the target cut at the current point of the stride or jump, with no
  // restart, inherited velocities or extra work in the reflection pass.
  window.createWoolBody=p=>{
    const ash=solvePanel(p,window.snowWoolFields);
    if(!window.snowOatFields)return ash;
    const oat=solvePanel(p,window.snowOatFields);
    const current=()=>window.snowWardrobe?.coat==='oat'?oat:ash;
    return Object.defineProperties({},{
      displacement:{enumerable:true,get:()=>current().displacement},
      sample:{value:(a,y)=>current().sample(a,y)},
      sleeve:{value:(a,theta,s)=>current().sleeve(a,theta,s)},
      tick:{value:dt=>{ash.tick(dt);oat.tick(dt)}},
      reset:{value:()=>{ash.reset();oat.reset()}}
    });
  };
})();
