(() => {
  'use strict';
  const $=id=>document.getElementById(id),body=document.body,stage=$('stage'),panel=$('panel');
  const {sin,cos,atan2,PI,hypot,min,max,abs,round,floor,random}=Math;
  const clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const touch=matchMedia('(pointer: coarse)').matches;
  let timeout;
  function notify(text,duration=2000) {
    clearTimeout(timeout);$('notice').textContent=text;
    timeout=setTimeout(()=>{$('notice').textContent='';},duration);
  }
  const env=buildValley(),ctrl=createTravelerControl(env),{p,rig}=ctrl;
  const field=createField(env,ctrl,notify),{sites,species,state,fixed}=field;
  const atlas=makeAtlas(env,sites),live=artist(),sky=$('sky'),fx=$('effects'),ctx=fx.getContext('2d');
  let world=$('world'),view,cam,oldSky,gameTime=0,lastSave=0,lastChart=-1;
  let musicOn=false,audio=null,tracking=null,selected=0,burstAt=-99,meeting=null;
  const keys=new Set(),pointers=new Map(),joy={forward:0,right:0,sprint:false},actions={};
  const held=id=>Number(keys.has(id));
  const buttons=(target,label,fn,cl='')=>{
    const b=document.createElement('button');b.textContent=label;b.type='button';b.className=cl;b.onclick=fn;$(target).append(b);return b;
  };
  const heads=new Map();
  function head(id){
    if(heads.has(id))return heads.get(id);
    const cv=document.createElement('canvas');cv.width=cv.height=156;
    const art=artist(),npc=id<0;
    if(npc)drawTraveler(art,0,0,0,-id);
    else drawSpirit(art.local(0,0,0,-.16),id,0,0,true);
    adventureRenderer(cv,true).draw({x:0,y:npc?1.56:1.07,z:-2.7,yaw:PI,pitch:npc?-.118:-.16,focal:cv.height*(npc?2.02:1.61)},[art.build()]);
    const url=cv.toDataURL();heads.set(id,url);return url;
  }
  function refresh(){
    $('avatar').src=head(state.ally);$('friend').textContent=species[state.ally].name;
    $('amount').textContent=state.fruit;
    $('total').textContent=state.friends.size+'/8';
    $('progress').textContent='星铃 '+state.bells.size+' / 3';
    body.classList.toggle('flying',p.flying);
    $('flight').setAttribute('aria-pressed',String(p.flying));
    const hints=p.flying?['WASD 移动','空格/C 升降','F 着陆','M 地图']:['WASD 移动','拖动 环视','空格 跳跃','E 互动','M 地图'];
    $('hint').innerHTML=hints.map(s=>'<span><kbd>'+s.split(' ')[0]+'</kbd>'+s.split(' ')[1]+'</span>').join('');
    if(state.unsaved)$('storage').textContent='浏览器禁止了本地保存。关闭页面后，本次进度将丢失。';
  }
  function release(){
    pointers.clear();keys.clear();resetJoy();actions.up=actions.down=false;
  }
  function dismiss(){
    if(panel.open)panel.close();
    $('meeting').hidden=true;body.classList.remove('meeting');
    state.focus=meeting=null;release();
  }
  function show(id,text){
    dismiss();$('title').textContent=text;
    for(const s of panel.querySelectorAll('section,form'))s.hidden=s.id!==id;
    panel.showModal();panel.scrollTop=0;
    if(id==='wish')$('wish').querySelector('input').focus();
  }
  function track(a) {
    tracking=a;dismiss();lastChart=-1;
    $('route').hidden=!a;
    if(a)notify('已标记 '+a.name+'，跟随金色指引出发');
  }
  function map(){
    atlas($('chart'),p,rig.yaw,tracking?.id&&sites.includes(tracking)?tracking.id:tracking,false,field.visible());
    $('spots').replaceChildren();
    for(const site of sites)buttons('spots',site.name,()=>track(site),tracking===site?'current':'');
    show('region','山谷地图');
  }
  $('chart').onclick=e=>{
    const r=e.target.getBoundingClientRect(),q=atlas.pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    track(sites.find(s=>hypot(s.x-q.x,s.z-q.z)<1.5)||{...q,name:'我的标记'});
  };
  const chimes=fixed.filter(a=>a.type==='chime');
  function quests(){
    $('riddles').replaceChildren();
    for(const a of chimes){
      const on=state.bells.has(a.id);
      const b=buttons('riddles','',()=>track(a));
      b.innerHTML='<b>'+(on?'✓  ':'✧  ')+a.name+'</b>　'+['雪风磨坊南侧','桃花亭中央','月环遗迹石拱下'][a.id]+'<svg><use href="#pin"/></svg>';
    }
    if(state.bells.size===3)buttons('riddles',state.friends.has(7)?'与星夜龙重逢':'去静夜峰寻找星夜龙',()=>track(field.find(7)||sites[7]),'current');
    show('bells','风中的三枚星铃');
  }
  function companion(id){
    state.ally=id;field.save();refresh();dismiss();burstAt=gameTime;
    notify(species[id].name+' 加入了你的旅途');
  }
  function inspect(id) {
    selected=id;
    const pet=species[id],known=state.friends.has(id);
    [...$('entries').children].forEach((b,i)=>b.classList.toggle('current',i===id));
    $('specName').textContent=pet.name+(id===state.ally?' · 同行中':known?' · 已结伴':' · 待相遇');
    $('bio').textContent=pet.bio;$('range').textContent='栖息地　'+pet.habitat;
    $('choice').replaceChildren();
    if(known&&id!==state.ally)buttons('choice','带它同行',()=>companion(id),'current');
    if(!field.unlocked(id))buttons('choice','寻找三枚星铃',quests);
    else buttons('choice','追踪栖息地',()=>{
      const a=field.find(id);if(a)track(a);else track(sites[7]);
    });
  }
  function journal() {
    $('entries').replaceChildren();
    for(const a of species) {
      const known=state.friends.has(a.id);
      const b=buttons('entries','',()=>inspect(a.id),known?'':'unseen');
      b.innerHTML='<img alt="" src="'+head(a.id)+'"><span>'+a.name+'</span><i>'+(state.ally===a.id?'★':known?'✓':'')+'</i>';
    }
    inspect(state.ally);show('catalog','精灵图鉴  '+state.friends.size+' / 8');
  }
  function tone(n,delay=0){
    try{
      if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;
      o.frequency.value=[523.25,659.25,783.99,1046.50][n%4];
      v.gain.setValueAtTime(.001,t);v.gain.exponentialRampToValueAtTime(.084,t+.022);
      v.gain.exponentialRampToValueAtTime(.0001,t+.78);
      o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.8);
    }catch{}
  }
  function reward(){
    burstAt=gameTime;[0,1,2,3].forEach((n,i)=>tone(n,i*.11));
  }
  function greet(a,text) {
    release();state.focus=meeting=a;$('meeting').hidden=false;body.classList.add('meeting');
    $('speaker').textContent=a.name;$('portrait').src=head(a.type==='npc'?-a.id:a.id);
    $('dialogue').textContent=text;$('actions').replaceChildren();
  }
  function befriend(a,fruit) {
    if(state.friends.has(a.id))return;
    if(fruit){
      if(!state.fruit)return;
      state.fruit--;
    }
    field.recruit(a);refresh();reward();
    greet(a,a.name+' 喜欢你，愿意加入探险队！');
    buttons('actions','一起出发',()=>companion(a.id),'current');
    buttons('actions','收入图鉴',dismiss);
  }
  const syllables=['叮','咚','铃'];
  function melody(a){
    let index=0;
    const notes=Array.from({length:a.id===7?5:3},()=>floor(random()*3));
    const prompt=(again=false)=>{
      $('dialogue').innerHTML=(again?'再来一次　':'按顺序回应　')+notes.map((v,j)=>j<index?'✓':j===index?'<em>'+syllables[v]+'</em>':syllables[v]).join('　');
    };
    greet(a,'');prompt();notes.forEach((v,i)=>tone(v,i*.28));
    syllables.forEach((label,i)=>buttons('actions',(touch?'':(i+1)+'　')+label,()=>{
      tone(i);
      if(i!==notes[index]){index=0;prompt(true);return;}
      if(++index>=notes.length)befriend(a,false);else prompt();
    }));
  }
  function encounter(a){
    if(!a)return;
    if(tracking===a)track(null);
    if(a.type==='wild'){
      if(state.friends.has(a.id)){
        greet(a,species[a.id].bio);buttons('actions','一起出发',()=>{field.recruit(a);companion(a.id);});
        buttons('actions','挥手告别',dismiss);return;
      }
      greet(a,a.name+' 走近了，好奇地望着你。');
      buttons('actions','合奏结伴',()=>melody(a));
      if(state.fruit>0)buttons('actions','分享星莓  −1',()=>befriend(a,true),'treat');
      buttons('actions','稍后再见',dismiss);return;
    }
    if(a.type==='npc'){
      greet(a,a.words);buttons('actions','再见',dismiss);
      if(a.id===3)buttons('actions','查看线索',quests);
      else buttons('actions','看看地图',map);
    }else if(a.type==='letter')show('letter','给小张');
    else if(a.type==='wish')show('wish','冰心祭台');
    else if(a.type==='chime'){
      const newBell=!state.bells.has(a.id);
      state.bells.add(a.id);field.save();refresh();reward();
      if(newBell&&state.bells.size===3){
        track(field.find(7));notify('三枚星铃同时回应，星夜龙降落在静夜峰！',4400);
      }else notify(a.name+' 响了　'+state.bells.size+' / 3');
    }
  }
  function guide(){show('guide','探索指南');}
  async function music(){
    if(musicOn){winterMusic.stop();musicOn=false;}else musicOn=await winterMusic.start();
    $('sound').setAttribute('aria-pressed',String(musicOn));notify(musicOn?'已开启山谷音乐':'已关闭山谷音乐');
  }
  function flight(){
    ctrl.fly();refresh();
    notify(p.flying?(touch?'展翼飞行 · 用箭头升降':'展翼飞行 · 空格上升，C 下降'):'已收起羽翼');
  }
  function home(){dismiss();ctrl.home();refresh();field.save();notify('回到了铃风镇');}
  $('openMap').onclick=map;$('menu').onclick=guide;$('flight').onclick=flight;
  $('quest').onclick=quests;$('journal').onclick=$('buddy').onclick=journal;$('sound').onclick=music;
  $('route').onclick=()=>track(null);$('interact').onclick=()=>encounter(state.near);
  $('home').onclick=home;$('close').onclick=$('leave').onclick=dismiss;
  $('clean').onclick=()=>{dismiss();body.classList.add('clean');};
  panel.oncancel=()=>release();
  panel.onclick=e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dismiss();
  };
  $('wish').onsubmit=e=>{
    e.preventDefault();const input=$('wish').querySelector('input'),s=input.value.trim();
    if(!s)return;input.value='';dismiss();reward();notify('✦  '+s+'  ✦',4600);
  };
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    dismiss();
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{notify('当前环境限制全屏，可在探索指南里隐藏界面');}
  };
  document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'全屏';});
  function resetJoy(){joy.id=null;joy.right=joy.forward=0;joy.sprint=false;$('stick').firstElementChild.style.transform='';}
  const stick=$('stick');
  function drag(e){
    if(joy.id!==e.pointerId)return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const m=max(32,hypot(x,y));joy.right=x/m;joy.forward=-y/m;joy.sprint=m>49;
    stick.firstElementChild.style.transform='translate('+joy.right*31+'px,'+(-joy.forward*31)+'px)';
  }
  stick.onpointerdown=e=>{e.preventDefault();joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);drag(e);};
  stick.onpointermove=drag;stick.onlostpointercapture=resetJoy;
  for(const id of ['up','down']){
    $(id).onpointerdown=e=>{e.preventDefault();$(id).setPointerCapture(e.pointerId);advance();actions[id]=true;};
    $(id).onlostpointercapture=()=>{advance();actions[id]=false;};
  }
  const commands={KeyM:map,KeyH:guide,KeyB:journal,KeyE:()=>encounter(state.near),KeyR:home,KeyF:flight,KeyN:music};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(panel.open){
      if((e.code==='KeyM'&&!$('region').hidden)||(e.code==='KeyB'&&!$('catalog').hidden)||(e.code==='KeyH'&&!$('guide').hidden))dismiss();
      return;
    }
    if(e.code==='Escape'){body.classList.remove('clean');dismiss();return;}
    if(meeting){
      if(!e.repeat&&/^Digit[123]$/.test(e.code))$('actions').children[Number(e.code.at(-1))-1]?.click();
      if(e.code==='KeyE'&&!e.repeat)dismiss();
      return;
    }
    if(!commands[e.code]&&!/^(Key[WASDC]|Shift|Arrow|Space)/.test(e.code))return;
    e.preventDefault();if(e.repeat)return;
    advance();document.activeElement?.blur();keys.add(e.code);commands[e.code]?.();
  });
  window.addEventListener('keyup',e=>{if(keys.has(e.code)){advance();keys.delete(e.code);}});
  stage.oncontextmenu=e=>e.preventDefault();
  stage.onwheel=e=>{e.preventDefault();ctrl.zoom(Math.sign(e.deltaY)*.57);};
  stage.onpointerdown=e=>{
    if(e.target.closest('button,#stick')||meeting||panel.open)return;
    if(body.classList.contains('clean')){body.classList.remove('clean');return;}
    e.preventDefault();stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,d:0});
  };
  stage.onpointermove=e=>{
    const pt=pointers.get(e.pointerId);if(!pt)return;
    const x=e.clientX,y=e.clientY;
    if(pointers.size>1){
      const b=[...pointers.values()].find(v=>v!==pt);
      ctrl.zoom((hypot(pt.x-b.x,pt.y-b.y)-hypot(x-b.x,y-b.y))*.021);
      pt.d=b.d=99;
    }else{
      const speed=e.pointerType==='touch'?3.2/min(innerWidth,innerHeight):.0053;
      ctrl.turn((x-pt.x)*speed,(y-pt.y)*speed*.74);pt.d+=abs(x-pt.x)+abs(y-pt.y);
    }
    pt.x=x;pt.y=y;
  };
  stage.onpointerup=e=>{
    const pt=pointers.get(e.pointerId);
    if(pt&&pt.d<7&&state.near)encounter(state.near);
    pointers.delete(e.pointerId);
  };
  stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
  let stamp=0;
  function blur(){release();stamp=0;field.save();}
  window.addEventListener('blur',blur);window.addEventListener('pagehide',blur);document.addEventListener('visibilitychange',blur);
  function advance(){
    const ms=performance.now();
    let left=stamp?min(.45,(ms-stamp)/1000):0;stamp=ms;
    if(panel.open||meeting||document.hidden)return;
    while(left>0){
      const dt=min(left,.075);left-=dt;gameTime+=dt;
      ctrl.turn((held('ArrowRight')-held('ArrowLeft'))*dt*1.92,(held('ArrowDown')-held('ArrowUp'))*dt*1.14);
      ctrl.step(dt,{forward:held('KeyW')-held('KeyS')+joy.forward,right:held('KeyD')-held('KeyA')+joy.right,
        jump:actions.up||keys.has('Space'),down:actions.down||keys.has('KeyC'),sprint:keys.has('ShiftLeft')||keys.has('ShiftRight')||joy.sprint,
        boost:state.ally===2?1.16:state.ally===4&&p.flying?1.27:1});
      field.tick(dt,gameTime);
    }
  }
  let focal,sw=0,sh=0,preview=false,staticChunks=[],staticGlows=[],idleAt=0;
  function resize(){
    const w=max(stage.clientWidth,2),h=max(stage.clientHeight,2),fov=54+clamp((1.1-w/h)*26,0,22);
    focal=.5*h/Math.tan(PI*fov/360);
    const scale=min(devicePixelRatio,1.65,(view.gpu?(touch?1260:2180):1030)/max(w,h));
    sw=world.width=round(w*scale);sh=world.height=round(h*scale);
    for(const c of [sky,fx]){
      const k=min(1550/max(w,h),devicePixelRatio);
      c.width=round(w*k);c.height=round(h*k);
    }
    preview=false;oldSky=null;cam=null;
  }
  function cpu(){
    const next=world.cloneNode(false);world.replaceWith(next);world=next;
    view=adventureRenderer(world,true);body.dataset.renderer='software';resize();
  }
  try{view=adventureRenderer(world);body.dataset.renderer=view.gpu?'webgl2':'software';resize();}
  catch(e){console.warn(e);cpu();}
  if(view.gpu)world.addEventListener('webglcontextlost',cpu,{once:true});
  addEventListener('resize',resize);
  const glints=new Map();
  function halo(x,y,r,col){
    if(!glints.has(col)){
      const sheet=document.createElement('canvas');sheet.width=sheet.height=80;
      const c=sheet.getContext('2d'),gradient=c.createRadialGradient(40,40,0,40,40,40);
      gradient.addColorStop(0,col+'da');gradient.addColorStop(.28,col+'73');gradient.addColorStop(.64,col+'25');gradient.addColorStop(1,col+'00');
      c.fillStyle=gradient;c.fillRect(0,0,80,80);glints.set(col,sheet);
    }
    ctx.drawImage(glints.get(col),x-r,y-r,2*r,2*r);
  }
  const flakes=Array.from({length:matchMedia('(prefers-reduced-motion: reduce)').matches?28:136},()=>[random(),random(),random(),random()*6.28]);
  function spark(x,y,r){
    ctx.fillStyle='#fffbde';ctx.beginPath();ctx.moveTo(x,y-r*1.45);
    ctx.lineTo(x+r*.2,y-r*.2);ctx.lineTo(x+r,y);ctx.lineTo(x+r*.2,y+r*.2);ctx.lineTo(x,y+r*1.45);
    ctx.lineTo(x-r*.2,y+r*.2);ctx.lineTo(x-r,y);ctx.lineTo(x-r*.2,y-r*.2);ctx.fill();
  }
  function effects(t,moved) {
    const W=fx.width,H=fx.height,F=focal*H/stage.clientHeight;
    const sy=sin(cam.yaw),cy=cos(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch);
    function project(l,offset=0){
      const x=l.x-cam.x,y=l.y+offset-cam.y,z=l.z-cam.z;
      const a=x*sy-z*cy,d=a*cp+y*sp;
      if(d<.25)return;
      const X=W/2+F*(x*cy+z*sy)/d,Y=H/2-F*(y*cp-a*sp)/d;
      if(X<0||X>W||Y<0||Y>H)return;
      return [X,Y,F/d,d];
    }
    ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
    if(moved){
      staticGlows=[];
      for(const l of env.lights){
        const pt=project(l);
        if(pt&&pt[3]<58&&pt[2]*l.r>7){
          const [x,y,s,d]=pt;
          if(d<9||l.y>2||d<18)staticGlows.push([x,y,min(H*.12,s*l.r),l.c]);
        }
      }
    }
    ctx.globalAlpha=.33;
    for(const h of staticGlows)halo(...h);
    for(const l of live.lights){
      const pt=project(l);
      if(pt)halo(pt[0],pt[1],min(H*.12,pt[2]*l.r),l.c);
    }
    const wrap=v=>v-floor(v);
    for(let i=0;i<flakes.length;i++){
      const [a,b,m,k]=flakes[i],r=.5+H*.0021*m;
      const x=W*wrap(a+.031*sin(k+t*.54)-cam.yaw*.5-p.x*m*.009);
      const y=H*wrap(b+(.02+.038*m)*t+cam.pitch*.9+p.z*.017*m+p.y*.025);
      ctx.globalAlpha=.28+.21*sin(k+1.4*t);
      if(i%9===0){halo(x,y,r*6,'#ffd897');spark(x,y,r*2.12);}
      else {ctx.fillStyle='#fffcea';ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();}
    }
    const phase=gameTime-burstAt;
    if(phase>=0&&phase<2.1){
      const u=phase/2.1;
      for(const [a,b,m,k] of flakes){
        const r=(.1+.5*m)*(1-(1-u)**4);
        const x=W/2+cos(k)*r*H,y=H*(.59+sin(k)*r-.18*u);
        ctx.globalAlpha=(1-u)*.96;
        halo(x,y,10+b*22,a>.55?'#ffaf45':'#70e5ff');spark(x,y,2+6*b);
      }
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(body.classList.contains('clean')||meeting)return;
    for(const a of fixed){
      if(field.dist(a)>13||a.type!=='npc'&&a.type!=='letter')continue;
      const pt=project(a,(a.type==='npc'?2.26:1.95)+.068*sin(t*3));
      if(!pt)continue;
      ctx.save();ctx.translate(pt[0],pt[1]);ctx.rotate(PI/4);
      ctx.fillStyle='#ffdd67';ctx.strokeStyle='#794126';ctx.lineWidth=1.8;ctx.fillRect(-6,-6,12,12);ctx.strokeRect(-6,-6,12,12);ctx.restore();
    }
  }
  function hud(){
    const a=state.near;
    $('interact').hidden=!a;
    if(a)$('interact').lastElementChild.textContent=({wild:'靠近 ',npc:'交谈 · ',chime:'敲响 ',letter:'打开 ',wish:'许愿 · '}[a.type])+a.name;
    $('amount').textContent=state.fruit;
    const zone=field.region();
    if($('zone').textContent!==zone){$('zone').textContent=zone;winterMusic.scene(zone==='星霜城'?1:zone==='铃风镇'?0:2);}
    if(tracking) {
      const d=field.dist(tracking),a=atan2(tracking.x-p.x,p.z-tracking.z)-rig.yaw,angle=atan2(sin(a),cos(a));
      $('route').lastElementChild.textContent=(angle<-.24?'◂  ':'')+tracking.name+' · '+round(d)+' 米'+(angle>.24?'  ▸':'');
      if(d<2.25){tracking=null;$('route').hidden=true;notify('已到达标记附近');}
    }
    if(gameTime-lastChart>.085||lastChart<0) {
      atlas($('mini'),p,rig.yaw,tracking,true,field.visible());lastChart=gameTime;
    }
    if(gameTime-lastSave>5){lastSave=gameTime;field.save();}
  }
  let lastFrame=0;
  function draw(ms){
    const t=ms*.001,next=ctrl.camera(focal);
    const turn=!cam||next.yaw!==cam.yaw||next.pitch!==cam.pitch;
    let moved=turn||!cam||next.x!==cam.x||next.y!==cam.y||next.z!==cam.z;
    if(moved&&cam)idleAt=ms;
    cam=next;
    if(!view.gpu){
      const low=idleAt>0&&ms-idleAt<220;
      if(preview!==low){
        const k=low?.59:1;
        world.width=round(sw*k);world.height=round(sh*k);preview=low;moved=true;
      }
    }
    if(turn||!oldSky){
      drawSky(sky,{...cam,focal:focal*sky.height/stage.clientHeight});oldSky=true;
    }
    cam.focal=focal*world.height/stage.clientHeight;
    if(moved)staticChunks=env.visible(cam,world.width,world.height);
    live.reset();field.draw(live,cam,t);
    try{view.draw(cam,[...staticChunks,live.build()]);}
    catch(e){if(!view.gpu)throw e;console.warn(e);cpu();draw(ms);return;}
    effects(t,moved);hud();
  }
  function tick(ms){
    if(!document.hidden&&!panel.open&&ms-lastFrame>=(view.gpu?1000/63:1000/32)){
      lastFrame=ms;advance();draw(ms);
    }
    requestAnimationFrame(tick);
  }
  refresh();field.tick(0,0);draw(performance.now());
  $('load').remove();body.dataset.ready='yes';requestAnimationFrame(tick);
})();
