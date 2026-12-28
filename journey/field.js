// Every resident has its own home range. Encounters happen in the 3D world.
window.createField=function(env,ctrl,notify,rehearsal) {
  'use strict';
  const {p,skyway}=ctrl,{sin,cos,atan2,PI,abs,min,max,hypot,random,floor}=Math;
  const species=[
    ['雪铃狐','村口的雪地','在铃风镇等你出发的小狐狸。它的铃声会引来星光。','#7bddee'],
    ['桃绒兔','村北花圃、桃花亭','爱在花丛里捉迷藏。总会把最甜的果子留给朋友。','#ff96af'],
    ['芽团团','小镇北面、风车草原','脑袋上长着嫩芽，跑起步来像草地上的一阵风。','#a3da76'],
    ['浪花獭','星镜湖的两岸','擅长顺着水波找路，过湖的时候会游到你前面。','#6fc4fc'],
    ['焰羽雀','西边的雪风磨坊','在风车翼下练习飞行。展开翅膀时像一抹晚霞。','#ff9969'],
    ['眠月蛾','桃花亭、月环遗迹','听到古老的钟声才肯停下，身上沾着淡紫色的星尘。','#d8b0ff'],
    ['霜角鹿','霜松岭、城堡侧院','像雪地里的金色灯塔，曾为迷路的旅人指引方向。','#ffd473'],
    ['星夜龙','静夜峰','听到风车、花亭和遗迹的三声回响，便会从星空降落。','#828fff']
  ].map(([name,habitat,bio,color],id)=>({id,name,habitat,bio,color}));
  const sites=[
    ['castle','星霜城',0,-66],['town','铃风镇',0,60],['peach','桃花亭',74,-2],
    ['mill','雪风磨坊',-83,26],['moon','月环遗迹',62,75],['lake','星镜湖',0,-18],
    ['ridge','霜松岭',-78,-69],['summit','静夜峰',84,-92],
    ['garden','白桦湾',env.garden.x,env.garden.z]
  ].map(([id,name,x,z])=>({id,name,x,z}));
  const fixed=[
    ['npc','旅人阿栎',-7.2,35.6,1,'你看，北边的花丛动了一下！走近野生精灵，跟着它唱三音小调，就能和它成为朋友。'],
    ['npc','邮差茉莉',12.2,58,2,'我把给小张的信放在屋里的书桌上了。风雪大的时候，记得带一只精灵作伴。'],
    ['npc','飞行员洛克',-79.4,32,3,'我见过一条背着星星的小龙。风车、桃花亭、月环遗迹各有一枚星铃，三枚都敲响，它就会在静夜峰等你。'],
    ['npc','守灯人',-4.8,-58,1,'这里是星霜城。穿过水晶吊灯，走到尽头的冰心祭台，那里能把你的心愿送上夜空。'],
    ['gift','圣诞树',-5.45,22.55,0],
    ['gift','风车礼盒',-88.6,25,1],['gift','桃花礼盒',77,4.8,2],['gift','月环礼盒',58.7,80.1,3],
    ['letter','给小张的信',21.6,58],['letter','树下的礼物',0,63.4],
    ['wish','冰心祭台',0,-78.1],
    ['chime','风之铃',-83,31.4,0],['chime','花之铃',74,-2,1],['chime','月之铃',62,75,2]
  ].map(([type,name,x,z,id,words])=>({type,name,x,z,id,words,y:env.height(x,z)}));
  const key='aurora.pals.journey.1';
  let saved={};
  if(!rehearsal)try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const friends=new Set([0]),bells=new Set(),presents=new Set();
  if(Array.isArray(saved.presents))for(const n of saved.presents)if([0,1,2,3].includes(n))presents.add(n);
  const trails=createTrails(env);
  const wings=createMoonWings(env);
  if(Array.isArray(saved.friends))for(const n of saved.friends)if(Number.isInteger(n)&&species[n])friends.add(n);
  if(Array.isArray(saved.bells))for(const n of saved.bells)if([0,1,2].includes(n))bells.add(n);
  const state={ally:friends.has(saved.ally)?saved.ally:0,fruit:Number.isInteger(saved.fruit)?min(99,max(saved.fruit,0)):3,
    friends,bells,presents,starlit:presents.has(0)&&saved.starlit!==false,near:null,focus:null,tracked:null,unsaved:false};
  if(Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&abs(saved.x)<130&&saved.z<124&&saved.z>-136){
    if(ctrl.place(saved.x,saved.z)&&Number.isFinite(saved.yaw))ctrl.rig.yaw=p.yaw=saved.yaw;
  }
  else if(typeof document!=='undefined'){
    const {x,z,yaw}=env.garden;
    if(ctrl.place(x,z))ctrl.rig.yaw=p.yaw=yaw;
  }
  // Keep a cooldown across reloads but never trust a timestamp beyond one cycle.
  const remaining=(list,i,limit)=>min(limit,max(0,((Number(list?.[i])||0)-Date.now())/1000));
  const expiry=a=>a.sleep>0?Math.round(Date.now()+1000*a.sleep):0;
  function save(){
    if(rehearsal||ctrl.rig.lakeVisit)return;
    try{localStorage.setItem(key,JSON.stringify({ally:state.ally,fruit:state.fruit,friends:[...friends],bells:[...bells],
      presents:[...presents],starlit:state.starlit,picked:fruit.map(expiry),resting:wildlife.map(expiry),
      x:skyway.saved?.x??p.x,z:skyway.saved?.z??p.z,yaw:skyway.saved?.yaw??ctrl.rig.explorationYaw??ctrl.rig.yaw}));}
    catch{
      if(!state.unsaved)notify('浏览器禁止存档，进度仅在本页有效');
      state.unsaved=true;
    }
  }
  const dist=a=>hypot(a.x-p.x,a.z-p.z);
  const shortest=a=>atan2(sin(a),cos(a));
  const face=(a,b)=>atan2(b.x-a.x,a.z-b.z);
  const can=(x,z,r=.38)=>!env.blocked(x,z,r,env.height(x,z));
  function safe(x,z){
    if(can(x,z))return [x,z];
    for(let r=1;r<=10;r++)for(let n=0;n<16;n++){
      const a=n*PI/8,X=x+sin(a)*r,Z=z+cos(a)*r;
      if(can(X,Z))return [X,Z];
    }
    return [0,37];
  }
  // A few predictable habitats make even rare species discoverable with a hint.
  const homes=[
    [1,2.47,32.9],[2,-2.34,29.8],[1,-10,41],[0,5.8,55],[2,2.6,70],
    [0,-8.8,-37],[2,5.5,12],[3,5.5,-9],[3,-8.5,-23],[3,6,-25],[3,-35,-18],[3,-24,-31],[3,-42,-19],
    [4,-78,28],[4,-93,32],[4,-52,22],[2,-35,29],[2,-62,-8],[4,-102,-21],
    [1,64,6],[1,83,6],[5,68,-4],[5,62,70],[1,32,91],[5,83,84],
    [6,-76,-68],[6,-87,-72],[6,-21,-65],[6,21,-65],[0,11,-40],[0,6,-64],
    [6,52,-50],[5,85,-51],[5,32,27],[0,-65,67],[2,58,46],[2,-94,92],
    [4,49,105],[1,12,105],[6,-39,-102],[6,41,-109],[0,-4,-108],[5,109,13],[7,84,-92]
  ];
  let seed=3612;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const wildlife=homes.map(([id,x,z],i)=>{
    [x,z]=safe(x,z);
    return {type:'wild',id,name:species[id].name,x,z,y:env.height(x,z),hx:x,hz:z,angle:i===0?-2.82:2.8,move:0,
      paused:i<2?3+i:2*rnd(),roam:0,time:rnd()*10,sleep:remaining(saved.resting,i,45),range:i<2?1.2:id===7?2.5:4.35};
  });
  function recruit(a){
    if(!wildlife.includes(a)||!unlocked(a.id))return;
    friends.add(a.id);a.sleep=45;state.near=nearby();save();
  }
  const fruit=[];
  for(const [x,z] of [[-2.83,23],[3.4,16],[5,44],[-4.6,56],[-20,35],[-57,26],[-84,33],[-69,-37],[-65,-65],[-12,-41],
    [5.9,-48],[34,-45],[48,-1],[75,11],[58,73],[25,92],[76,-89],[12,62],[-9,67],[13,15],[-10,2],[34,44]]){
    const [a,b]=safe(x,z);fruit.push({x:a,z:b,y:env.height(a,b),sleep:remaining(saved.picked,fruit.length,75)});
  }
  const buddy={x:p.x-cos(p.yaw)*1.29,z:p.z-sin(p.yaw)*1.29-.32,y:p.y,angle:p.yaw,move:0};
  function unlocked(n){return n!==7||bells.size===3;}
  function walk(a,dt){
    const d=dist(a),look=d<4.1||a===state.focus;
    let moving=false,desired=a.angle;
    if(look)desired=face(a,p);
    else{
      a.paused-=dt;a.roam-=dt;
      if(a.paused<=0&&a.roam<=0){
        const angle=rnd()*PI*2,r=rnd()*a.range;
        a.tx=a.hx+cos(angle)*r;a.tz=a.hz+sin(angle)*r;
        a.roam=1.2+rnd()*3;a.paused=a.roam+1+4*rnd();
      }
      if(a.roam>0&&hypot(a.x-a.tx,a.z-a.tz)>.14) {
        desired=atan2(a.tx-a.x,a.z-a.tz);
        const x=a.x+sin(desired)*dt*.84,z=a.z-cos(desired)*dt*.84;
        if(can(x,z)&&abs(env.height(x,z)-a.y)<.6){a.x=x;a.z=z;a.y=env.height(x,z);moving=true;}
        else a.roam=0;
      }
    }
    a.angle+=shortest(desired-a.angle)*min(1,dt*5.5);
    a.move+=(Number(moving)-a.move)*min(1,dt*9);
  }
  // Keep a loose formation. Each companion has its own turning radius and
  // cadence, and picks an open place to stand in narrow alleys or corners.
  const stag={},sprite={},party=p.party=[stag,sprite,buddy];
  const gait={phase:0,move:0};
  const partyOrder=[buddy,stag,sprite];
  const turns=[0,.49,-.49,.98,-.98,1.47,-1.47,1.96,-1.96,2.45,-2.45,2.94];
  function floorAt(x,z){
    const h=env.height(x,z);
    return p.flying||p.grounded&&p.y>env.height(p.x,p.z)+.9?max(h,p.y+.09):h;
  }
  function openPath(x,z,X,Z,r){
    const d=hypot(X-x,Z-z);
    const n=Math.ceil(d/.33);
    for(let i=1;i<=n;i++){
      const u=i/n,a=x+(X-x)*u,b=z+(Z-z)*u;
      if(env.blocked(a,b,r,floorAt(a,b)))return false;
    }
    return true;
  }
  function choose(q,i,side,back){
    const radius=q===stag?.61:.44;
    let best=null,score=Infinity;
    for(let pass=0;pass<2;pass++){
      for(const turn of turns){
        // If the preferred spot is inside masonry, fold the formation
        // toward the open side. Hysteresis avoids flicker at doorposts.
        const a=p.yaw+turn,c=cos(a),s=sin(a),k=pass?.69:1;
        const x=p.x+(side*c-back*s)*k,z=p.z+(side*s+back*c)*k;
        const y=floorAt(x,z);
        if(env.blocked(x,z,radius,y)||!openPath(p.x,p.z,x,z,.24))continue;
        let cost=abs(turn)+pass*.83+.2*abs(turn-(q.turn||0));
        for(let j=0;j<i;j++){
          const b=partyOrder[j];
          cost+=5*max(0,1.03-hypot(x-b.x,z-b.z));
        }
        if(cost<score){score=cost;best={x,z,y,turn};}
        if(!cost||score<abs(turn)-.25)break;
      }
      if(score<2)break;
    }
    return best;
  }
  function follow(dt){
    if(skyway.onIce){
      const poses=[skyway.locate(1.56,-.84),skyway.locate(-1.83,-.52),skyway.locate(-.97,1.16)];
      for(let i=0;i<3;i++){
        const q=party[i],a=poses[i];
        q.x=a.x;q.z=a.z;q.y=a.y;q.yaw=q.angle=a.yaw;q.move=p.move;q.turn=0;q.visible=true;
        q.distance=(q.distance||0)+dt*p.speed;q.speed=p.speed;
      }
      buddy.y+=.03;gait.phase=p.phase;gait.move=p.move;
      return;
    }
    // In a tracking shot, compensate for the fox's response time so its
    // head remains just ahead of the hem even as the traveller accelerates.
    const ahead=ctrl.rig.tracking&&!p.flying?.122*min(5,p.steps?.speed||p.speed):0;
    const out=state.ally===3&&env.lake(p.x,p.z)?1.45:.32+ahead;
    let travel=0;
    for(let i=0;i<3;i++){
      const q=partyOrder[i];
      const side=i===0?-1.29:i===1?1.56:-1.83;
      const back=i===0?-out:i===1?-.84:-.52;
      const goal=choose(q,i,side*(p.flying?1.78:1),back+(p.flying?.31:0));
      q.visible=!!goal;
      const a=goal||{x:p.x,y:p.y,z:p.z,turn:0};
      q.turn=a.turn;
      const dx=a.x-q.x,dz=a.z-q.z,d=hypot(dx,dz);
      // Settle immediately on load or after using the village return.
      if(!Number.isFinite(d)||d>7||!dt||q.yaw==null||env.blocked(q.x,q.z,.30,floorAt(q.x,q.z))){
        q.x=a.x;q.z=a.z;q.y=a.y;q.yaw=q.angle=p.yaw;q.move=0;q.distance=0;q.speed=0;
        continue;
      }
      const k=1-Math.exp(-dt*(i===0?5.8:i===1?7:4.8));
      let x=q.x+dx*k,z=q.z+dz*k;
      // On a hairpin turn steer round the avatar instead of crossing
      // through the skirt, then test the entire move against thin rails.
      const r=hypot(x-p.x,z-p.z);
      if(r<.85){
        const u=r>.01?(x-p.x)/r:cos(p.yaw),v=r>.01?(z-p.z)/r:sin(p.yaw);
        x=p.x+.85*u;z=p.z+.85*v;
      }
      if(!openPath(q.x,q.z,x,z,.31)){
        if(openPath(q.x,q.z,p.x,p.z,.31)&&dist(q)>.88){
          x=q.x+(p.x-q.x)*k;z=q.z+(p.z-q.z)*k;
        }else if(d>2.6){
          x=a.x;z=a.z;
        }else{x=q.x;z=q.z;}
      }
      const moved=hypot(x-q.x,z-q.z);
      const stepSpeed=moved/dt;
      const direction=stepSpeed>.12&&d>.02?atan2(x-q.x,q.z-z):p.yaw+(i===0?.16:0);
      q.distance=(q.distance||0)+min(moved,dt*10);
      q.speed=((q.speed||0)-min(10,stepSpeed))*Math.exp(-dt*13)+min(10,stepSpeed);
      if(q.speed<.006)q.speed=0;
      q.yaw+=shortest(direction-q.yaw)*(1-Math.exp(-dt*7.4));
      q.angle=q.yaw;
      q.x=x;q.z=z;
      const y=floorAt(x,z);
      q.y=max(y,q.y+(y-q.y)*(1-Math.exp(-dt*17)));
      q.move+=(min(1,moved/dt*.44)-q.move)*(1-Math.exp(-dt*11));
      if(i===1)travel=min(moved,dt*11);
    }
    gait.phase+=travel*2.92;
    gait.move=stag.move;
  }
  // The deer samples the terrain at each hoof, in its own delayed frame.
  function placeCompanion(s,b){
    if(s<0)return sprite;
    if(s===1.56&&b===-.84)return stag;
    if(skyway.onIce)return skyway.locate(s,b);
    const c=cos(stag.yaw),v=sin(stag.yaw);
    const x=stag.x+c*(s-1.56)-v*(b+.84),z=stag.z+v*(s-1.56)+c*(b+.84);
    return {y:floorAt(x,z)};
  }
  follow(0);
  function nearby(){
    let nearest=null,best=3.25;
    for(const list of [fixed,wildlife])for(const a of list){
      if(a.type==='wild'&&(!unlocked(a.id)||a.sleep>0))continue;
      const d=hypot(p.x-a.x,p.y-a.y,p.z-a.z);
      const score=d+(a.type==='wild'&&friends.has(a.id)?.35:0);
      if(score<best){best=score;nearest=a;}
    }
    return nearest;
  }
  function unwrap(a) {
    if(a.type!=='gift'||presents.has(a.id))return 0;
    presents.add(a.id);
    if(!a.id)state.starlit=true;
    const amount=min(99-state.fruit,a.id?2:5);
    state.fruit+=amount;save();return amount;
  }
  function tick(dt,t){
    trails.tick(p,dt);
    wings.tick(p,dt,t);
    follow(dt);
    if(ctrl.rig.lakeVisit){state.near=null;return;}
    for(const a of wildlife){
      if(a.sleep>0){a.sleep-=dt;continue;}
      if(dist(a)<36&&unlocked(a.id))walk(a,dt);
    }
    for(const a of fruit) {
      if(a.sleep>0){a.sleep-=dt;continue;}
      if(dist(a)<1.38&&abs(a.y-p.y)<2&&state.fruit<99){
        a.sleep=75;state.fruit++;winterMusic.chime(3);notify('拾到星莓  +1');save();
      }
    }
    state.near=skyway.mode?null:nearby();
  }
  const shadow=trails.shadow;
  function drawResident(g,cam,t,a,yaw,detail){
    if(!cam.focus)shadow(g,a.x,a.z,a.y,.52);
    drawTraveler(g.local(a.x,a.y+.003,a.z,yaw),0,0,t+a.x,a.id,false,0,{detail});
  }
  function draw(g,cam,t){
    // Reverse shot from the traveller's point of view. Keep the resident
    // breathing and blinking without putting the party in front of the lens.
    if(cam.speaker){
      drawResident(g,cam,t,cam.speaker,cam.faceYaw,true);
      return;
    }
    skyway.draw(g,cam,t);
    trails.draw(g,cam);
    // Guard the line from the lens to the traveller. A pet halfway down
    // that line can fill the view even when it's metres from the camera.
    const ax=p.x-cam.x,ay=p.y+1.19-cam.y,az=p.z-cam.z;
    const length=ax*ax+ay*ay+az*az;
    for(const q of party){
      const x=q.x-cam.x,y=q.y+(q===sprite?1.12:q===stag?.93:.55)-cam.y,z=q.z-cam.z;
      const depth=(x*ax+y*ay+z*az)/max(.01,length);
      const d=hypot(x-depth*ax,y-depth*ay,z-depth*az);
      const clear=min(1,max(0,(d-.62)/.59))+min(1,max(0,(depth-.79)/.16));
      q.view=q.visible===false?0:depth<0?1:min(1,clear);
    }
    // Keep the walking composition to the traveler and one chosen companion.
    // The guardians appear when guiding the party along the ice stair.
    if(skyway.mode)drawSnowPair(g,gait,cam,t,.82,placeCompanion);
    else {stag.view=0;sprite.view=0;}
    if(state.starlit){
      wings.draw(g,cam,t);
      drawSleigh(g,t);
      drawWishes(g,cam,t);
    }
    if(state.starlit){
      // A companion light, deliberately offset from the shoulder and fox.
      const x=p.x+.58*cos(p.yaw)+.072*sin(t*1.46),z=p.z+.58*sin(p.yaw)+.12;
      const y=p.y+1.52+.105*cos(t*2.37);
      const star=g.local(x,y,z,cam.yaw+.34*sin(t*1.83));
      for(let i=0;i<8;i++){
        const point=j=>[cos(j*PI/4)*(j%2?.044:.103),sin(j*PI/4)*(j%2?.044:.127),0];
        star.tri(point(i),point(i+1),[0,0,.054],i%2?'!fffab4':'!ffbd36');
      }
      star.glow(0,0,0,'#ffd353',.57);
      for(let i=0;i<5;i++){
        let u=(t*.79+i/5)%1;
        star.ell(.105*sin(i*4+t),-.29*u,.12*cos(i*2+t),.012,.019,.012,'!ffef8b',4,2);
      }
    }
    const sy=sin(cam.yaw),cy=cos(cam.yaw),sp=sin(cam.pitch),cp=cos(cam.pitch);
    const ahead=a=>((a.x-cam.x)*sy-(a.z-cam.z)*cy)*cp+(a.y-cam.y)*sp>-.45;
    if(hypot(cam.x-p.x,cam.z-p.z,cam.y-p.y-1)>.94){
      if(!cam.focus)shadow(g,p.x,p.z,p.y,.42,cam.balance===1);
      const hero=g.local(p.x,p.y+.003,p.z,p.yaw+(cam.portraitTurn||0));
      drawTraveler(hero,p.phase,p.grounded?p.move:p.flying?.15:.56,t,0,p.flying,skyway.sparkle,
        {lean:p.lean,bank:p.bank,land:p.land,steps:p.steps,acting:p.acting,motion:p.motion,camera:cam,flight:p.flying,grounded:p.grounded,detail:hypot(ax,az,ay+.31)<3.9});
      const deploy=p.motion?.deploy??(p.flying?1:0);
      if(deploy>0)drawGlider(hero,t,deploy);
    }
    const b=buddy;
    const cut=a=>cam.macro>.15&&hypot(cam.x-a.x,cam.y-a.y-1,cam.z-a.z)<1.13;
    if(ahead(b)&&!cut(b)&&b.view>.008){
      if(!cam.focus)shadow(g,b.x,b.z,b.y,.48);
      drawSpirit(g.local(b.x,b.y+.024,b.z,b.angle,b.view*.69),state.ally,t,b.move,true,b);
    }
    for(const a of wildlife){
      const d=dist(a);
      if(d>(a.id===7?42:22)||!ahead(a)||cut(a)||a.sleep>0||!unlocked(a.id))continue;
      if(!cam.focus)shadow(g,a.x,a.z,a.y,.43);
      drawSpirit(g.local(a.x,a.y+.05,a.z,a.angle,a.id===7?1.18:.68),a.id,t+a.time,a.move,d<13);
    }
    for(const a of fixed) {
      if(!ahead(a)||cut(a)||dist(a)>52)continue;
      const d=dist(a);
      if(a.type==='gift'&&a.id>0){
        holidayParcel(g.local(a.x,a.y+.042,a.z,.14*sin(a.x),.91),a.id);
        if(!presents.has(a.id)){
          const y=a.y+1.25+.117*sin(t*1.75);
          g.ell(a.x,y,a.z,.069,.144,.069,'!fff08c',4,2);g.glow(a.x,y,a.z,'#ffd74a',.72);
        }
      }
      if(a.type==='npc')drawResident(g,cam,t,a,d<6?face(a,p):a.x>0?-1.2:1.1,d<9);
      if(a.type==='chime'){
        const y=a.y+1.4+sin(t*2.3+a.id)*.085,col=bells.has(a.id)?'#92f6fe':'#ffce45';
        g.tube(a.x,y,a.z,.37,.18,.47,col,10);g.tube(a.x,y-.04,a.z,.4,.4,.075,'#ff9433',10);
        g.ell(a.x,y-.1,a.z,.12,.13,.12,'#fff09a');
        g.ell(a.x,y+.47,a.z,.14,.14,.14,'#f99641');
        g.glow(a.x,y+.28,a.z,col,1.17);
      }
    }
    for(const a of fruit){
      if(dist(a)>28||!ahead(a)||a.sleep>0)continue;
      const y=a.y+.19+.025*sin(1.9*t+a.x);
      g.ell(a.x,y,a.z,.122,.13,.12,'#b43742',8,5);
      g.ell(a.x-.039,y+.066,a.z+.091,.027,.022,.026,'#ffd4ba',5,3);
      g.ell(a.x+.069,y+.121,a.z,.093,.024,.048,'#55745b',6,3);
      g.ell(a.x-.063,y+.134,a.z-.023,.071,.023,.044,'#77926a',6,3);
      if(dist(a)<6)g.glow(a.x,y,a.z,'#ffce77',.32);
    }
  }
  function region(){
    if(skyway.onIce)return skyway.mode==='crown'?'星月台':'月光冰阶';
    const {x,z}=p;
    if(abs(x)<37&&z<-45&&z>-103)return '星霜城';
    if(z>23&&z<81&&abs(x)<38)return '铃风镇';
    if(env.garden.distance(x,z)<7.5)return '白桦湾';
    if(lakeArea())return '星镜湖';
    if(z<-33)return x>46?'静夜峰':x<-42?'霜松岭':'冰晶原野';
    if(x< -38)return '风车草原';
    if(x>39)return z>44?'月环遗迹':'桃花谷';
    return z>80?'萤火花田':'星露小径';
  }
  function lakeArea(){return env.lake(p.x,p.z);}
  const visible=()=>wildlife.filter(a=>a.sleep<=0&&unlocked(a.id));
  function find(id){return visible().filter(a=>a.id===id).sort((a,b)=>dist(a)-dist(b))[0];}
  return {bloom:()=>trails.bloom(p),state,sites,species,fixed,visible,find,recruit,unwrap,save,draw,tick,region,dist,unlocked,buddy};
};
