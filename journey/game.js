(async () => {
  'use strict';
  const $=id=>document.getElementById(id),body=document.body,stage=$('stage'),panel=$('panel');
  const {sin,cos,atan2,PI,hypot,min,max,abs,round,floor,random}=Math;
  const clamp=(x,a=0,b=1)=>max(a,min(b,x));
  const touch=matchMedia('(pointer: coarse)').matches;
  let timeout,lastInput=0;
  function wake(){
    lastInput=gameTime;
    if(body.classList.contains('resting'))body.classList.remove('resting');
  }
  function notify(text,duration=2000) {
    clearTimeout(timeout);$('notice').textContent=text;
    timeout=setTimeout(()=>{$('notice').textContent='';},duration);
  }
  const query=new URLSearchParams(location.search);
  const launch=query.get('view')??document.documentElement.dataset.view;
  const rehearsal=launch==='motion';
  // Keep the requested view for this visit, but sharing or reloading the
  // public address always starts from the same game. Leave file exports alone.
  const entry=new URL(location.href);
  for(const key of ['view','look','style','scene','v'])entry.searchParams.delete(key);
  if(/^https?:$/.test(entry.protocol)){
    entry.pathname=entry.pathname.replace(/\/index\.html$/,'/');
    if(entry.href!==location.href)history.replaceState(history.state,'',entry);
  }
  let slow=false,example=-1,jumpPulse=false;
  await window.alpineReady;
  const env=buildValley(),ctrl=createTravelerControl(env),{p,rig,skyway}=ctrl;
  const field=createField(env,ctrl,notify,rehearsal),{sites,species,state,fixed}=field;
  const parcels=fixed.filter(a=>a.type==='gift'),tree=parcels[0];
  let festivalTime=-99,watchStar=false;
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atlas=makeAtlas(env,sites),live=artist(),sky=$('sky'),fx=$('effects'),ctx=fx.getContext('2d');
  let world=$('world'),view,cam,oldSky,gameTime=0,lastSave=0,lastChart=-1;
  let musicOn=false,audio=null,tracking=null,selected=0,burstAt=-99,meeting=null;
  const keys=new Set(),pointers=new Map(),joy={forward:0,right:0,sprint:false},actions={};
  const held=id=>Number(keys.has(id));
  const buttons=(target,label,fn,cl='')=>{
    const b=document.createElement('button');b.textContent=label;b.type='button';b.className=cl;b.onclick=fn;$(target).append(b);return b;
  };
  const heads=new Map(),eyeHeight=[0,1.673,1.599,1.731];
  let dialogueShot,dialogueStart=0;
  function head(id){
    if(heads.has(id))return heads.get(id);
    const cv=document.createElement('canvas');cv.width=cv.height=156;
    const art=artist(),npc=id<0;
    if(npc)drawTraveler(art.local(0,0,0,-.17),0,0,0,-id,false,0,{detail:true});
    else drawSpirit(art.local(0,0,0,-.16),id,0,0,true);
    const eye=eyeHeight[-id];
    adventureRenderer(cv,true).draw({x:0,y:npc?eye+.043:1.07,z:npc?-1.16:-2.7,yaw:PI,pitch:npc?-.047:-.16,focal:cv.height*(npc?1.855:1.61)},[art.build()]);
    const url=cv.toDataURL();heads.set(id,url);return url;
  }
  function refresh(){
    $('festive').setAttribute('aria-label','标记'+(parcels.find(a=>!state.presents.has(a.id))||tree).name);
    $('festive').querySelector('span').textContent=!state.presents.has(0)?'点亮圣诞树':state.presents.size<4?'圣诞礼盒  '+state.presents.size+'/4':'圣诞树 · 回响';
    $('avatar').src=head(state.ally);$('friend').textContent=species[state.ally].name;
    $('amount').textContent=state.fruit;
    $('total').textContent=state.friends.size+'/8';
    $('progress').textContent='星铃 '+state.bells.size+' / 3';
    body.classList.toggle('flying',p.flying);
    $('flight').setAttribute('aria-pressed',String(p.flying));
    const hints=p.flying?['WASD 移动','空格/C 升降','F 着陆','M 地图']:['WASD 移动','拖动 环视','V 近景','J 跟拍','P 隐藏界面'];
    $('hint').innerHTML=hints.map(s=>'<span><kbd>'+s.split(' ')[0]+'</kbd>'+s.split(' ')[1]+'</span>').join('');
    if(state.unsaved)$('storage').textContent='浏览器禁止了本地保存。关闭页面后，本次进度将丢失。';
  }
  function release(){
    pointers.clear();keys.clear();resetJoy();actions.up=actions.down=jumpPulse=false;example=-1;
  }
  function dismiss(){
    if(body.classList.contains('quick-dress'))showCloset(false);
    if(panel.open)panel.close();
    $('meeting').hidden=true;body.classList.remove('meeting');
    dialogueShot=state.focus=meeting=null;release();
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
    if(a.type==='npc'){
      dialogueShot=null;dialogueStart=performance.now()*.001;
      clearTimeout(timeout);$('notice').textContent='';
    }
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
  function celebrate(){
    dismiss();festivalTime=gameTime;watchStar=!calm;
    [0,2,1,2,3].forEach((n,i)=>tone(n,i*.205));
    notify('圣诞快乐，小张！',3200);
  }
  function parcel(a){
    const fresh=!state.presents.has(a.id);
    const count=field.unwrap(a);
    const prize=count?'星莓 +'+count+'。':'';
    const message=['树顶星分出了一束光。从今晚起，它会陪你穿过风雪。','风车把山谷的第一场雪，装进了这只盒子。','花瓣上有一行小字，愿你走过漫长冬夜，仍能等到花开。','月光走过古老的石拱，把最后一声铃响留给了你。'][a.id];
    $('parcelText').textContent=message+' '+prize;
    $('parcelActions').replaceChildren();
    if(a===tree){
      buttons('parcelActions',fresh?'点亮树顶星':'重放星光',celebrate,'current');
      buttons('parcelActions',state.starlit?'让星星休息':'让星星同行',()=>{
        state.starlit=!state.starlit;field.save();dismiss();if(state.starlit)reward();
      });
      buttons('parcelActions','读给小张的信',()=>show('letter','给小张'));
    }else buttons('parcelActions','继续探索',dismiss,'current');
    if(fresh)reward();
    refresh();
    show('present',a===tree?'圣诞树下的礼物':a.name+' · '+state.presents.size+' / 4');
  }
  function encounter(a){
    if(!a)return;
    if(tracking===a)track(null);
    if(a.type==='gift'){parcel(a);return;}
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
  let frostWave;
  function bloom(){
    if(previous)restoreOrbit();
    if(field.bloom()){
      spellLook=1;
      winterMusic.chime(1);
      if(!calm)frostWave={x:p.x,y:p.y,z:p.z,start:gameTime};
    }
  }
  $('frost').onclick=bloom;
  function flight(){
    restoreOrbit();body.classList.remove('walking');ctrl.fly();refresh();
    notify(p.flying?(touch?'展翼飞行 · 用箭头升降':'展翼飞行 · 空格上升，C 下降'):'已收起羽翼');
  }
  let previous=null,sideSaved=null,spellLook=0;
  const expression=createSnowActing();
  p.acting=expression.pose;
  const motion=calm?null:createTravelerMotion(p);
  const strip=createPortraitBar({
    select(name){expression.set(name);},
    close(){restoreOrbit();}
  });
  function restoreOrbit(){
    if(sideSaved){
      rig.tilt=sideSaved.tilt;rig.distance=sideSaved.distance;
      delete rig.tracking;sideSaved=null;body.classList.remove('tracking');
      if(rehearsal){example=-1;delete rig.rehearsal;setTempo(false);showCloset(false);closet.hidden=true;}
      clearTimeout(timeout);$('notice').textContent='';
      $('trackingShot').textContent='侧面跟拍';
    }
    if(!previous)return;
    strip.hide();body.classList.remove('portrait-mode');
    if(rig.outfit){
      motion?.setWindScale(1);
      $('stillAir').setAttribute('aria-pressed','false');
      if(beforePreview){clothes.wear(beforePreview);beforePreview=null;syncClothes()}
      delete rig.outfit;
      $('outfitBar').hidden=true;
      showCloset(false);closet.hidden=true;
      body.classList.remove('outfit-mode');
      pointers.clear();
    }
    expression.set('auto');
    Object.assign(rig,previous);previous=null;delete rig.explorationYaw;delete rig.portraitTurn;
    if(rig.lakeVisit){
      const {x,z,yaw,flight}=rig.lakeVisit;
      delete rig.lakeVisit;
      ctrl.place(x,z);p.yaw=yaw;
      if(flight){p.x=x;p.z=z;p.y=flight.y;p.flying=true;p.grounded=false;}
      motion?.reset();
      body.classList.remove('clean');
      field.tick(0,gameTime);lastChart=-1;
    }
    $('closeup').textContent='人物近景';
  }
  function portrait(){
    dismiss();watchStar=false;
    if(previous){restoreOrbit();return;}
    restoreOrbit();
    previous={...rig};rig.explorationYaw=rig.yaw;
    // At the east landing, compose the close shot across the lake. Rotate
    // the staged pose and the lens together without changing travel yaw.
    const across=p.grounded&&env.garden.distance(p.x,p.z)<1.42;
    rig.portraitTurn=across?3.855-p.yaw:0;
    rig.yaw=p.yaw+PI-.082;rig.tilt=across?-.047:.021;rig.distance=1.14;
    body.classList.add('portrait-mode');strip.sync('auto');strip.show();
    $('closeup').textContent='恢复视角';
  }
  // A shared close-up can begin at the landing even on a returning
  // player's device. Only the temporary visit is staged. The camera and
  // saved journey resume together on the first exit or movement.
  function lakePortrait(){
    const origin={x:p.x,z:p.z,yaw:p.yaw};
    const {x,z,yaw}=env.garden;
    if(!ctrl.place(x,z)){portrait();return;}
    p.yaw=yaw;motion?.reset();
    portrait();rig.lakeVisit=origin;
    field.tick(0,gameTime);
    expression.set('soft');expression.reset();strip.sync('soft');
    body.classList.add('clean');
  }
  // This temporary camera shares the portrait visit's no-save guard. Keep
  // the original exploration yaw independent of the direction of the lens.
  // A garment belongs to the traveller across visits. Keep the selection
  // independent of exploration progress and the temporary camera object.
  const closet=$('closet'),drawer=$('closetPanel'),toggle=$('closetToggle');
  const clothes=window.snowWardrobe,keyClothes='starbell.wardrobe.1';
  const quick=$('quickDress'),tryAtLake=$('tryAtLake');
  // A look is simply four ordinary choices. The next click can replace
  // any one of them. Opening a shared preview never rewrites a saved set.
  const styles=[
    ['cocoa','焦糖奶油',{coat:'flight',pants:'wide',shoes:'chelsea',scarf:'none'}],
    ['lake','湖蓝学院',{coat:'oat',pants:'denim',shoes:'loafer',scarf:'fjord'}],
    ['berry','灰呢酒红',{coat:'ash',pants:'tights',shoes:'bow',scarf:'berry'}]
  ];
  const options=[],presets=[];
  let beforePreview=null;
  function showCloset(open){
    const travel=!rig.outfit&&!(rehearsal&&sideSaved);
    if(travel)closet.hidden=!open;
    if(travel&&open)$('closetActions').append($('dressOpen'));
    else if(toggle.nextElementSibling!==$('dressOpen'))toggle.after($('dressOpen'));
    body.classList.toggle('quick-dress',open&&travel);
    drawer.hidden=!open;
    tryAtLake.hidden=!(travel&&open);
    quick.setAttribute('aria-expanded',String(travel&&open));
    toggle.setAttribute('aria-expanded',String(!travel&&open));
    if(open)syncClothes();
    wake();
  }
  function syncClothes(store=false){
    const set=clothes.current();
    for(const {button,part,id} of options)
      button.setAttribute('aria-pressed',String(id===set[part]));
    for(const {button,pieces} of presets)
      button.setAttribute('aria-pressed',String(Object.keys(pieces).every(k=>set[k]===pieces[k])));
    if(store)beforePreview=null;
    $('closetCaption').textContent=beforePreview?'试穿预览':'换装衣橱';
    let note=beforePreview?'预览中 · 点选套装或单品即可保存':body.classList.contains('quick-dress')?'点选即穿，搭配自动保存':rehearsal?'可试跑和展翼':'拖动环视 · 点选即穿';
    if(store)try{
      localStorage.setItem(keyClothes,JSON.stringify(set));
      note='已记住这套搭配';
    }catch{note='仅在本次游玩中保留'}
    $('fittingNote').textContent=note;
    return note;
  }
  try{clothes.wear(JSON.parse(localStorage.getItem(keyClothes)))}catch{}
  for(const [id,name,pieces] of styles){
    const button=document.createElement('button');
    button.type='button';button.dataset.style=id;
    button.title=Object.entries(pieces).map(([part,slug])=>clothes.items[part].find(v=>v.id===slug).title).join(' · ');
    button.append(document.createTextNode(name));
    button.onclick=e=>{
      if(e.detail)button.blur();
      clothes.wear(pieces);
      if(['shoes','close'].includes(rig.outfit?.view))chooseLook('front');
      syncClothes(true);wake();
    };
    $('styleItems').append(button);
    presets.push({button,pieces});
  }
  for(const [part,list] of Object.entries(clothes.items)){
    for(const {id,title,swatch} of list){
      const button=document.createElement('button');
      button.type='button';button.dataset[part]=id;
      button.append(garmentIcon(id),document.createTextNode(title));
      button.style.setProperty('--fabric',swatch);
      button.onclick=e=>{
        if(e.detail)button.blur();
        if(clothes.current()[part]===id){syncClothes(true);return}
        clothes.wear({[part]:id});
        // A shoe close-up has no view of the garment. Preserve a deliberate
        // manual orbit as well as poses held while trying on a different cut.
        if((rig.outfit?.view==='shoes'&&part!=='shoes'&&part!=='pants')||
           (rig.outfit?.view==='close'&&part!=='scarf'))chooseLook('front');
        syncClothes(true);
        wake();
      };
      $(part+'Items').append(button);
      options.push({button,part,id});
    }
  }
  syncClothes();
  toggle.onclick=quick.onclick=e=>{
    if(e.detail)e.currentTarget.blur();
    showCloset(drawer.hidden);
  };
  tryAtLake.onclick=()=>{showCloset(false);outfit();if(rig.outfit)showCloset(true)};
  document.addEventListener('pointerdown',e=>{
    if(!drawer.hidden&&!closet.contains(e.target)&&!e.target.closest('#outfitBar,#quickDress')&&
       !(rig.outfit&&pointers.has(e.pointerId)))showCloset(false);
  });
  const looks=$('outfitBar').querySelectorAll('[data-look]');
  $('stillAir').hidden=!motion;
  $('stillAir').onclick=()=>{
    if(!rig.outfit||!motion)return;
    const off=$('stillAir').getAttribute('aria-pressed')!=='true';
    $('stillAir').setAttribute('aria-pressed',String(off));
    motion.setWindScale(off?0:1);
    wake();
  };
  function outfit(raised=false){
    dismiss();restoreOrbit();wake();
    const origin=skyway.saved?{...skyway.saved}:{x:p.x,z:p.z,yaw:p.yaw};
    if(p.flying)origin.flight={y:p.y};
    const {x,z,yaw,footing}=snowOutfitStage(env);
    if(!ctrl.place(x,z)){notify('湖畔暂时无法落脚');return;}
    p.yaw=yaw;motion?.reset();
    portrait();rig.lakeVisit=origin;
    strip.hide();expression.set('soft');expression.reset({fitting:true});
    rig.portraitTurn=0;
    rig.yaw=p.yaw+PI;rig.tilt=0;rig.distance=3.185;
    rig.outfit={view:'',zoom:0,target:0,yaw:rig.yaw,tilt:0,footing,shoes:false,low:0};
    chooseLook(raised===true?'balance':raised==='pocket'?'pocket':raised==='shoes'?'shoes':'front');
    if(rig.outfit.shoes){rig.outfit.low=1;rig.outfit.zoom=rig.outfit.target;}
    rig.yaw=rig.outfit.yaw;
    field.tick(0,gameTime);lastChart=-1;
    body.classList.add('outfit-mode');body.classList.remove('clean');
    $('outfitBar').hidden=false;closet.hidden=false;
  }
  function chooseLook(view){
    const o=rig.outfit;
    if(!o)return;
    if(view!=='manual'){
      o.balance=Number(view==='balance');
      o.pocket=view==='pocket';
      o.shoes=view==='shoes';
      const delta=p.yaw+PI+(view==='back'?148:o.pocket?0:o.shoes?-24:o.balance?-3:-6)*PI/180-rig.yaw;
      o.yaw=rig.yaw+atan2(sin(delta),cos(delta));
      o.tilt=0;o.target=view==='close'?1:o.shoes?.58:0;
    }
    if(o.view===view)return;
    o.view=view;
    for(const b of looks)b.setAttribute('aria-pressed',String(b.dataset.look===(o.balance?'balance':o.pocket?'pocket':view)));
  }
  function rotate(dx,dy){
    const o=rig.outfit;
    if(!o){ctrl.turn(dx,dy);return;}
    if(!dx&&!dy)return;
    chooseLook('manual');
    o.yaw=rig.yaw+=dx;
    o.tilt=rig.tilt=clamp(rig.tilt+dy,o.shoes?-.19:-.23,o.shoes?.65:.46);
  }
  function zoom(delta){
    const o=rig.outfit;
    if(!o){ctrl.zoom(delta);return;}
    o.target=clamp(o.target-delta/2);
    chooseLook('manual');
  }
  function adjustLook(dt){
    const o=rig.outfit,k=calm?1:1-Math.exp(-11*dt);
    const approach=(a,b)=>abs(a-b)<.0001?b:a+(b-a)*k;
    o.zoom=approach(o.zoom,o.target);
    o.low=approach(o.low,o.shoes?1:0);
    o.drawer=approach(o.drawer||0,drawer.hidden?0:1);
    rig.yaw=approach(rig.yaw,o.yaw);rig.tilt=approach(rig.tilt,o.tilt);
    rig.distance=3.185-1.995*o.zoom;
  }
  function outfitCamera(){
    const w=stage.clientWidth,h=stage.clientHeight,{zoom:t,balance}=rig.outfit;
    const yaw=rig.yaw,dist=rig.distance;
    const narrow=clamp((.82-w/h)*2.2);
    // Keep the precise shoe-to-crown framing on small phones as well.
    const extra=rig.outfit.drawer||0;
    const o=rig.outfit,portrait=w<=h;
    if(!drawer.hidden&&drawer.offsetHeight){
      o.drawerHeight=drawer.offsetHeight+10;
      o.drawerWidth=drawer.offsetWidth;
    }
    const lower=portrait?extra*(o.drawerHeight||193):0;
    const inset=portrait?min(.55,(69+lower)/h):0;
    // The windblown scarf changes sides as the lens moves behind her.
    const bearing=yaw-p.yaw-PI,facing=cos(bearing),side=sin(bearing);
    // The raised foot crosses the frame faster than the shoulders. Pan
    // with its projected arc, then centre the leaning face on approach.
    const full=balance?-.06-.086*facing+.19*max(0,side)**2:(.119+.109*narrow)*facing;
    const close=balance?.175*facing+.03*side:.092-.062*narrow;
    const low=rig.outfit.low;
    // The shoe is forward of the ankle. Pan around the middle of both
    // insteps. Retain this pivot through manual drags and pinch zoom.
    const lateral=portrait?0:extra*(o.drawerWidth||250);
    const panBase=(full+(close-full)*t)*(1-low)+low*(-.016*side-.012*facing);
    // Lower the full-length lens for the one-foot pose so the lifted leg
    // reads clearly and the fringe stands against the sky. Blend back to
    // the regular close-up height as the lens moves towards her.
    const eye=(1.306+.335*t-.136*balance*(1-t))*(1-low)+low*(.93+.24*t)+rig.tilt*dist;
    const aim=(.971+.656*t)*(1-low)+low*(.29-.218*t);
    const lens=1.382+.33*t;
    const widthLens=balance?1.62-.12*(2*side*facing)**2:2.6;
    const available=max(120,w-lateral-(portrait?0:extra*114));
    const highFocal=min((1-inset)*h*lens,available*(widthLens+(2.75-widthLens)*t));
    const footFocal=min((h-lower)*(3.13+1.58*t),available*4.65);
    let focal=highFocal+(footFocal-highFocal)*low;
    let pan=panBase+(portrait?0:(lateral-64*extra)*.5*dist/focal);
    // A steep downward camera shift magnifies the crown on small phones.
    let shift=inset*h*.5-max(0,inset-.34)*68*(1-low);
    if(dressing.active){
      const area=dressing.scene,W=area.clientWidth,H=area.clientHeight;
      // Pitching up to clear a phone's bottom sheet magnifies the
      // ankles. Reserve extra clearance when the remaining view is short.
      const fill=portrait?clamp((H-265)/212):1;
      const usable=max(104,H-min(108,H*.21)-46*(1-fill));
      const fit=min(usable*(1.47+.21*t),(W-18)*(balance?1.42:2.25));
      focal=fit*(1-low)+low*min(usable*(3+1.55*t),W*4.1);
      pan=panBase*(portrait?.38:.65)+(W-w)*.5*dist/focal;
      shift=(h-H)*.5+min(18,H*.045)-4*(1-fill);
    }
    // Moving the model off centre for a side panel also changes the
    // viewing direction. Orbit by the lateral shift so the same angle
    // shows the same stance on a phone and on a wide display.
    const orbit=dressing.active?yaw-atan2(pan,dist):yaw;
    const c=cos(orbit),s=sin(orbit);
    return {x:p.x-dist*s-pan*c,y:p.y+eye,z:p.z+dist*c-pan*s,
      yaw:orbit,pitch:atan2(aim-eye,dist)-atan2(shift,focal),focal,
      macro:.23+.77*t,outfit:true,outfitZoom:t,balance,pocket:!!rig.outfit.pocket,footing:rig.outfit.footing};
  }
  $('outfit').onclick=()=>{outfit();if(rig.outfit)showCloset(true)};
  for(const b of looks)b.onclick=()=>chooseLook(b.dataset.look);
  $('hideLook').onclick=()=>{showCloset(false);body.classList.add('clean')};
  $('leaveLook').onclick=restoreOrbit;
  $('outfitBar').onclick=e=>{if(e.detail)e.target.closest('button')?.blur();};
  // A pinch can suppress the next synthesized click on touch browsers.
  // Accept only releases inside the same button, without firing it twice.
  $('outfitBar').addEventListener('touchend',e=>{
    const b=e.target.closest('button'),t=e.changedTouches[0];
    if(!b||!t||e.touches.length||!b.contains(document.elementFromPoint(t.clientX,t.clientY)))return;
    e.preventDefault();b.click();b.blur();
  },{passive:false});
  // Temporarily reuse the lake visit. Keep the old fitting camera and
  // shared preview intact until the player explicitly commits the outfit.
  let returnLook;
  const dressing=createDressingRoom({
    clothes,styles,look:chooseLook,
    preview(){syncClothes();wake()},
    air:motion?()=>{$('stillAir').click();return $('stillAir').getAttribute('aria-pressed')==='true'}:null,
    enter(){
      release();wake();
      returnLook={open:!drawer.hidden,tracking:!!sideSaved,shot:rig.rehearsal,slow,
        portrait:!!previous,lake:!!rig.lakeVisit,expression:expression.mode,clean:body.classList.contains('clean'),
        camera:{yaw:rig.yaw,tilt:rig.tilt,distance:rig.distance},
        still:$('stillAir').getAttribute('aria-pressed')==='true'};
      if(rig.outfit){
        returnLook.frame={outfit:{...rig.outfit},...returnLook.camera};
      }else outfit();
      if(!rig.outfit)return false;
      showCloset(false);body.classList.remove('clean');
      clearTimeout(timeout);$('notice').textContent='';
      return true;
    },
    leave(commit){
      release();wake();
      const note=syncClothes(commit);
      if(returnLook.frame){
        Object.assign(rig,returnLook.frame);
        const o=rig.outfit;
        for(const b of looks)b.setAttribute('aria-pressed',String(b.dataset.look===(o.balance?'balance':o.pocket?'pocket':o.view)));
        if(returnLook.still!==($('stillAir').getAttribute('aria-pressed')==='true'))$('stillAir').click();
        showCloset(returnLook.open);
        if(commit)$('fittingNote').textContent=note;
      }else{
        restoreOrbit();
        if(returnLook.tracking){
          profile();
          if(returnLook.shot){frameTake(returnLook.shot);setTempo(returnLook.slow)}
          Object.assign(rig,returnLook.camera);
        }else if(returnLook.portrait){
          if(returnLook.lake)lakePortrait();else portrait();
          expression.set(returnLook.expression);expression.reset();strip.sync(returnLook.expression);
          Object.assign(rig,returnLook.camera);
        }
        if(!commit&&returnLook.open)showCloset(true);
        if(commit)notify(note);
      }
      body.classList.toggle('clean',returnLook.clean);
      returnLook=null;
    }
  });
  function profile(){
    dismiss();watchStar=false;
    if(sideSaved){restoreOrbit();return;}
    restoreOrbit();
    sideSaved={tilt:rig.tilt,distance:rig.distance};
    rig.tracking=true;rig.distance=3.48;rig.tilt=.049;body.classList.add('tracking');
    $('trackingShot').textContent='结束跟拍';
    if(rehearsal){closet.hidden=false;frameTake('jump');clearTimeout(timeout);$('notice').textContent='';return;}
    notify(touch?'向上推摇杆前进 · 在指南中结束跟拍':'按 W 前进，按住 Shift 疾跑 · J 结束跟拍',2450);
  }
  // Recreate the field when changing modes so practice never saves over
  // the journey. Wardrobe selections are shared by both modes.
  function switchPractice(){
    if(!rehearsal){
      field.save();
      if(state.unsaved){notify('无法保存当前进度，已留在冒险中');dismiss();return;}
    }
    const target=new URL(entry);
    if(!rehearsal)target.searchParams.set('view','motion');
    else if(document.documentElement.dataset.view)target.searchParams.set('view','adventure');
    if(target.href===location.href)location.reload();
    else location.replace(target);
  }
  $('practiceGuide').onclick=$('leavePractice').onclick=switchPractice;
  if(rehearsal){
    $('practiceGuide').textContent='返回冒险';
    $('storage').textContent='练习不会改变冒险进度。';
  }
  function setTempo(half){
    slow=half;$('halfSpeed').setAttribute('aria-pressed',String(half));
  }
  let practiceInset=0;
  function measurePractice(){
    const bar=$('practice');
    if(bar.offsetHeight)practiceInset=bar.offsetTop<stage.clientHeight/2?bar.offsetTop+bar.offsetHeight:0;
  }
  function frameTake(shot){
    rig.rehearsal=shot;
    const hair=shot==='hair',wing=shot==='wing';
    rig.distance=hair?2.8:3.56;rig.tilt=hair?.026:.049;
    $('hairTake').setAttribute('aria-current',String(hair));
    $('wingTake').setAttribute('aria-current',String(wing));
    $('jumpOnce').setAttribute('aria-current',String(!hair&&!wing));
    measurePractice();
  }
  function queueJump(){
    example=-1;
    if(rig.rehearsal&&rig.rehearsal!=='jump')frameTake('jump');
    jumpPulse=true;
  }
  function firstMark(shot='jump'){
    if(!sideSaved)profile();
    dismiss();body.classList.remove('clean');
    if(!ctrl.place(-13,shot==='hair'?-20:-14.5)){home();return;}
    p.yaw=rig.yaw=0;frameTake(shot);
    motion?.reset();field.tick(0,gameTime);lastChart=-1;refresh();wake();
    clearTimeout(timeout);$('notice').textContent='';
  }
  function iceStair(){
    restoreOrbit();watchStar=false;release();
    const text=skyway.toggle();
    notify(text,2400);refresh();
  }
  $('ascent').onclick=iceStair;
  function home(){
    restoreOrbit();dismiss();watchStar=false;body.classList.remove('walking');
    ctrl.home();motion?.reset();field.tick(0,gameTime);lastChart=-1;refresh();field.save();notify('回到了铃风镇');
  }
  function visitGarden(){
    if(field.region()==='白桦湾'){home();return;}
    restoreOrbit();dismiss();watchStar=false;
    clearTimeout(timeout);$('notice').textContent='';
    const {x,z,yaw}=env.garden;
    rig.tilt=.251;rig.distance=5.82;
    if(!ctrl.place(x,z)){notify('冰湖暂时无法落脚');return;}
    rig.yaw=p.yaw=yaw;motion?.reset();
    body.classList.remove('walking');field.tick(0,gameTime);lastChart=-1;
    refresh();field.save();

  }
  $('garden').onclick=visitGarden;
  $('festive').onclick=()=>{
    const a=parcels.find(p=>!state.presents.has(p.id))||tree;
    if(state.near===a)encounter(a);
    else track(tracking===a?null:a);
  };
  $('openMap').onclick=map;$('menu').onclick=guide;$('flight').onclick=flight;
  $('quest').onclick=quests;$('journal').onclick=$('buddy').onclick=journal;$('sound').onclick=music;
  $('route').onclick=()=>track(null);$('interact').onclick=()=>encounter(state.near);
  $('closeup').onclick=portrait;
  $('trackingShot').onclick=profile;
  $('home').onclick=home;$('close').onclick=$('leave').onclick=dismiss;
  $('focusMode').onclick=$('clean').onclick=()=>{dismiss();body.classList.add('clean');};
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
  stick.onpointerdown=e=>{
    e.preventDefault();
    if(example>=0){advance();example=-1;}
    joy.id=e.pointerId;stick.setPointerCapture(e.pointerId);drag(e);
  };
  stick.onpointermove=drag;stick.onlostpointercapture=resetJoy;
  for(const id of ['up','down']){
    $(id).onpointerdown=e=>{e.preventDefault();$(id).setPointerCapture(e.pointerId);advance();actions[id]=true;if(id==='up'&&!p.flying)queueJump();};
    $(id).onlostpointercapture=()=>{advance();actions[id]=false;};
  }
  const commands={KeyG:visitGarden,KeyT:iceStair,KeyQ:bloom,KeyV:portrait,KeyJ:profile,KeyM:map,KeyH:guide,KeyB:journal,KeyE:()=>encounter(state.near),KeyR:home,KeyF:flight,KeyN:music,KeyP:()=>body.classList.toggle('clean')};
  if(rehearsal){
    body.classList.add('rehearsal');
    $('practice').addEventListener('click',e=>{
      if(e.detail>0)e.target.closest('button')?.blur();
    });
    commands.KeyR=firstMark;
    commands.KeyZ=()=>{if(sideSaved)setTempo(!slow);};
    $('jumpOnce').onclick=()=>{advance();if(example>=0||rig.rehearsal!=='jump')firstMark();queueJump();};
    $('runTake').onclick=()=>{advance();firstMark();example=0;};
    $('hairTake').onclick=()=>{advance();firstMark('hair');example=0;};
    $('wingTake').onclick=()=>{advance();firstMark('wing');example=0;};
    $('halfSpeed').onclick=()=>{advance();setTempo(!slow);};
    $('firstMark').onclick=()=>{advance();firstMark();};
    $('freeView').onclick=profile;
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(dressing.active){dressing.key(e);return;}
    if(e.code==='KeyU'&&!panel.open&&!meeting){
      e.preventDefault();if(!e.repeat)dressing.open();return;
    }
    if(e.code==='Space'&&e.target.closest?.('#portraitBar button,#practice button,#outfitBar button,#closet button,#quickDress'))return;
    if(panel.open){
      if((e.code==='KeyM'&&!$('region').hidden)||(e.code==='KeyB'&&!$('catalog').hidden)||(e.code==='KeyH'&&!$('guide').hidden))dismiss();
      return;
    }
    if(e.code==='Escape'){
      if(!drawer.hidden){
        const anchor=body.classList.contains('quick-dress')?quick:toggle;
        showCloset(false);anchor.focus();return;
      }
      if(meeting?.type!=='npc'){restoreOrbit();body.classList.remove('clean');}
      dismiss();return;
    }
    if(meeting){
      if(!e.repeat&&/^Digit[123]$/.test(e.code))$('actions').children[Number(e.code.at(-1))-1]?.click();
      if(e.code==='KeyE'&&!e.repeat)dismiss();
      return;
    }
    if(e.code==='KeyI'){
      e.preventDefault();
      if(!e.repeat){
        body.classList.remove('clean');showCloset(drawer.hidden);
        if(!drawer.hidden)drawer.querySelector('[aria-pressed=true]')?.focus();
        else document.activeElement?.blur();
      }
      return;
    }
    if(!commands[e.code]&&!/^(Key[WASDC]|Shift|Arrow|Space)/.test(e.code))return;
    e.preventDefault();if(e.repeat)return;watchStar=false;
    advance();document.activeElement?.blur();keys.add(e.code);
    if(!drawer.hidden&&['KeyP','KeyR','Space','KeyW'].includes(e.code))showCloset(false);
    if(rig.outfit&&commands[e.code]&&!['KeyP','KeyN'].includes(e.code))restoreOrbit();
    if(e.code==='Space'&&!p.flying)queueJump();
    if(/^(Key[WASD]|Arrow)/.test(e.code))example=-1;
    commands[e.code]?.();
  });
  window.addEventListener('keyup',e=>{if(keys.has(e.code)){advance();keys.delete(e.code);}});
  stage.oncontextmenu=e=>e.preventDefault();
  stage.onwheel=e=>{
    e.preventDefault();
    if(meeting?.type==='npc')return;
    if(example>=0){advance();example=-1;}
    watchStar=false;zoom(rig.outfit?Math.sign(e.deltaY)*.32:Math.sign(e.deltaY)*(rig.distance<2.12?.17:.57));
  };
  stage.onpointerdown=e=>{
    if(e.target.closest('button,#stick,#outfitBar,#closet')||meeting||panel.open)return;
    if(example>=0){advance();example=-1;}
    e.preventDefault();stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,d:0,closingDrawer:!drawer.hidden});
  };
  stage.onpointermove=e=>{
    const pt=pointers.get(e.pointerId);if(!pt)return;watchStar=false;
    const x=e.clientX,y=e.clientY;
    if(pointers.size>1){
      const b=[...pointers.values()].find(v=>v!==pt);
      zoom((hypot(pt.x-b.x,pt.y-b.y)-hypot(x-b.x,y-b.y))*(rig.outfit?.012:.021));
      pt.d=b.d=99;
    }else{
      const speed=e.pointerType==='touch'?3.2/min(innerWidth,innerHeight):.0053;
      rotate((x-pt.x)*speed,(y-pt.y)*speed*.74);pt.d+=abs(x-pt.x)+abs(y-pt.y);
    }
    pt.x=x;pt.y=y;
  };
  stage.onpointerup=e=>{
    const pt=pointers.get(e.pointerId);
    // Keep the wardrobe visible while orbiting or pinching. A single
    // outside tap dismisses only the drawer, never the camera controls.
    if(pt?.closingDrawer&&pt.d<7&&rig.outfit)showCloset(false);
    if(pt&&!pt.closingDrawer&&pt.d<7&&!dressing.active){
      if(rig.outfit)body.classList.toggle('clean');
      else if(body.classList.contains('clean'))body.classList.remove('clean');
      else if(state.near)encounter(state.near);
    }
    pointers.delete(e.pointerId);
  };
  stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
  let stamp=0;
  function blur(){release();stamp=0;field.save();}
  window.addEventListener('blur',blur);window.addEventListener('pagehide',blur);document.addEventListener('visibilitychange',blur);
  function advance(){
    const ms=performance.now();
    if(joy.id!=null||actions.up||actions.down)watchStar=false;
    const elapsed=stamp?min(.45,(ms-stamp)/1000)*(slow?.5:1):0;stamp=ms;
    if(panel.open||meeting||document.hidden)return;
    // Equal subdivision avoids a rounding remainder being read as an
    // extra stationary sample by the foot contact solver.
    if(elapsed<1e-7)return;
    const steps=Math.max(1,Math.ceil(elapsed*60-1e-7)),dt=elapsed/steps;
    for(let i=0;i<steps;i++){
      gameTime+=dt;
      rotate((held('ArrowRight')-held('ArrowLeft'))*dt*1.92,(held('ArrowDown')-held('ArrowUp'))*dt*1.14);
      if(previous&&(jumpPulse||joy.forward||joy.right||held('KeyW')||held('KeyA')||held('KeyS')||held('KeyD')))restoreOrbit();
      if(rig.outfit)adjustLook(dt);
      if(joy.forward||joy.right)example=-1;
      const demo=example>=0;
      let forward=held('KeyW')-held('KeyS')+joy.forward,right=held('KeyD')-held('KeyA')+joy.right;
      if(demo&&rig.rehearsal==='wing'){
        // Use the player controls at the jump apex. Both the normal and
        // half-speed timelines cross each cue once, even on a slow frame.
        const cue=at=>example<at&&example+dt>=at;
        forward=Number(example>.22&&example<1.74);
        if(cue(.98))jumpPulse=true;
        if(cue(1.41)&&!p.flying||cue(2.72)&&p.flying){ctrl.fly();refresh();}
        example+=dt;
        if(example>=3.98)example=-1;
      }else if(demo&&rig.rehearsal==='hair'){
        // Same input as W, stop, W+A, A, W+A, W, stop. Leave the
        // camera here while the wind and the loose ends settle.
        const t=example+1e-7;
        forward=Number(t>=.23&&t<1.2||t>=1.63&&(t<2.1||t>=2.6));
        right=t>=1.63&&t<2.97?-1:0;
        example+=dt;if(example>=3.4-1e-7)example=-1;
      }else if(demo){
        forward=1;
        if(example<.92&&example+dt>=.92)jumpPulse=true;
        example+=dt;if(example>=2.16)example=-1;
      }
      ctrl.step(dt,{forward,right,
        jump:jumpPulse||actions.up||keys.has('Space'),down:actions.down||keys.has('KeyC'),sprint:demo&&!p.flying||keys.has('ShiftLeft')||keys.has('ShiftRight')||joy.sprint,
        boost:state.ally===2?1.16:state.ally===4&&p.flying?1.27:1});
      jumpPulse=false;
      field.tick(dt,gameTime);
      const angle=rig.yaw-p.yaw-PI;
      const viewer=previous?clamp(-1.14*sin(angle),-.48,.48)*clamp((cos(angle)-.19)*2.15):0;
      expression.tick(dt,{portrait:!!previous,viewer,walk:p.move,run:p.steps?.run,air:p.steps?.air,jump:p.steps?.jump,
        near:!!state.near,flight:p.flying,spell:spellLook,calm,
        fitting:!!rig.outfit,carry:!!rig.outfit?.balance});
      motion?.tick(dt);
      spellLook=0;
    }
  }
  // Only score consecutive, visible work. Ignore loading, modal pauses and
  // suspended tabs. Recovery needs sustained headroom, with a longer retry
  // delay if the previous full-resolution probe failed on this GPU.
  function autoResolution(){
    let slow=0,fast=0,last=0,ready=0,retry=2500,restored=0;
    return (now,low)=>{
      const dt=now-last;
      if(!now||!last||dt<=0||dt>450){
        slow=fast=0;
        if(!now)retry=2500;
        ready=now+900;last=now;
        return low;
      }
      last=now;
      if(now<ready)return low;
      if(!low){
        slow=dt>65?slow+1:Math.max(0,slow-1);
        if(slow<7)return false;
        if(restored&&now-restored<6000)retry=Math.min(60000,retry*3);
        else retry=2500;
        fast=slow=0;ready=now+retry;
        return true;
      }
      fast=dt<=34?fast+dt:Math.max(0,fast-4*dt);
      if(fast<2250)return true;
      slow=fast=0;restored=now;ready=now+1100;
      return false;
    };
  }
  let reduced=false;
  const adapt=autoResolution();
  let quality='auto';
  try{
    const q=localStorage.getItem('starbell.detail');
    if(q==='fine'||q==='light')quality=q;
  }catch{}
  $('detail').value=quality;
  $('detail').onchange=()=>{
    quality=$('detail').value;
    try{localStorage.setItem('starbell.detail',quality);}catch{}
    reduced=false;adapt(0,false);resize();
  };
  let baseFocal,focal,sw=0,sh=0,preview=false,staticChunks=[],staticGlows=[],idleAt=0;
  function resize(){
    const w=max(stage.clientWidth,2),h=max(stage.clientHeight,2),fov=58+clamp((1.1-w/h)*32,0,24);
    if(rig.rehearsal)measurePractice();
    focal=baseFocal=.5*h/Math.tan(PI*fov/360);
    const fine=view.gpu&&quality==='fine';
    const light=quality==='light'||reduced;
    const cap=view.gpu?(light?(touch?890:1280):fine?(touch?2160:3400):touch?1380:2390):light?1100:1660;
    // Supersample small desktop windows within the same pixel budgets.
    // Keep the existing mobile, low-power and CPU fallback targets.
    const sampling=fine?(touch?1.72:2):touch||light?1:view.gpu?1.55:1.28;
    const scale=min(max(devicePixelRatio,sampling),fine?2:light?1.12:1.68,cap/max(w,h),
      Math.sqrt((fine?6750000:light?1520000:3730000)/(w*h)));
    sw=world.width=round(w*scale);sh=world.height=round(h*scale);
    body.dataset.renderTier=!view.gpu?'compat':light?'light':fine?'fine':'standard';
    body.dataset.renderScale=scale.toFixed(3);
    $('detailHelp').textContent=!view.gpu?'当前为兼容渲染。开启浏览器硬件加速可显示完整光影。':
      (quality==='auto'?(reduced?'已临时降低分辨率，流畅后自动恢复':'按设备表现调整'):fine?'提高发丝、冰晶和远景的清晰度':'降低分辨率，让移动更流畅')+'　'+sw+' × '+sh;
    for(const c of [sky,fx]){
      const k=min((fine?2400:light?1280:1820)/max(w,h),max(devicePixelRatio,fine?1.28:1));
      c.width=round(w*k);c.height=round(h*k);
    }
    preview=false;oldSky=null;cam=null;dialogueShot=null;
  }
  function cpu(){
    const next=world.cloneNode(false);world.replaceWith(next);world=next;
    view=adventureRenderer(world,true);body.dataset.renderer='software';resize();
  }
  try{view=adventureRenderer(world);view.prepare?.(env.shadowCasters);body.dataset.renderer=view.gpu?'webgl2':'software';resize();}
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
  const flakes=Array.from({length:matchMedia('(prefers-reduced-motion: reduce)').matches?38:228},()=>[random(),random(),random(),random()*6.28]);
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
        if(l.fir&&cam.behindFirCut?.(l.x,l.y,l.z))continue;
        if(l.nx!=null&&(cam.x-l.x)*l.nx+(cam.z-l.z)*l.nz<-.25)continue;
        const pt=project(l);
        if(pt&&pt[3]<(l.twinkle?165:58)&&pt[2]*l.r>3){
          const [x,y,s,d]=pt;
          if(d<9||l.y>2||d<18||l.twinkle)staticGlows.push({x,y,d,r:min(H*.17,s*l.r),l,seed:l.x*23+l.y*9+l.z*5});
        }
      }
    }
    const sceneTime=gameTime-festivalTime;
    const pulse=sceneTime<7;
    for(const {x,y,d,r,l,seed} of staticGlows){
      if(view.occluded?.(x/W,y/H,d,l.r))continue;
      const treeLight=l.nx!=null||abs(l.x+7.55)<1.3&&abs(l.z-18.6)<1.3;
      const lightUp=treeLight&&state.presents.has(0);
      const beat=sin(t*2.68+seed);
      const sweep=treeLight&&pulse?max(0,1-abs((sceneTime*5)%16-1-l.y)/3):0;
      const strength=(l.twinkle?.038+.018*beat:.046)+(lightUp?.09:0)+sweep*.39;
      if(strength<.085&&d>12)continue;
      ctx.globalAlpha=min(1,strength)*clamp(d*.6);
      if(view.gpu){
        const star=l.twinkle?clamp(max((beat-.81)*4,sweep)):0;
        view.dot(x/W,y/H,d,r*(1.36+sweep)/H,l.c,ctx.globalAlpha*1.22,star,.125+.5*l.r);
        continue;
      }
      halo(x,y,r*(1+sweep*.9),l.c);
      if(l.twinkle&&r>6){
        ctx.globalAlpha*=.67;
        halo(x,y,r*.34,'#fff5b1');
        if(beat>.835||sweep>.33){
          ctx.globalAlpha*=max((beat-.835)*6,sweep);
          spark(x,y,min(7,1+r*.16)*(1+sweep));
        }
      }
    }
    ctx.globalAlpha=.115;
    for(const l of live.lights){
      const pt=project(l);
      if(!pt)continue;
      if(view.gpu)view.dot(pt[0]/W,pt[1]/H,pt[3],min(.12,pt[2]*l.r/H),l.c,.095,.012,.16+.5*l.r);
      else if(!view.occluded(pt[0]/W,pt[1]/H,pt[3],l.r))halo(pt[0],pt[1],min(H*.12,pt[2]*l.r),l.c);
    }
    // Ice dust belongs to the nave, so turning the camera reveals the
    // same little currents suspended between the pillars.
    if(!calm&&p.z< -35&&p.z> -95&&abs(p.x)<19){
      for(let i=0;i<136;i++){
        const u=(i*.61803+t*(.046+.022*cos(i)))%1;
        const x=5.07-8.9*u+.64*sin(i*4.63+t);
        const y=7.84*(1-u)+.23*cos(3.37*i+2*t);
        const z=-56.17-6.95*(i%4)+1.51*u+1.29*sin(i*7.57+t*.49);
        const pt=project({x,y,z});
        if(!pt||pt[3]>27)continue;
        const r=clamp(pt[2]*.14,2,14);
        const pulse=sin(PI*u)*(.55+.45*cos(t*2.94+i*4.1));
        if(view.gpu)view.dot(pt[0]/W,pt[1]/H,pt[3],r/H,'#bef8ff',pulse*1.4,pulse*.7,.012);
        else if(!view.occluded(pt[0]/W,pt[1]/H,pt[3],.05)){
          ctx.globalAlpha=pulse;halo(pt[0],pt[1],r,'#bef8ff');
        }
      }
    }
    // Drifting crystals live in a repeating world volume. As a flake
    // leaves it fades out before wrapping. A roof, tree, post or passing
    // companion occludes the snowfall in the same depth buffer.
    if(view.gpu&&!calm){
      const tile=(r,w)=>r-w*floor(r/w+.5);
      const phase=t*.27;
      const gust=.83*sin(phase)+.29*sin(2.36*phase);
      const limit=cam.mobile?340:520;
      for(let i=0;i<limit;i++){
        const seed=i*2.399963;
        const X=tile(i*9.39122+.23*t+gust+.41*sin(seed+t*.71)-cam.x,22);
        const Z=tile(i*7.7357+.37*sin(seed*3.17+t*.66)-cam.z,22);
        const Y=tile(i*6.19791-t*(.62+.17*(i%5))+.09*sin(seed+t)-cam.y,14);
        const y=cam.y+Y;
        if(y<-.33||X*sy-Z*cy< -1)continue;
        const x=cam.x+X,z=cam.z+Z;
        if(z< -48&&z> -85&&abs(x)<8.58&&y<15)continue;
        const pt=project({x,y,z});
        if(!pt)continue;
        const visibility=clamp((11-max(abs(X),abs(Z)))*.58)*clamp(7-abs(Y))*clamp((pt[3]-.32)*1.63);
        const r=clamp(pt[2]*(.014+.009*(i%3)),1.78,H*.021);
        const glint=(.51+.21*sin(seed*6.74+t*.96))*visibility;
        view.dot(pt[0]/W,pt[1]/H,pt[3],r/H,i%4?'#d7f0ff':'#fff4ef',glint*(cam.macro>.4?.3:1),0,.004);
      }
    }
    view.flush?.();
    // A 3D helix winds up the boughs and scatters above the crown.
    if(pulse&&hypot(p.x+7.55,p.z-18.6)<65){
      for(let i=0;i<85;i++){
        const time=sceneTime-i*.018;
        if(time<0||time>4)continue;
        const angle=time*6+i*.24,v=clamp(time*.52),r=4.15*(1-v)+.42+(time>2?(time-2)*3.2:0);
        const y=12.24*v+(time>2?sin((time-2)*1.51)*(1+i%7)*.46:0);
        const pt=project({x:-7.55+r*cos(angle),y:y+.36,z:18.6+r*sin(angle)});
        if(!pt||view.occluded?.(pt[0]/W,pt[1]/H,pt[3],.2))continue;
        ctx.globalAlpha=clamp(4-time)*.52;
        const k=min(6,pt[2]*.034)+.6;
        halo(pt[0],pt[1],k*5,i%4?'#ffbb32':'#62efff');spark(pt[0],pt[1],k);
      }
    }
    const wrap=v=>v-floor(v);
    for(let i=0;i<(view.gpu?0:flakes.length);i++){
      const [a,b,m,k]=flakes[i],r=.5+H*.0021*m;
      const x=W*wrap(a+.031*sin(k+t*.54)-cam.yaw*.5-p.x*m*.009);
      const y=H*wrap(b+(.02+.038*m)*t+cam.pitch*.9+p.z*.017*m+p.y*.025);
      ctx.globalAlpha=.38+.29*sin(k+1.4*t);
      if(i%9===0){halo(x,y,r*2.9,'#f1faff');}
      else {ctx.fillStyle='#fffcea';ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();}
    }
    // Soft out-of-focus snow drifts across the edges of the lens.
    if(!calm){
      for(let i=0;i<14;i++){
        const [a,b,m,k]=flakes[i];
        const x=wrap(a+.053*sin(k+t*.34)-cam.yaw*.43-p.x*.022);
        const y=wrap(b+(.033+.038*m)*t+cam.pitch*.85+p.z*.028+p.y*.026);
        const edge=clamp((abs(x-.5)-.14)*3+abs(y-.5)*.72);
        const fade=clamp(min(x,y,1-x,1-y)*18);
        const r=H*(.007+.025*m*m);
        ctx.globalAlpha=edge*fade*(.035+.11*(.5+.5*sin(k+.85*t)));
        halo(x*W,y*H,r*1.74,i%4===0?'#ffe3cb':'#ecf6ff');
        ctx.globalAlpha*=.46;
        halo(x*W,y*H,r*.69,'#fbf4ff');
      }
    }
    const phase=gameTime-burstAt;
    if(!cam.speaker&&phase>=0&&phase<2.1){
      const u=phase/2.1;
      for(const [a,b,m,k] of flakes.slice(0,48)){
        const r=(.1+.5*m)*(1-(1-u)**4);
        const x=W/2+cos(k)*r*H,y=H*(.59+sin(k)*r-.18*u);
        ctx.globalAlpha=(1-u)*Math.min(1,u*8)*.72;
        halo(x,y,4+b*13,a>.55?'#ffd997':'#bbe0ed');spark(x,y,1+3.6*b);
      }
    }
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    if(rig.outfit||body.classList.contains('clean')||meeting||skyway.mode)return;
    for(const a of fixed){
      if(field.dist(a)>13||!['npc','letter','gift'].includes(a.type)||a.type==='gift'&&state.presents.has(a.id))continue;
      const pt=project(a,(a.type==='npc'?2.26:1.95)+.068*sin(t*3));
      if(!pt)continue;
      ctx.save();ctx.translate(pt[0],pt[1]);ctx.rotate(PI/4);
      ctx.fillStyle='#ffdd67';ctx.strokeStyle='#794126';ctx.lineWidth=1.8;ctx.fillRect(-6,-6,12,12);ctx.strokeRect(-6,-6,12,12);ctx.restore();
    }
  }
  let previousAscent='';
  function hud(){
    if(rig.outfit)return;
    const mode=skyway.mode;
    const name=!mode?'唤起冰阶':mode==='walk'?'停止引路':mode==='crown'?'漫步下阶':skyway.auto?'停步赏景':mode==='return'?'继续下阶':'继续登阶';
    if(previousAscent!==name){
      $('ascent').querySelector('span').textContent=name;
      $('ascent').setAttribute('aria-label',name);
      $('ascent').title=name+' T';
      $('ascent').classList.toggle('raised',!!mode);
      if(mode==='crown'){notify('星月台 · 自由漫步，或展翼飞向城堡',3100);reward();}
      if(previousAscent==='停止引路'&&skyway.onIce)notify('冰阶正在绽放 · 拖动可环视');
      previousAscent=name;
    }
    const a=state.near;
    $('interact').hidden=!a;
    if(a)$('interact').lastElementChild.textContent=({gift:a===tree?'查看 ':'打开 ',wild:'靠近 ',npc:'交谈 · ',chime:'敲响 ',letter:'打开 ',wish:'许愿 · '}[a.type])+a.name;
    $('amount').textContent=state.fruit;
    const zone=field.region();
    if($('zone').textContent!==zone||lastChart<0){
      $('zone').textContent=zone;
      $('garden').querySelector('span').textContent=zone==='白桦湾'?'返回村口':'前往白桦湾';
      winterMusic.scene(zone==='星霜城'?1:zone==='铃风镇'?0:2);
    }
    if(tracking) {
      const d=field.dist(tracking),a=atan2(tracking.x-p.x,p.z-tracking.z)-rig.yaw,angle=atan2(sin(a),cos(a));
      $('route').lastElementChild.textContent=(angle<-.24?'◂  ':'')+tracking.name+' · '+round(d)+' 米'+(angle>.24?'  ▸':'');
      if(d<2.25){tracking=null;$('route').hidden=true;notify('已到达标记附近');}
    }
    if(gameTime-lastChart>.085||lastChart<0) {
      $('openMap').style.setProperty('--heading',-rig.yaw+'rad');
      atlas($('mini'),p,rig.yaw,tracking,true,field.visible());lastChart=gameTime;
    }
    if(gameTime>5.8||p.speed>.3)body.classList.add('walking');
    body.classList.toggle('resting',drawer.hidden&&!(rehearsal&&sideSaved)&&gameTime-lastInput>6&&!tracking&&!state.near&&!skyway.mode&&!p.flying&&!panel.open&&!meeting);
    if(gameTime-lastSave>5){lastSave=gameTime;field.save();}
  }
  let lastFrame=0;
  function sceneCamera(){
    if(rig.outfit)return outfitCamera();
    if(meeting?.type==='npc'){
      // Frame after text and actions have been laid out. Leave the orbit,
      // tracking and portrait cameras untouched until the conversation ends.
      if(!dialogueShot)dialogueShot=ctrl.dialogueCamera(meeting,eyeHeight[meeting.id],
        stage.clientWidth,stage.clientHeight,$('meeting').offsetTop);
      return {...dialogueShot};
    }
    // Frame the unoccluded portion of the stage. On a phone the toolbar
    // sits above the subject, including in short landscape viewports.
    const wing=rig.rehearsal==='wing';
    const span=wing?min(1,(p.motion?.deploy??(p.flying?1:0))*1.22):0;
    const practiceLens=rig.rehearsal&&min((stage.clientHeight-practiceInset)*(.91-.29*span),
      stage.clientWidth*(wing?1.06-.666*span:rig.rehearsal==='hair'?.85:1.54));
    const next=ctrl.camera(practiceLens||baseFocal);
    if(rig.rehearsal&&practiceInset)next.pitch+=atan2(.5*practiceInset,next.focal);
    const ease=u=>clamp(u)**2*(3-2*clamp(u));
    // Use a slightly off-centre view at the village gate on narrow screens.
    // This leaves room for the fir without changing the player's direction.
    const opening=(skyway.onIce?0:1)*ease((.69-stage.clientWidth/stage.clientHeight)*4.45)
      *ease(1-hypot(p.x,p.z-37)/7)*ease((cos(next.yaw)-.5)*2);
    next.yaw-=.124*opening;
    // Bring the western spires into the vertical crop of a phone.
    const narrow=ease((1.35-stage.clientWidth/stage.clientHeight)*1.35);
    if(previous){
      // Leave the breezy side of the silhouette in frame. Portrait
      // phones have less room for the trailing tresses, so centre the gaze.
      next.yaw-=.091*(1-.94*narrow)*next.macro;
      next.pitch-=(.047-.019*narrow)*next.macro;
      next.focal*=1+(.405-.296*narrow)*next.macro;
    }
    if(sideSaved&&!rig.rehearsal)next.yaw+=.069*(1-.72*narrow);
    const lakeside=ease((14-env.garden.distance(p.x,p.z))/10)*ease((rig.distance-3.4)/2.3);
    next.yaw-=.156*narrow*lakeside*ease((cos(next.yaw+.173)-.59)*2.439);
    // The crown is high overhead at the gift table. Follow the light up,
    // then return to the user's original camera. Any move cancels the assist.
    const age=gameTime-festivalTime;
    if(watchStar&&age<6.6){
      const amount=ease(age/1.75)*ease((6.6-age)/1.36);
      const dx=-7.55-next.x,dz=next.z-18.6;
      const delta=atan2(dx,dz)-next.yaw;
      next.yaw+=atan2(sin(delta),cos(delta))*amount;
      const aim=atan2(6.66-next.y,hypot(dx,dz));
      next.pitch+=(aim-next.pitch)*amount;
    }
    body.classList.toggle('looking',watchStar&&age<6.3);
    return next;
  }
  function draw(ms){
    const t=ms*.001,next=sceneCamera();
    const zoomed=next.focal!==focal;
    focal=next.focal;
    const turn=zoomed||!cam||next.yaw!==cam.yaw||next.pitch!==cam.pitch;
    let moved=turn||!cam||next.x!==cam.x||next.y!==cam.y||next.z!==cam.z;
    if(moved&&cam)idleAt=ms;
    cam=next;cam.mobile=touch;cam.light=quality==='light'||reduced;cam.balance??=0;
    if(!view.gpu){
      const low=idleAt>0&&ms-idleAt<220;
      if(preview!==low){
        const k=low?.64:1;
        world.width=round(sw*k);world.height=round(sh*k);preview=low;moved=true;
      }
    }
    if(turn||!oldSky){
      drawSky(sky,{...cam,fine:view.gpu&&quality==='fine',focal:focal*sky.height/stage.clientHeight});oldSky=true;
    }
    animateSky(sky,t);
    cam.focal=focal*world.height/stage.clientHeight;cam.time=t;cam.focus=view.gpu?(cam.speaker||p):null;
    if(frostWave&&!cam.speaker){
      const age=gameTime-frostWave.start;
      if(age>=1.95)frostWave=null;
      else cam.spell={...frostWave,age};
    }
    cam.calm=calm;
    // Refresh the eye and cheek paints only if her face can be seen.
    if(!cam.speaker&&(sin(p.yaw)*(cam.x-p.x)-cos(p.yaw)*(cam.z-p.z)>-.36||previous)){
      cam.expression=p.acting;
    }
    if(moved)staticChunks=env.visible(cam,world.width,world.height);
    if(view.gpu)env.mirrors(cam,world.width,world.height);
    const idle=cam.speaker&&!calm?max(0,t-dialogueStart):0;
    if(rig.outfit)for(const member of p.party)member.visible=false;
    live.reset();field.draw(live,cam,gameTime+idle);
    try{view.draw(cam,[...staticChunks,live.build()]);}
    catch(e){if(!view.gpu)throw e;console.warn(e);cpu();draw(ms);return;}
    effects(t,moved);hud();
  }
  // A 16 ms gate drops every other refresh at 75/90 Hz and two out
  // of three at 144 Hz. Give motion the nearest useful display beat
  // and keep it through the hair's follow-through. Simulation still
  // advances in seconds, with substeps of at most 1/60 s.
  let lastMotion=-Infinity;
  function tick(ms){
    if(example>=0||jumpPulse||p.steps?.jump||!p.grounded||p.speed>.025)lastMotion=gameTime;
    const moving=!calm&&!reduced&&gameTime-lastMotion<1.2;
    const interval=!view.gpu?1000/32:moving?1000/105:1000/63;
    if(!document.hidden&&!panel.open&&ms-lastFrame>=interval){
      // Sustain the full lighting model on slower GPUs at a smaller viewport.
      if(view.gpu&&quality==='auto'){
        const next=adapt(ms,reduced);
        if(next!==reduced){reduced=next;resize();}
      }
      lastFrame=ms;advance();draw(ms);
    }
    else if(document.hidden||panel.open)adapt(0,reduced);
    requestAnimationFrame(tick);
  }
  for(const event of ['pointermove','pointerdown','keydown','wheel','focusin'])addEventListener(event,wake,{passive:true});
  refresh();field.tick(0,0);
  // Open the same reversible camera as V without changing the saved pose.
  if(rehearsal)firstMark();
  else if(launch==='dress')dressing.open();
  else if(launch==='outfit'||launch==='wardrobe'){
    const look=query.get('look')??document.documentElement.dataset.look;
    outfit(look==='shoes'||look==='pocket'?look:look==='balance');
    if(launch==='wardrobe'&&rig.outfit){
      const preview=styles.find(([id])=>id===query.get('style'));
      if(preview){
        const saved=clothes.current();
        if(Object.keys(saved).some(part=>saved[part]!==preview[2][part])){
          beforePreview=saved;
          clothes.wear(preview[2]);
        }
      }
      showCloset(true);
      rig.outfit.drawer=1;
    }
  }
  else if(launch==='portrait'){
    if((query.get('scene')??document.documentElement.dataset.scene)==='lake')lakePortrait();
    else portrait();
  }
  draw(performance.now());
  $('load').remove();body.dataset.ready='yes';requestAnimationFrame(tick);
})();
