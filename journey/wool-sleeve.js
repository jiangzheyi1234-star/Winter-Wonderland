// A short tubular cloth mesh in arm coordinates. The driver advances
// physics once, the two render passes only sample the resulting offsets.
'use strict';
(() => {
  const {min,max,cos,sin,exp,hypot,PI}=Math;
  const rows=6,cols=8,n=rows*cols*3,radius=.077;
  const base=new Float64Array(n),links=[];
  const at=(j,k)=>3*(j*cols+(k%cols));
  const clamp=(x,d)=>max(-d,min(d,x));
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const i=at(j,k),angle=2*PI*k/cols;
    base[i]=radius*cos(angle);base[i+1]=j*.066;base[i+2]=radius*sin(angle);
  }
  // Warp, weft, shear and longer bending chords. Pin the yoke ring.
  for(let j=1;j<rows;j++)for(let k=0;k<cols;k++){
    const i=at(j,k);
    function join(other,type){
      const size=hypot(base[i]-base[other],base[i+1]-base[other+1],base[i+2]-base[other+2]);
      links.push({i,other,type,size,fixed:other<cols*3});
    }
    join(at(j,k+1),0);join(at(j-1,k),0);
    join(at(j-1,k+1),1);join(at(j-1,k+cols-1),1);
    join(at(j,k+2),2);
    if(j>1)join(at(j-2,k),2);
  }
  function panel(){
    return {x:base.slice(),v:new Float64Array(n),old:base.slice(),angle:null,speed:0};
  }
  function project(x,stiffness,reverse){
    for(let p=0;p<links.length;p++){
      const {i,other:o,type,size,fixed}=links[reverse?links.length-1-p:p];
      const a=x[i]-x[o],b=x[i+1]-x[o+1],c=x[i+2]-x[o+2];
      const distance=Math.sqrt(a*a+b*b+c*c)||size;
      const s=stiffness[type]*(1-size/distance)*(fixed?1:.5);
      x[i]-=s*a;x[i+1]-=s*b;x[i+2]-=s*c;
      if(!fixed){x[o]+=s*a;x[o+1]+=s*b;x[o+2]+=s*c}
    }
  }
  function step(mesh,out,side,h,forces,angle){
    const {x,v,old}=mesh;
    const {yawRate,windX,windZ,fall,ax,az,deploy,stiffness}=forces;
    const decay=exp(-h*12.8);
    const targetRate=clamp((angle-(mesh.angle??angle))/h,9);
    const change=(targetRate-mesh.speed)*(1-exp(-h*21));
    mesh.angle=angle;mesh.speed+=change;
    const inertia=clamp(-.19*change/h,17);
    old.set(x);
    // The torso's acceleration and the sleeve's rotation contribute
    // separate loads. Resolve gravity across and along the forearm.
    const incline=angle*(1-deploy),c=cos(incline),s=sin(incline);
    const lateral=ax+windX+side*.18*yawRate*yawRate;
    const forward=az+windZ-side*.22*yawRate;
    for(let j=1;j<rows;j++){
      const u=j/(rows-1),softness=.77+.23*u;
      const fx=lateral*(1-deploy)+deploy*side*fall;
      const fy=(fall*c-forward*s)*(1-deploy)+side*deploy*lateral;
      const fz=(forward*c+fall*s)+inertia*(.23+.77*u);
      for(let i=at(j,0);i<at(j,0)+3*cols;i+=3){
        const fabric=softness*(1-.19*side*base[i]/radius);
        // A weak restoring moment models felt returning to its cut.
        const restore=420-135*u;
        for(let k=0;k<3;k++){
          const d=i+k,load=k===0?fx:k===1?fy:fz;
          v[d]=(v[d]+h*(fabric*load-restore*(x[d]-base[d])))*decay;
          x[d]+=h*v[d];
        }
      }
    }
    for(let pass=0;pass<3;pass++){
      project(x,stiffness,pass===1);
      // Elliptic clearance at the arm and the inner cuff. Limit travel
      // on the opposite side by the lining sewn behind the rolled lip.
      for(let i=cols*3;i<n;i+=3){
        const distance=Math.sqrt(x[i]*x[i]+x[i+2]*x[i+2])||radius;
        const inner=i>=n-3*cols?.058:.052;
        const d=max(inner,min(.102,distance))/distance;
        x[i]*=d;x[i+2]*=d;
        x[i+1]=base[i+1]+clamp(x[i+1]-base[i+1],.021);
      }
    }
    for(let i=cols*3;i<n;i++){
      v[i]=clamp((x[i]-old[i])/h,1.35);
      out[i]=x[i]-base[i];
    }
  }
  // Only the two displacement fields are enumerable. A frozen pose
  // can therefore be structured-cloned without copying the controller.
  class SleevePair {
    #player; #panels; #previous; #velocity;
    constructor(p){
      this.#player=p;
      this.left=new Float64Array(n);this.right=new Float64Array(n);
      this.reset();
    }
    reset(){
      this.left.fill(0);this.right.fill(0);
      const p=this.#player;
      this.#previous=[p.x||0,p.y||0,p.z||0];
      this.#velocity=null;
      this.#panels=[panel(),panel()];
    }
    tick(dt){
      if(!(dt>0))return;
      if(dt>.25){this.reset();return}
      const p=this.#player,pose=p.motion,air=pose?.airflow,legs=pose?.outgoing||p.steps;
      const pos=[p.x||0,p.y||0,p.z||0],vel=[p.vx,p.vy,p.vz];
      for(let k=0;k<3;k++)if(!Number.isFinite(vel[k]))vel[k]=(pos[k]-this.#previous[k])/dt;
      this.#previous=pos;
      const speed=this.#velocity??=vel.slice();
      const gain=(1-exp(-dt*16))/dt;
      const ax=(speed[0]-vel[0])*gain,ay=(speed[1]-vel[1])*gain,az=(speed[2]-vel[2])*gain;
      for(let k=0;k<3;k++)speed[k]+=(vel[k]-speed[k])*gain*dt;
      const deploy=pose?.deploy??(p.flying?1:0),yaw=p.yaw||0,c=cos(yaw),s=sin(yaw);
      const count=Math.ceil(dt*120),h=dt/count;
      const forces={deploy,yawRate:clamp(legs?.turn||0,6),
        windX:6*(air?.side||0),windZ:8*(air?.back||0),
        ax:clamp(ax*c+az*s,15),az:clamp(az*c-ax*s,19),fall:9.81-clamp(ay,22),
        stiffness:[1-exp(-230*h),1-exp(-53*h),1-exp(-28*h)]};
      const run=legs?.run||0,walk=(legs?.walk??p.move??0)*(1-(legs?.air||0));
      const beat=(legs?.phase||0)-.082+.785*run,jump=legs?.jump;
      for(let j=0;j<2;j++){
        const side=j?1:-1,mesh=this.#panels[j];
        // Drive the proxy from the same controls as the dressed arm.
        const trail=-side*cos(beat-.125-.045*run)*walk;
        let angle=.263+.069*walk+.854*run-(.394+.575*run)*trail
          -.21*run*max(0,side*cos(beat)*walk);
        if(jump?.keys){
          const q=jump.keys,front=side!==jump.lead;
          const target=front?q.frontElbow-q.frontArm:q.rearElbow-q.rearArm;
          angle+=(target-angle)*q.blend;
        }
        angle=angle*(1-deploy)-.24*deploy;
        const old=mesh.angle??angle;
        for(let i=1;i<=count;i++)
          step(mesh,j?this.left:this.right,side,h,forces,old+(angle-old)*i/count);
      }
    }
  }
  window.createWoolSleeves=p=>{
    const pair=new SleevePair(p);
    return Object.defineProperties({left:pair.left,right:pair.right},{
      tick:{value:pair.tick.bind(pair)},reset:{value:pair.reset.bind(pair)}
    });
  };
})();
