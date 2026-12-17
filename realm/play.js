(() => {
  'use strict';
  const $=id=>document.getElementById(id), body=document.body,game=$('game');
  const {sin,cos,tan,PI,abs,round,floor,min,max,hypot}=Math;
  const clamp=(v,a,b)=>min(b,max(a,v));
  const mobile=matchMedia('(pointer: coarse)').matches;
  const world=createRealm(),motion=createMotion(world),p=motion.goHome();
  const cam={},sky=$('sky'),fx=$('spark'),spells=createSpells(fx,world);
  const MUSIC=window.winterMusic, panel=$('panel'),keys=new Set();
  const stick={right:0,forward:0,sprint:false},actions={};
  const siteNames={letter:'冰宫来信',gift:'圣诞树',bell:'露台金钟',wish:'许愿台',cave:'水晶洞'};
  const siteActions={letter:'读信',gift:'拆开礼物',bell:'敲响金钟',wish:'许个愿望',cave:'唤醒水晶'};
  const sites=world.places.map(s=>({...s,title:siteNames[s.id]}));
  const names={wand:'星霜法杖',snow:'白雪',frost:'霜砖',ice:'蓝冰',blue:'蓝宝石',roof:'黛蓝瓦',slate:'青石',stone:'岩石',lilac:'紫水晶',crystal:'发光冰晶',gold:'鎏金',light:'暖光石',window:'金窗',pink:'玫瑰',carpet:'红绒毯',wood:'木板',bark:'松木',pine:'墨松',leaf:'松叶',mint:'薄荷',plum:'葡萄紫',glass:'冰玉',lamp:'星灯',book:'书脊',lake:'湖冰',dirt:'泥土'};
  const slots=['wand','snow','ice','lilac','wood','pine','gold','lamp'];
  let selected=0,gl=false,canvas=$('world'),view,dirty=true,nearby=null,tracking=null;
  let hit=null,stamp=0,screenFocal=1,toastTime,usingMusic=false,lastAction=-1000;
  const look={id:null},pad={id:null};
  function toast(message,duration=1700){
    clearTimeout(toastTime);$('toast').textContent=message;
    toastTime=setTimeout(()=>{$('toast').textContent='';},duration);
  }
  let lastMotion=-1000,preview=false,stillWidth,stillHeight;
  function size(){
    preview=false;
    const w=game.clientWidth||innerWidth,h=game.clientHeight||innerHeight;
    const fov=clamp(62+(1.12-w/h)*24,62,82);
    screenFocal=.5*h/tan(PI*fov/360);
    const limit=gl?(mobile?1240:2180):960;
    const factor=min(gl?min(devicePixelRatio,1.6):1.1,limit/max(w,h));
    canvas.width=max(2,round(w*factor));canvas.height=max(2,round(h*factor));
    for(const layer of [sky,fx]){
      const ratio=min(devicePixelRatio,1550/max(w,h));
      layer.width=round(w*ratio);layer.height=round(h*ratio);
    }
    cam.yaw=NaN;dirty=true;
  }
  function cpu(){
    const next=canvas.cloneNode(false);canvas.replaceWith(next);canvas=next;
    view=softView(canvas);gl=false;world.drop=null;body.dataset.renderer='software';size();
  }
  try{view=gpuView(canvas);}catch(err){console.warn(err);}
  if(view){
    gl=true;body.dataset.renderer='webgl2';world.drop=view.drop;
    canvas.addEventListener('webglcontextlost',cpu,{once:true});size();
  }else cpu();
  window.addEventListener('resize',size);
  function forward(){
    return [sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch)];
  }
  function castRay(){
    return world.ray({x:p.x,y:p.eye,z:p.z},...forward(),8);
  }
  function paint(){
    const rotate=cam.yaw!==p.yaw||cam.pitch!==p.pitch;
    Object.assign(cam,{x:p.x,y:p.eye,z:p.z,yaw:p.yaw,pitch:p.pitch,focal:screenFocal*canvas.height/game.clientHeight});
    if(rotate)drawSky(sky,{...cam,focal:screenFocal*sky.height/game.clientHeight});
    const visible=world.visible(cam,canvas.width,canvas.height);
    try{view.draw(cam,visible,world.texture);}
    catch(error){
      if(!gl)throw error;
      console.warn(error);cpu();paint();return;
    }
    hit=castRay();spells.camera({...cam,focal:screenFocal*fx.height/game.clientHeight},hit);
    updateHud();
    dirty=false;
  }
  function compass(){
    const c=$('compass').getContext('2d');
    c.clearRect(0,0,620,96);c.save();c.scale(2,2);
    const degrees=p.yaw*180/PI;
    c.textAlign='center';c.font='600 13px system-ui';
    for(let i=floor(degrees/5)-12;i<=floor(degrees/5)+12;i++){
      const off=(i*5-degrees)*2.5,x=155+off;
      c.globalAlpha=clamp((150-abs(off))/60,0,1);
      c.fillStyle=i%9===0?'#fff':'#d9fbff';
      const h=i%9===0?10:i%3===0?6:3;
      if(i%9===0)c.fillText(['北','东北','东','东南','南','西南','西','西北'][((i/9)%8+8)%8],x,17);
      c.fillRect(round(x),32-h,i%9===0?1.5:1,h);
    }
    c.globalAlpha=1;c.fillStyle='#fff3be';c.beginPath();
    c.moveTo(155,34);c.lineTo(151,40);c.lineTo(159,40);c.fill();
    let text='';
    if(tracking) {
      const dx=tracking.x-p.x,dz=tracking.z-p.z;
      const dist=round(hypot(dx,dz,tracking.y-p.eye));
      const angle=Math.atan2(dx,-dz)-p.yaw;
      const deg=Math.atan2(sin(angle),cos(angle))*180/PI;
      const x=155+clamp(deg*2.5,-142,142);
      c.fillStyle='#ffcc5b';c.translate(x,27);c.rotate(PI/4);c.fillRect(-4,-4,8,8);
      text=(deg<-10?'‹  ':'')+tracking.title+' · '+dist+' 格'+(deg>10?'  ›':'');
    }
    $('waypoint').textContent=text;c.restore();
  }
  function updateHud(){
    const {x,y,z}=p;
    let zone='霜松林';
    if(y>31)zone='极光云海';
    else if(abs(x)<32&&z<-14&&z>-65)zone=y>12?'冰宫长廊':'水晶王宫';
    else if(x<-50&&abs(z)<13)zone='水晶洞';
    else if(abs(x)<7&&z>=-14&&z<33&&y>=4.5)zone='极光长桥';
    else if(abs(x)<36&&z>=20&&z<54)zone='铃雪村';
    else if(y<3&&z>=-15&&z<21)zone='月镜湖';
    else if(y>16)zone='银霜雪峰';
    const entering=zone!==$('zone').textContent;
    nearby=null;
    for(const s of sites){
      const dx=s.x-x,dy=s.y-p.eye,dz=s.z-z;
      const d=hypot(dx,dy,dz);
      if(d<4.8&&!world.ray(cam,dx/d,dy/d,dz/d,max(0,d-.9))){
        nearby=s;zone=s.title;break;
      }
    }
    $('engage').hidden=!nearby;
    if(nearby)$('engage').textContent=(mobile?'✦  ':'E   ')+siteActions[nearby.id];
    if(entering)MUSIC.scene(z<-14?1:z>=33?2:0);
    $('zone').textContent=zone;
    $('coordinates').textContent='X '+floor(x)+'  Y '+floor(y)+'  Z '+floor(z);
    compass();
  }
  function cube(name){
    const c=world.swatches[name].match(/../g).map(q=>parseInt(q,16));
    const tone=m=>'rgb('+c.map(t=>min(255,round(m*t))).join(',')+')';
    return '<svg viewBox="0 0 40 42" aria-hidden="true"><path fill="'+tone(1.12)+'" d="M20 1 39 11 20 21 1 11Z"/>'+
      '<path fill="'+tone(.94)+'" d="M1 11 20 21V41L1 31Z"/><path fill="'+tone(.70)+'" d="M39 11 20 21V41L39 31Z"/>'+
      '<path fill="#fff" opacity=".24" d="M3 11l17 8 17-8-17 11zM4 16l4 2v4l-4-2zm6 13 5 3v3l-5-3zm19-9 6-3v2l-6 3zM15 6l6-3 4 2-6 3z"/>'+
      '<path fill="#142251" opacity=".14" d="M23 33l5-3v4l-5 3zm6-9 9-5v4l-9 5zM9 21l4 2v4l-4-2z"/></svg>';
  }
  function tips(){
    const lines=mobile?['左侧移动','滑动环视',p.fly?'箭头升降':'羽翼飞行',selected?'点星星搭建':'点星星施法']:
     [...(p.fly?['WASD 移动','空格/C 升降','F 步行']:['WASD 移动','拖动 环视','L 锁定','空格 跳跃','F 飞行']),
      selected?'左键 拆除':'左键 施法','右键 搭建'];
    $('tips').innerHTML=lines.map(s=>'<span>'+(mobile?s:s.replace(/^(\S+) /,'<kbd>$1</kbd>'))+'</span>').join('');
  }
  function select(index,silent=false){
    selected=(index+slots.length)%slots.length;
    [...$('bar').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    $('staff').hidden=selected!==0;
    $('block').innerHTML=selected?cube(slots[selected]):'';
    if(!silent)toast(names[slots[selected]],950);
    tips();
  }
  function buildBar(){
    const bar=$('bar');bar.replaceChildren();
    for(const [i,slot] of [...slots,'all'].entries()){
      const b=document.createElement('button');
      b.title=i===8?'材料库  B':names[slot]+'  '+(i+1);
      b.setAttribute('aria-label',b.title);
      if(!i)b.append($('staff').cloneNode(false));
      if(!i){b.firstChild.removeAttribute('id');b.firstChild.hidden=false;}
      if(i===8)b.innerHTML='<svg viewBox="0 0 20 20"><path d="M1 1h7v7H1zM12 1h7v7h-7zM1 12h7v7H1zM12 12h7v7h-7z"/></svg>';
      else{
        if(i)b.innerHTML=cube(slot);
        const k=document.createElement('small');k.textContent=i+1;b.append(k);
      }
      b.onclick=()=>i===8?materials():select(i);bar.append(b);
    }
    select(selected,true);
  }
  function pick(){
    const target=castRay();
    if(!target){toast('请先瞄准附近的方块');return;}
    const material=world.get(target.x,target.y,target.z);
    const existing=slots.indexOf(material);
    if(existing>0){select(existing);return;}
    selected=selected||1;
    slots[selected]=material;
    buildBar();toast(names[material]);
  }
  function materials(){
    const replace=selected||1;
    $('slotLabel').textContent='选择一种材料，装入第 '+(replace+1)+' 格';
    $('collection').replaceChildren();
    Object.keys(names).slice(1).forEach(name=>{
      const b=document.createElement('button');b.innerHTML=cube(name)+names[name];
      b.onclick=()=>{slots[replace]=name;panel.close();selected=replace;buildBar();toast(names[name]);};
      $('collection').append(b);
    });
    open('materials','材料库');
  }
  function open(id,title){
    clearInput();
    if(document.pointerLockElement)document.exitPointerLock();
    for(const el of panel.querySelectorAll('section,form'))el.hidden=el.id!==id;
    $('heading').textContent=title;panel.showModal();panel.scrollTop=0;
    if(id==='wish')$('wish').querySelector('input').focus();
  }
  function map(){
    drawChart($('chart'),world,p,sites,tracking?.id);
    $('destinations').replaceChildren();
    for(const dest of sites){
      const b=document.createElement('button'),on=tracking===dest;
      b.textContent=on?'取消指引':dest.title;
      b.setAttribute('aria-pressed',String(on));
      b.onclick=()=>{tracking=on?null:dest;compass();panel.close();};
      $('destinations').append(b);
    }
    open('map','王国地图');
  }
  function interact(){
    if(!nearby)return;
    const id=nearby.id;
    if(nearby===tracking){tracking=null;compass();}
    MUSIC.chime(3);
    if(id==='letter'||id==='gift')open('letter','给小张');
    else if(id==='wish')open('wish','星光许愿台');
    else{
      spells.festival();
      toast(id==='bell'?'钟声响了，整片夜空都在回应你。':'冰层下，沉睡的水晶醒来了。',3000);
      for(let i=1;i<4;i++)setTimeout(()=>MUSIC.chime(3-i),630*i);
    }
  }
  function action(kind){
    if(panel.open)return;
    lastAction=performance.now();
    const target=castRay();
    if(kind==='cast') {
      spells.burst(target?max(.8,target.t-.1):8);MUSIC.chime(1);return;
    }
    if(!target){toast('把准星对准 8 格内的方块',1400);return;}
    const placing=kind==='place';
    const {x,y,z,px,py,pz}=target;
    if(placing&&motion.intersects(px,py,pz)){toast('往后退一步再放置');return;}
    const changed=placing?world.change(px,py,pz,selected?slots[selected]:'crystal'):world.change(x,y,z,'air');
    if(!changed){toast('已经到达世界边界');return;}
    spells.burst(max(.6,target.t-.4),'dig');
    if(placing)MUSIC.chime(0);
    dirty=true;
    if(world.unsaved)toast('浏览器未能保存，本次改动只在当前页面有效',3500);
  }
  function undo(){toast(world.undo(motion.intersects),1100);dirty=true;}
  function flight(){
    body.classList.toggle('flying',p.fly);
    $('flight').setAttribute('aria-pressed',String(p.fly));tips();
  }
  function fly(){
    motion.toggleFly();flight();MUSIC.chime(2);
    toast(p.fly?(mobile?'已飞行 · 用上下箭头升降':'已飞行 · 空格上升，C 下降'):'已切换为步行');
  }
  function home(){
    if(panel.open)panel.close();
    clearInput();motion.goHome();flight();dirty=true;toast('回到了极光长桥');
  }
  async function music(){
    if(usingMusic){MUSIC.stop();usingMusic=false;}
    else usingMusic=await MUSIC.start();
    $('music').setAttribute('aria-pressed',String(usingMusic));
    toast(usingMusic?'音乐已开启':'音乐已关闭',1000);
  }
  async function lock(){
    if(panel.open)panel.close();
    if(document.pointerLockElement){document.exitPointerLock();return;}
    try{await game.requestPointerLock();}catch{toast('当前环境不支持锁定，可直接拖动环视');}
  }
  async function fullscreen(){
    if(panel.open)panel.close();
    try {
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{toast('当前浏览器不支持全屏，可试试隐藏界面');}
  }
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=fullscreen;
  document.addEventListener('fullscreenchange',()=>{
    $('full').textContent=document.fullscreenElement?'退出全屏':'全屏';
    size();
  });
  const guide=()=>open('guide','探索指南');
  $('menu').onclick=guide;$('flight').onclick=fly;$('mapButton').onclick=map;
  $('music').onclick=music;$('undo').onclick=undo;$('engage').onclick=interact;
  $('home').onclick=home;$('lock').onclick=lock;
  $('clean').onclick=()=>{panel.close();body.classList.add('clean');};
  $('close').onclick=()=>panel.close();
  panel.addEventListener('click',e=>{
    const rect=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))panel.close();
  });
  panel.addEventListener('close',()=>{panel.querySelector('input').value='';document.activeElement?.blur();});
  $('wish').onsubmit=e=>{
    e.preventDefault();const text=$('wish').querySelector('input').value.trim();
    if(!text)return;
    panel.close();spells.festival();MUSIC.chime(2);toast('✦  '+text+'  ✦',4400);
  };
  function resetPad(){
    pad.id=null;stick.right=stick.forward=0;stick.sprint=false;
    $('stick').firstElementChild.style.transform='';
  }
  function clearInput(){keys.clear();look.id=null;resetPad();actions.up=actions.down=false;stamp=performance.now();}
  function turn(x,y){p.yaw+=x;p.pitch=clamp(p.pitch-y,-1.54,1.54);}
  const commands={KeyF:fly,KeyH:guide,KeyM:map,KeyB:materials,KeyZ:undo,KeyN:music,
    KeyP:fullscreen,KeyR:home,KeyL:lock,KeyE:interact,KeyQ:()=>action('remove'),KeyG:()=>action('place')};
  window.addEventListener('keydown',e=>{
    if(panel.open){
      if((e.code==='KeyM'&&!$('map').hidden)||(e.code==='KeyB'&&!$('materials').hidden)||(e.code==='KeyH'&&!$('guide').hidden))panel.close();
      return;
    }
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.code==='Escape'){body.classList.remove('clean');clearInput();return;}
    // Enter activates focused controls. Space is always reserved for jumping or flying.
    if(!/^(Key[WASDC]|Arrow|Shift|Control|Space|Digit[1-8])/.test(e.code)&&!commands[e.code])return;
    e.preventDefault();
    if(e.repeat)return;
    advanceTo(performance.now());
    document.activeElement?.blur();keys.add(e.code);
    if(commands[e.code])commands[e.code]();
    else if(/^Digit/.test(e.code))select(Number(e.code.slice(-1))-1);
  });
  window.addEventListener('keyup',e=>{if(keys.has(e.code)){advanceTo(performance.now());keys.delete(e.code);}});
  window.addEventListener('blur',clearInput);
  document.addEventListener('visibilitychange',clearInput);
  document.addEventListener('pointerlockchange',()=>{
    clearInput();
    toast(document.pointerLockElement?'鼠标已锁定 · Esc 释放':'可拖动画面环视',1400);
  });
  game.addEventListener('contextmenu',e=>e.preventDefault());
  game.addEventListener('wheel',e=>{e.preventDefault();select(selected+Math.sign(e.deltaY));},{passive:false});
  game.addEventListener('pointerdown',e=>{
    if(panel.open)return;
    if(body.classList.contains('clean')){body.classList.remove('clean');return;}
    if(e.target.closest('button,#bar,#stick'))return;
    e.preventDefault();document.activeElement?.blur();
    if(e.button===1){pick();return;}
    if(e.button===2){action('place');return;}
    if(e.button!==0)return;
    if(document.pointerLockElement){action(selected?'remove':'cast');return;}
    if(look.id!==null)return;
    Object.assign(look,{id:e.pointerId,x:e.clientX,y:e.clientY,dist:0});
    game.setPointerCapture(e.pointerId);
  });
  game.addEventListener('pointermove',e=>{
    if(document.pointerLockElement||look.id!==e.pointerId||panel.open)return;
    const dx=e.clientX-look.x,dy=e.clientY-look.y;
    look.x=e.clientX;look.y=e.clientY;look.dist+=abs(dx)+abs(dy);
    const speed=e.pointerType==='touch'?3.25/min(innerWidth,innerHeight):.0052;
    turn(dx*speed,dy*speed);
  });
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===game&&!panel.open)turn(e.movementX*.00255,e.movementY*.00255);
  });
  game.addEventListener('pointerup',e=>{
    if(look.id!==e.pointerId)return;
    look.id=null;
    if(look.dist<6)action(e.pointerType==='touch'&&selected?'place':selected?'remove':'cast');
  });
  game.addEventListener('lostpointercapture',e=>{if(look.id===e.pointerId)look.id=null;});
  const joy=$('stick');
  function dragStick(e){
    if(pad.id!==e.pointerId)return;
    const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const scale=max(33,hypot(x,y));
    stick.right=x/scale;stick.forward=-y/scale;stick.sprint=scale>53;
    joy.firstElementChild.style.transform='translate('+stick.right*32+'px,'+(-stick.forward*32)+'px)';
  }
  joy.onpointerdown=e=>{e.preventDefault();pad.id=e.pointerId;joy.setPointerCapture(e.pointerId);dragStick(e);};
  joy.onpointermove=dragStick;joy.onlostpointercapture=resetPad;
  for(const id of ['up','down']){
    const el=$(id);
    el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);advanceTo(performance.now());actions[id]=true;};
    el.onlostpointercapture=()=>{advanceTo(performance.now());actions[id]=false;};
  }
  $('cast').onclick=()=>action(selected?'place':'cast');
  $('remove').onclick=()=>action('remove');
  const key=id=>Number(keys.has(id));
  let lastFx=-1;
  // Integrate at input boundaries as well as animation frames, so a quick tap
  // isn't lost when a slow device takes longer than a key press to draw.
  function advanceTo(ms){
    if(ms<=stamp)return;
    let remaining=panel.open?0:min(.52,(ms-(stamp||ms))*.001);
    stamp=ms;
    while(remaining>0){
      const dt=min(.08,remaining);
      remaining-=dt;
      turn((key('ArrowRight')-key('ArrowLeft'))*dt*1.9,(key('ArrowDown')-key('ArrowUp'))*dt*1.45);
      motion.step(dt,{forward:key('KeyW')-key('KeyS')+stick.forward,right:key('KeyD')-key('KeyA')+stick.right,
        jump:actions.up||keys.has('Space'),down:actions.down||keys.has('KeyC'),
        sprint:stick.sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')});
    }
  }

  function tick(ms){
    advanceTo(performance.now());
    if(!panel.open){
      const moved=dirty||cam.x!==p.x||cam.z!==p.z||abs(cam.y-p.eye)>.0001||cam.yaw!==p.yaw||cam.pitch!==p.pitch;
      if(moved)lastMotion=ms;
      const quick=!gl&&ms-lastMotion<175;
      if(quick!==preview) {
        if(quick) {
          stillWidth=canvas.width;stillHeight=canvas.height;
          const scale=min(1,595/max(stillWidth,stillHeight));
          canvas.width=round(stillWidth*scale);canvas.height=round(stillHeight*scale);
        } else {
          canvas.width=stillWidth;canvas.height=stillHeight;
        }
        preview=quick;dirty=true;
      }
      if(moved||dirty)paint();
      if(moved||ms-lastFx>32){
        lastFx=ms;spells.frame(ms*.001,selected!==0&&!body.classList.contains('clean'));
        const swing=sin(PI*clamp((ms-lastAction)/285,0,1));
        const amount=min(1,p.speed/5);
        $('hand').style.transform='translateY('+(amount*sin(ms*.012)*6+sin(ms*.0017)*2+16*swing)+'px) rotate('+(-23*swing+amount*sin(ms*.006)*1.8)+'deg)';
      }
    }
    requestAnimationFrame(tick);
  }
  buildBar();paint();spells.frame(performance.now()*.001,false);
  $('loading').remove();body.dataset.ready='true';requestAnimationFrame(tick);
})();
