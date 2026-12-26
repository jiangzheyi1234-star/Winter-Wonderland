// A single continuous path in the valley. The top of each tread and the soles
// of the walkers share the same arc, including when time runs backwards.
window.createSkyway=function(env,p,rig){
  'use strict';
  const {sin,cos,atan2,PI,hypot,min,max,abs,floor,exp}=Math;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x));
  const ease=x=>clamp(x)**2*(3-2*clamp(x));
  const wrap=x=>atan2(sin(x),cos(x));
  const calm=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const count=104,rise=.24,run=58.52/count,roof=rise*count,center=-28;
  const leftZ=37,landing=leftZ-count*run;
  const curve=n=>{
    const a=clamp(n/count)*PI;
    return 3.65*sin(a)**2*sin(2*a-.5);
  };
  function at(n,side=0){
    n=max(0,n);
    const yaw=atan2(curve(n+.5)-curve(n-.5),run);
    const k=floor(n),f=n-k;
    const step=min(count,k+ease(f*1.69));
    return {x:curve(n)+side*cos(yaw),z:leftZ-n*run+side*sin(yaw),yaw,y:step*rise};
  }
  const slabs=Array.from({length:count},(_,i)=>({...at(i+.5),y:(i+1)*rise}));
  let mode='',auto=false,route=[],walk=0,side=0,grow=0,tower=0;
  let direct=false,age=0,hop=0,jumpHeld=false,beat=-1;
  let jumpTime=0,source,echo=null,stride=null;
  const heading=()=>atan2(curve(walk+.5)-curve(walk-.5),run);
  const close=()=>{mode='';walk=side=age=grow=tower=hop=0;direct=auto=false;route=[];source=null;echo=null;jumpTime=0;stride=null;};
  const here=()=>mode==='steps'||mode==='crown';
  function cancel(glide=false){
    const last=glide&&grow>0?{grow,tower,time:0}:null;
    close();echo=last;
  }
  function begin(){
    stride=null;
    mode='steps';auto=true;direct=!calm;age=walk=side=grow=tower=0;beat=-1;
    p.x=0;p.z=leftZ;p.y=0;p.grounded=true;p.flying=false;
    p.speed=0;p.move=0;hop=0;jumpHeld=false;
    source={x:0,z:leftZ,yaw:0};winterMusic.chime(2);
  }
  function toggle(){
    if(mode==='walk'){close();return '已停止引路';}
    if(mode==='steps'){auto=!auto;return auto?'继续登阶':'停步赏景 · 可用方向键环视';}
    if(mode==='crown'){
      // Let the same staircase carry the party down, in the same world.
      mode='return';auto=true;direct=!calm;return '沿冰阶返回铃风镇';
    }
    if(mode==='return'){auto=!auto;return auto?'继续下阶':'已停下 · 拖动环视';}
    if(p.flying||!p.grounded)return '请先落地，再唤起冰阶';

    echo=null;
    if(hypot(p.x,p.z-leftZ)<.24){begin();return '月光冰阶 · 拖动可自由环视';}
    route=window.snowPath(env,p.x,p.z);
    if(!route?.length){close();return '此处没有通路 · 回村后可直接登阶';}
    mode='walk';auto=true;direct=!calm;
    return '星鹿正在引路 · 移动可随时停下';
  }
  function face(yaw,dt){
    p.yaw+=wrap(yaw-p.yaw)*(1-exp(-9*dt));
  }
  function camera(yaw,tilt,distance,dt,rate=2.2){
    if(!direct||rig.explorationYaw!=null)return;
    const k=1-exp(-rate*dt);
    rig.yaw+=wrap(yaw-rig.yaw)*k;
    rig.tilt+=(tilt-rig.tilt)*k;
    rig.distance+=(distance-rig.distance)*k;
  }
  function advanceTo(x,y,z,dt,pace=2.56){
    const moved=hypot(p.x-x,p.z-z);
    p.x=x;p.y=y;p.z=z;p.speed=moved/dt;p.phase+=moved*pace;
    p.move+=(min(1,p.speed/1.55)-p.move)*(1-exp(-12*dt));
    if(p.move<.001)p.move=0;
  }
  function approachGate(dt,input){
    if(abs(input.right||0)+abs(input.forward||0)>.1||input.jump){close();return false;}
    const a=route[0],dx=a.x-p.x,dz=a.z-p.z,d=hypot(dx,dz);
    const yaw=atan2(dx,-dz),distance=hypot(p.x,p.z-leftZ);
    const speed=min(4.52,1.9+distance*1.5,2.4+age*7);
    const k=d>.001?min(1,dt*speed/d):1;
    const x=p.x+dx*k,z=p.z+dz*k;
    advanceTo(x,env.height(x,z),z,dt,2);
    face(yaw,dt);
    const aim=wrap(yaw)*ease((distance-.4)/5);
    camera(aim,.31,5.95,dt,3.2);
    if(k>=1){route.shift();if(!route.length)begin();}
    return true;
  }
  function freeWalk(dt,input){
    const v=input.forward||0,u=input.right||0;
    const d=(input.sprint?4.52:1.64)*dt/max(1,hypot(u,v)),a=rig.yaw;
    let x=p.x+d*(v*sin(a)+u*cos(a)),z=p.z+d*(u*sin(a)-v*cos(a));
    const dist=hypot(x,z-center);
    if(abs(x)<2.23&&z>=landing-.08&&z>p.z){
      mode='return';walk=count;side=x;direct=false;auto=false;return;
    }
    if(dist>6.03&&!(abs(x)<2.4&&z>center)){
      x*=6.03/dist;z=center+(z-center)*6.03/dist;
    }
    z=min(z,landing);
    if(u||v)face(atan2(x-p.x,p.z-z),dt);
    advanceTo(x,roof+hop,z,dt);
  }
  function step(dt,input){
    if(echo){
      echo.time+=dt;
      if(echo.time>8)echo=null;
    }
    if(!mode)return false;
    age+=dt;
    if(mode==='walk')return approachGate(dt,input);
    if(input.jump&&!jumpHeld&&hop===0)jumpTime=.001;
    jumpHeld=!!input.jump;
    if(jumpTime){
      jumpTime+=dt;hop=max(0,jumpTime*(4.6-8*jumpTime));
      if(!hop)jumpTime=0;
    }
    p.grounded=!hop;
    if(mode==='crown'){
      freeWalk(dt,input);return true;
    }
    const back=mode==='return',v=input.forward||0,u=input.right||0;
    const dock=count+5.9;
    const moving=abs(v)>.076||abs(u)>.076;
    if(moving){auto=false;direct=false;}
    // A return can begin anywhere on the balcony. Walk back to its
    // opening before taking the first downward step.
    if(back&&walk>count){
      if(moving){mode='crown';freeWalk(dt,input);return true;}
      const d=hypot(p.x,landing-p.z),r=auto?min(1,dt*2.65/max(.001,d)):0;
      if(auto)face(atan2(-p.x,p.z-landing),dt);
      advanceTo(p.x*(1-r),roof+hop,p.z+(landing-p.z)*r,dt);
      camera(PI,.61,6.1,dt);
      if(r===1){walk=count;side=0;}
      return true;
    }
    let pace=auto?(back?-4.15:2.75):v*(input.sprint?7.1:3.9);
    side=clamp(side+u*dt*2.2,-2.18,2.18);
    if(!back){
      // The summit of the wave stays a few treads ahead of the feet.
      // It never recedes when the traveler turns around.
      grow=max(grow,min(count+5.6,walk+12.4,grow+dt*(age<2.3?4.88:7.94)));
      if(grow>count-8)tower=min(1,tower+dt*.255);
      pace*=ease((age-1.4)/1.18);
      if(walk>count-3)pace*=1-.36*ease((walk-count+3)/8);
    }
    const stop=grow>=count+5.5&&tower>.52?dock:max(0,grow-6.25);
    walk=clamp(walk+pace*dt,0,stop);
    if(walk<.001&&pace<0){
      advanceTo(side,0,leftZ,dt);close();p.grounded=true;return true;
    }
    const q=at(walk,side);
    const dir=pace<0?PI:0;
    if(abs(pace)>.02||walk<.07)face(q.yaw+dir,dt);
    // Each rise bends the knees in time with a step, while the camera
    // follows the average slope instead of bobbing on every riser.
    advanceTo(q.x,q.y+hop,q.z,dt,PI/run);
    const k=walk/count,pan=ease((k-.23)/.26)*(1-ease((k-.60)/.29));
    const arrive=ease((walk-count+10)/15);
    if(back)camera(PI+q.yaw,.68,6.1,dt);
    else camera(q.yaw*(1-pan)*.61-pan*1.44+.135*(1-arrive),
      .21+.05*pan+.025*arrive,6.84+pan*3.21-1.02*arrive,dt,age<1.5?3.25:1.82);
    const chime=floor(walk/6);
    if(beat!==chime){beat=chime;winterMusic.chime(beat%4);}
    if(walk>=dock-.002){
      mode='crown';auto=false;direct=false;p.move=0;p.speed=0;
      winterMusic.chime(3);
    }
    return true;
  }
  // One footfall per tread. Keep the physical steps separate from the
  // continuous root path that the follow camera and party already use.
  function treadPose(dt=1/60){
    if((mode!=='steps'&&mode!=='return')||walk<0||walk>count){stride=null;return null;}
    if(!stride){
      stride={feet:[{s:-1},{s:1}],contacts:[],walk:0,run:0,wind:0,turn:0,air:0,
        speed:0,velocity:0,heave:0,sway:0,level:walk,side,yaw:p.yaw,rest:0,lead:0};
    }
    const st=stride;
    const mix=(a,b,t)=>a+(b-a)*t;
    const smooth=(a,b,k)=>mix(a,b,1-exp(-dt*k));
    const i=min(count-1,floor(walk)),u=walk-i;
    const delta=walk-st.level,across=side-st.side;
    const moving=abs(delta)>.00001,shuffle=!moving&&abs(across)>.00001;
    const headingAt=heading(),turn=walk===0?0:wrap(p.yaw-headingAt),facing=cos(turn);
    const support=i%2?1:-1;
    const waiting=walk===0&&mode==='steps'&&age<1.4;
    const speed=p.speed;
    st.speed=smooth(st.speed,speed,14);
    st.walk=smooth(st.walk,clamp(speed/1.42),speed>.1?15:10);
    st.run=smooth(st.run,ease((speed-2.18)/1.87),10);
    st.wind=smooth(st.wind,st.walk*(.41+.45*st.run),6);
    st.turn=smooth(st.turn,clamp(wrap(p.yaw-st.yaw)/max(.0001,dt),-4,4),10);
    st.air=smooth(st.air,hop?1:0,hop?18:29);
    st.velocity=jumpTime?4.6-16*jumpTime:0;
    st.phase=walk*PI+turn;
    st.lead=moving?smooth(st.lead,clamp(.52*across/abs(delta),-.293,.293),17):0;
    const gathering=!waiting&&!moving&&!hop&&u>.036&&u<.964;
    if(gathering){
      st.hold=i+(u<.224?-1:u>.681?1:0);
      st.heldAt=u;
    }
    st.rest=clamp(st.rest+dt*(gathering?4.6:-6.7));
    if(moving&&i!==floor(st.level))st.rest=0;
    const rest=ease(st.rest);
    // During lateral-only movement, let the free boot catch up first.
    // Finish one transfer at a time, including the last one after release.
    if(moving||waiting||hop){st.transfer=null;st.lateral=false;}
    else if((shuffle||st.lateral)&&!st.transfer&&st.feet[0].X!=null){
      const [a,b]=st.feet;
      const f=!a.support?a:!b.support?b:abs(a.side-side)>abs(b.side-side)?a:b;
      st.lateral=shuffle||!f.support||abs(f.side-side)>.046;
      if(st.lateral)st.transfer={s:f.s,X:f.X,Y:f.Y,Z:f.Z,A:f.A,t:0};
    }
    // A boot extends 18.5 cm in front of its ankle. A small downhill
    // offset leaves the toe clear of the next slab's projecting lip.
    function anchor(index,s){
      const slab=slabs[index];
      const yaw=slab?.yaw||0,c=cos(yaw),v=sin(yaw);
      const width=clamp(side+st.lead,-2.18,2.18)+s*.089*facing;
      const back=slab ? .061 : index<0 ? .283+.057*facing : -.19;
      const x=slab?.x||0,z=slab?.z??(index<0?leftZ:landing);
      return {X:x+width*c-back*v,Z:z+width*v+back*c,Y:slab?.y??(index<0?0:roof),
        A:yaw+turn+s*.043,index};
    }
    const c=cos(p.yaw),v=sin(p.yaw);
    for(const f of st.feet){
      const base=anchor(i,f.s);
      let target=base,tilt=0,down=true;
      if(waiting){
        const start=anchor(-1,f.s);
        const a=f.s===support?clamp((age-.59)/.79):0;
        if(a<=0)target=start;
        else if(a<1){
          target={X:mix(start.X,base.X,ease(a)),Z:mix(start.Z,base.Z,ease(a)),
            Y:rise*ease(a/.221)+.079*sin(PI*a)**2,A:base.A};
          down=false;
        }
      }else if(st.transfer){
        const from=st.transfer;
        if(f.s!==from.s)target=f;
        else{
          const fraction=clamp(from.t+=dt*8.4),k=ease(fraction);
          const other=u<=.036?i-1:u>=.964?i+1:st.hold;
          const to=anchor(f.s===support?i:other,f.s);
          target={X:mix(from.X,to.X,k),Z:mix(from.Z,to.Z,k),A:from.A+wrap(to.A-from.A)*k,
            Y:mix(from.Y,to.Y,k)+.064*sin(PI*fraction)**2,index:to.index};
          down=fraction===1;
        }
      }else if(f.s!==support){
        const a=clamp((u-.036)/.928);
        // A diagonal step departs from its previous world contact, not
        // from the lateral position the body has already reached.
        if(f.support)f.from={X:f.X,Y:f.Y,Z:f.Z,A:f.A,index:f.index};
        const lower=f.from?.index===i-1?f.from:anchor(i-1,f.s);
        const upper=f.from?.index===i+1?f.from:anchor(i+1,f.s);
        if(!a)target=lower;
        else if(a===1)target=upper;
        else{
          // The passing leg clears two nosings. Raise it before translating
          // the toe over each edge. The same arc works backwards on descent.
          const k=ease(a),bell=sin(PI*a);
          const y=mix(lower.Y,base.Y,ease(a/.175))+(upper.Y-base.Y)*ease((a-.25)/.278);
          const width=.023*f.s*facing*bell;
          target={X:mix(lower.X,upper.X,k)+width*cos(headingAt),
            Z:mix(lower.Z,upper.Z,k)+width*sin(headingAt),
            Y:y+.085*bell*bell,A:lower.A+wrap(upper.A-lower.A)*k};
          tilt=bell*(facing>0?.29*cos(PI*a):-.21*cos(PI*a));
          down=false;
          if(rest){
            // Lay the free boot alongside its partner while paused. On
            // resuming, lift it before blending back onto the moving arc.
            const hold=st.hold<i?lower:st.hold>i?upper:base;
            const remaining=delta<0?st.heldAt-.036:.964-st.heldAt;
            const k=rest*(moving?1-ease(abs(u-st.heldAt)/max(.001,remaining)):1);
            const vertical=target.Y-hold.Y;
            const follow=vertical>0?ease((k-.59)/.41):ease(k/.41);
            const vy=mix(k,follow,ease(abs(vertical)/rise));
            target.X=mix(target.X,hold.X,k);target.Z=mix(target.Z,hold.Z,k);
            target.Y=mix(target.Y,hold.Y,vy)+.055*sin(PI*k);
            target.A+=wrap(hold.A-target.A)*k;tilt*=1-k;
            if(k===1){target=hold;down=true;}
          }
        }
      }
      // A pause or a sideways move may shorten the swing. Check the lip in
      // each slab's own frame so a boot returning to rest clears it too.
      if(!down&&!waiting){
        for(let j=i;j<=i+1&&j<count;j++){
          const slab=slabs[j],dx=target.X-slab.x,dz=target.Z-slab.z;
          const back=dz*cos(slab.yaw)-dx*sin(slab.yaw);
          const reach=facing>0?.608:.499;
          if(back<reach)target.Y=max(target.Y,slab.y-rise*(1-ease((reach-back)/.072)));
        }
      }
      // Store world contacts, then transform into the traveler's local frame.
      // No camera motion, slight change of tangent or body bob moves a sole.
      if(!down||!f.support||target.index!==f.index||abs(side-f.side)>.65){
        f.X=target.X;f.Y=target.Y;f.Z=target.Z;f.A=target.A;
        f.index=target.index;f.side=side+st.lead;
      }
      const x=f.X-p.x,z=f.Z-p.z;
      f.x=x*c+z*v;f.z=z*c-x*v;f.y=f.Y+hop-p.y;
      f.yaw=wrap(f.A-p.yaw);f.tilt=tilt;f.support=down&&!hop;
    }
    if(st.transfer?.t>=1)st.transfer=null;
    // Smooth the steep rise in the root path at the leading edge. Transfer
    // weight to the planted leg before lifting the opposite knee.
    const heave=walk*rise-(p.y-hop)-.07+.034*sin(PI*u)**2;
    st.sway=smooth(st.sway,support*.031*sin(PI*u)*st.walk,26);
    let settle=-.04;
    if(rest&&st.hold<i){
      // When stopping over two levels, settle toward the lower heel
      // instead of stretching the back knee while the higher leg bends.
      const low=anchor(i-1,-support);
      const span=hypot(low.X-p.x,low.Z-p.z);
      settle=min(settle,low.Y-p.y+hop+Math.sqrt(max(.4,.898**2-span**2))-.874);
    }
    st.heave=mix(heave,settle,rest);
    st.level=walk;st.side=side;st.yaw=p.yaw;
    return st;
  }
  function locate(s,b){
    if(mode==='steps'||(mode==='return'&&walk<=count)){
      const offset=s+side*.24;
      if(mode==='return')b=-b;
      const q=at(clamp(walk-b/run,0,count+11),offset);
      if(mode==='return')q.yaw+=PI;
      return q;
    }
    const c=cos(p.yaw),v=sin(p.yaw);
    if(p.flying){s*=1.78;b+=.31;}
    let x=p.x+s*c-b*v,z=p.z+s*v+b*c;
    if(mode==='crown'||mode==='return'){
      const r=hypot(x,z-center);
      if(r>5.98){x*=5.98/r;z=center+(z-center)*5.98/r;}
      return {x,y:roof,z,yaw:p.yaw};
    }
    if(env.blocked(x,z,.23,p.y)){x=p.x+s*c*.55;z=p.z+s*v*.55;}
    const y=p.flying?p.y:env.height(x,z);
    return {x,y,z,yaw:p.yaw};
  }
  // Ribbons of frost arc out of the growing edge. Each curl lays down
  // a shower of stars which settles back onto the lip of the new stairs.
  function unfurl(g,cam,t){
    const fade=ease((grow-1)*.25)*ease((count+5.5-grow)*.2);
    const base=at(grow-3.2);
    const frame=g.local(base.x,max(.32,(grow-3.2)*rise),base.z,base.yaw,fade);
    const aqua=[104,249,255],pearl=[255,255,209],pink=[218,154,255];
    for(const s of [-1,1]){
      const phase=t*1.84+s*1.87;
      function curl(v,j){
        const a=.56+v*PI*1.33+.11*j+.2*sin(phase);
        const d=sin(v*PI);
        const r=1.24+.42*d+.14*j;
        const x=s*(2.01+r*sin(a)-.91*v);
        const y=.1+.58*v+1.73*d*(.78+.18*sin(phase))+.24*j*d-.17*sin(a);
        const z=1.04-3.72*v+d*(.31*cos(phase+j)-.34*j);
        return [x,y,z];
      }
      for(let j=0;j<2;j++){
        let prev;
        for(let i=0;i<=32;i++){
          const v=i/32;
          const [x,y,z]=curl(v,j),a=sin(PI*v);
          const width=a*(j?.009:.024)*(.71+.29*cos(20*v-3.78*t));
          const X=frame.p(x,y+width,z-width),Y=frame.p(x,y-width,z+width);
          const c=j?pink:aqua;
          if(prev){
            g.sink.add(prev[0],prev[1],X,pearl,c,c,13);
            g.sink.add(X,Y,prev[1],c,pearl,c,13);
          }
          if(i%6===2)frame.glow(x,y,z,j?'#d08aff':'#44ebff',a*(j?.43:.66));
          prev=[X,Y];
        }
      }
      for(let i=0;i<88;i++){
        const k=i*2.39996,b=(i*.618034+t*(.25+.16*sin(k)))%1;
        const [x,y,z]=curl(b,0);
        const amount=sin(b*PI),wind=.15+amount*.48;
        const dx=x+wind*cos(k*8.61+t),dy=y+wind*sin(k*7.72+t)+.24*cos(phase+3*k);
        const dz=z+wind*cos(k+t*.53);
        const r=amount*(.011+.018*(1+sin(k*4.33+t*4.6)));
        const st=frame.local(dx,dy,dz,cam.yaw-base.yaw,r);
        st.quad([0,1.8,0],[-.54,0,0],[0,-1.8,0],[.54,0,0],i%3?'!b6fbff':'!ffe989');
        if(i%4===0){
          st.quad([1.33,0,0],[0,.25,0],[-1.33,0,0],[0,-.25,0],'!fffdc3');
          frame.glow(dx,dy,dz,i%3?'#9cfaff':'#ffbd53',r*11);
        }
      }
    }
  }
  function draw(g,cam,t){
    if(!here()&&mode!=='return'&&!echo)return;
    const crest=echo?echo.grow:grow;
    const end=min(count,Math.ceil(crest));
    const fade=echo?ease((echo.time-2.5)/5.5):0;
    let prev;
    for(let i=0;i<end;i++){
      const a=slabs[i],u=clamp((crest-i)/5.4)*clamp((i-fade*(end+6)+6)/6);
      if(u<.001)continue;
      const incoming=1-clamp(abs(walk-i-.5)/3.4);
      const flash=clamp(1-abs(grow-i-4.6)/3.2);
      const frame=g.local(a.x,a.y,a.z,a.yaw);
      drawTread(frame,i,t,u,max(incoming,flash));
      // Both luminous rails are continuous, even around the bends.
      if(prev&&u>.56)for(const s of [-1,1]){
        const r=s*2.72;
        const k=ease((u-.56)/.44);
        const A=prev.p(r,-.088,0),B=frame.p(r,-.088,0);
        g.beam(A,B,.041*k,.041*k,'!abf9ff',4,false);
        if(i%2===0&&flash>.04)g.glow(...B,'#86e7ff',flash*.93);
      }
      prev=frame;
    }
    if(!echo&&!calm&&grow>1&&grow<count+5.5)unfurl(g,cam,t);
    const extent=echo?echo.tower*(1-ease((fade-.66)/.34)):tower;
    if(extent>0)drawCrown(g.local(0,roof,center),t,extent);
  }
  return {toggle,step,treadPose,cancel,draw,locate,manual:()=>{direct=false;},
    get mode(){return mode;},get auto(){return auto;},
    get onIce(){return here()||mode==='return';},
    get level(){return walk;},get growth(){return grow;},
    get sparkle(){return here()||mode==='return'?ease(age*.6):0;},
    get saved(){return mode==='walk'?null:source;},
    eyeTilt(tilt){
      if(!mode||mode==='walk'||mode==='crown'||rig.distance<2.15)return tilt;
      // From the uphill side, lift the lens clear of the next riser.
      const uphill=ease((-cos(rig.yaw-heading())+.24)*.89);
      return max(tilt,-.21+.77*uphill);
    },
    get correction(){return walk>0&&walk<count?min(count,walk+.13)*rise-p.y+hop:0;}
  };
};
