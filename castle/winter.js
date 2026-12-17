(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const rooms = Array.from(document.querySelectorAll('.vista'));
  const scenes = [
    ['进入城堡','轻触画面，绽放冰晶','极光冰桥'],
    ['登上星台','轻触恋人，唤来光蝶','水晶舞厅'],
    ['许个心愿','轻触夜空，召唤流星','许愿星台'],
    ['返回冰桥','轻触树下的礼物，拆开来信','圣诞雪村']
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const audio = window.winterMusic;
  const magic = window.winterMagic;
  let room = 0, sound = false, switching = false, timer, previousURL, snapping = false;
  const say = (s,ms=2500) => {
    clearTimeout(timer);
    $('message').textContent = s;
    $('message').classList.add('visible');
    timer = setTimeout(() => $('message').classList.remove('visible'),ms);
  };
  const storeKey = 'winter.falling-star';
  const lastWish = () => { try { return localStorage.getItem(storeKey) || ''; } catch { return ''; } };
  function show(id) {
    if (switching || snapping || document.querySelector('dialog[open]')) return;
    $(id).showModal();
    if (id === 'wish') {
      $('words').value = lastWish();
      $('words').setCustomValidity('');
      $('words').focus();
    }
  }
  for (const d of document.querySelectorAll('dialog')) {
    const panel = d.firstElementChild;
    panel.prepend($('trim').content.cloneNode(true));
    panel.querySelector('.close').type = 'button';
    panel.querySelector('.close').onclick = () => d.close();
    d.onclick = e => { if (e.target === d) d.close(); };
  }
  $('mapBtn').onclick = () => show('map');
  $('letterBtn').onclick = () => { show('letter'); audio?.chime(1); };
  $('map').querySelectorAll('[data-go]').forEach(element => {
    element.onclick = () => { $('map').close(); travel(+element.dataset.go); };
  });
  function load(img) {
    const source=img.parentNode.querySelector('source[data-srcset]');
    if (source && !source.srcset) source.srcset=source.dataset.srcset;
    if (img.complete && img.naturalWidth) return Promise.resolve();
    if (img.dataset.src && (img.complete || !img.getAttribute('src'))) img.src = img.dataset.src;
    return img.decode ? img.decode() : new Promise((resolve,reject) => {
      img.addEventListener('load',resolve,{once:true});
      img.addEventListener('error',reject,{once:true});
    });
  }
  const prepare = n => Promise.all([load(rooms[n].querySelector('img')),n===1 ? load($('dancers')) : null]);
  function ahead(n) {
    if (navigator.connection?.saveData || n >= 3) return;
    const preload = () => prepare(n).catch(()=>{});
    if (window.requestIdleCallback) requestIdleCallback(preload,{timeout:1600});
    else setTimeout(preload,450);
  }
  const palace = $('palace');
  palace.onerror = () => {
    if (palace.dataset.tried) {say('冰宫画面加载失败，请刷新重试。',7000);return;}
    palace.dataset.tried = '1';
    const alt = palace.currentSrc.includes('portrait')?'palace':'portrait';
    palace.parentNode.querySelector('source')?.remove();
    palace.src='./assets/'+alt+'.webp';
  };
  if (palace.complete && !palace.naturalWidth) palace.onerror();
  if (location.hash!=="#snow-village") {
    if (palace.complete) ahead(1);
    else palace.addEventListener('load',()=>ahead(1),{once:true});
  }

  async function travel(n) {
    if (switching || snapping || n === room || !rooms[n]) return;
    switching = true;
    $('action').disabled = true;
    const waiting = setTimeout(()=> { $('actionText').textContent='正在前往'; },550);
    let deadline;
    try {
      await Promise.race([prepare(n),new Promise((_,reject)=>{deadline=setTimeout(reject,16000);})]);
      clearTimeout(waiting);
      $('actionText').textContent=scenes[room][0];
      audio?.chime(n);
      const moving = !reduced.matches && !!$('art').animate;
      if (moving) {
        magic?.portal();
        const gate=$('veil').animate([
          {opacity:0,clipPath:'circle(0% at 50% 54%)'},
          {opacity:.4,clipPath:'circle(17% at 50% 54%)',offset:.64},
          {opacity:1,clipPath:'circle(80% at 50% 54%)'}
        ],{duration:640,easing:'ease-in',fill:'forwards'});
        await gate.finished;
        $('veil').style.opacity=1;
        gate.cancel();
      }
      rooms[room].classList.remove('active');
      rooms[room].setAttribute('aria-hidden','true');
      room=n;
      rooms[n].classList.add('active');
      rooms[n].removeAttribute('aria-hidden');
      $('pair').hidden=n!==1;
      $('hint').textContent=scenes[n][1];
      document.body.dataset.scene=n;
      document.title=scenes[n][2]+' · 冰雪奇境';
      for (const b of document.querySelectorAll('[data-go]')) {
        if (+b.dataset.go === room) b.setAttribute('aria-current','location');
        else b.removeAttribute('aria-current');
      }
      audio?.scene(n===3 ? 0 : n);
      magic?.setScene(n);
      if (moving) {
        $('veil').style.opacity=0;
        $('veil').animate([{opacity:1},{opacity:0}],{duration:820,easing:'ease-out'});
      }
      ahead(n+1);
    } catch {
      say('通往'+scenes[n][2]+'的路暂时封住了，请再试一次。',3800);
    } finally {
      clearTimeout(deadline); clearTimeout(waiting);
      $('actionText').textContent=scenes[room][0];
      $('action').disabled=switching=false;
    }
  }
  $('action').onclick=()=>room===2 ? show('wish') : travel(room===3 ? 0 : room+1);
  if (location.hash==='#snow-village') {
    // A context creation failure leads here from the three.js village.
    const fallback=$('map').querySelector('a[href^="./village.html"]');
    if (fallback) {
      fallback.dataset.go='3';
      fallback.onclick=e=>{ e.preventDefault();$('map').close();travel(3); };
    }
    travel(3).then(()=>{
      if(room===3) say('已切换到绘本雪村。');
      try {history.replaceState(null,'',location.pathname+location.search);} catch {}
    });
  }
  $('words').oninput=()=>$('words').setCustomValidity('');
  $('wishForm').onsubmit = e => {
    e.preventDefault();
    const words=$('words').value.trim();
    if (!words) { $('words').setCustomValidity('先写下一句话吧。'); $('words').reportValidity(); return; }
    let saved=true;
    try { localStorage.setItem(storeKey,words); } catch { saved=false; }
    $('wish').close();
    magic?.launch(); audio?.chime(3);
    say(saved?'星灯升起了，愿你所愿成真。':'星灯已放飞，浏览器未能保存愿望。',2800);
  };
  const tool = (button,label,icon,pressed) => {
    button.title=label;
    button.setAttribute('aria-label',label);
    button.querySelector('use').setAttribute('href','#'+icon);
    if (pressed!==undefined) button.setAttribute('aria-pressed',pressed);
  };
  $('musicBtn').onclick = async function() {
    if (sound) { audio.stop(); sound=false; }
    else {
      this.disabled=true;
      sound=!!await audio?.start();
      this.disabled=false;
      if (!sound) say('请允许浏览器播放声音后重试。');
    }
    tool(this,sound?'关闭音乐':'开启音乐',sound?'note':'soundOff',sound);
  };
  const weather = () => {
    const enabled = magic?.snow;
    tool($('snowBtn'),enabled?'关闭飘雪':'开启飘雪','snow',!!enabled);
  };
  $('snowBtn').onclick=()=>{
    if (!magic) return say('浏览器暂时无法绘制雪花。');
    magic.snow=!magic.snow;
    weather();
    say(magic.snow?'飘雪已开启':'飘雪已关闭',1200);
  };
  weather();
  reduced.addEventListener?.("change",weather);
  const full=$('fullBtn');
  full.hidden=!document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {say('当前浏览器暂不支持全屏。');}
  };
  document.addEventListener('fullscreenchange',()=>tool(full,document.fullscreenElement?'退出全屏':'全屏',document.fullscreenElement?'collapse':'expand'));

  // Recompose the exact visible crop, independently of browser UI and dialogs.
  function postcard() {
    const c=document.createElement('canvas'), w=innerWidth, h=innerHeight;
    const ratio=Math.min(2,2400/Math.max(w,h));
    c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
    const ctx=c.getContext('2d');ctx.scale(ratio,ratio);
    const img=rooms[room].querySelector('img');
    const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    const anchor=parseFloat(getComputedStyle(img).objectPosition.split(' ')[1])/100;
    ctx.drawImage(img,(w-iw)*.5,(h-ih)*anchor,iw,ih);
    if (room===1) {
      const r=$('dancers').getBoundingClientRect();
      ctx.save();
      ctx.translate(r.left,r.bottom);
      ctx.scale(1,-1);
      ctx.globalAlpha=.17;
      ctx.drawImage($('dancers'),0,0,r.width,r.height);
      ctx.restore();
      ctx.drawImage($('dancers'),r.left,r.top,r.width,r.height);
    }
    ctx.drawImage($('magic'),0,0,w,h);
    const tint=ctx.createLinearGradient(0,h*.81,0,h);
    tint.addColorStop(0,'#00104000'); tint.addColorStop(1,'#041436b0');
    ctx.fillStyle=tint;ctx.fillRect(0,h*.81,w,h*.19);
    ctx.textAlign='center';ctx.fillStyle='#fff5de';ctx.shadowColor='#08265d';ctx.shadowBlur=10;
    const size=Math.max(18,Math.round(Math.min(w*.05,h*.034)));
    ctx.font='500 '+size+'px "Songti SC","Noto Serif CJK SC",serif';
    ctx.fillText('永 远 爱 小 张',w*.5,h-size*1.85);
    ctx.font=Math.round(size*.5)+'px Georgia,serif';
    ctx.fillText('W I N T E R    W O N D E R L A N D',w*.5,h-size*.83);
    return c;
  }
  $('cameraBtn').onclick=async function() {
    if (switching || this.disabled) return;
    this.disabled=snapping=true;
    const feedback=setTimeout(()=>say('正在冲洗照片…',6000),240);
    try {
      await prepare(room);
      const file=await new Promise(resolve=>postcard().toBlob(resolve,'image/jpeg',.95));
      if (!file) throw Error('Image unavailable');
      if (previousURL) URL.revokeObjectURL(previousURL);
      previousURL=URL.createObjectURL(file);
      $('postcard').src=$('download').href=previousURL;
      $('download').download='冰雪奇境-'+scenes[room][2]+'.jpg';
      $('message').classList.remove('visible');
      snapping=false;show('photoDialog');
    } catch {say('照片没有拍好，请稍后再试。');}
    finally {clearTimeout(feedback);this.disabled=snapping=false;}
  };
  let pen;
  const inside=(e,x,y,rx,ry)=>Math.abs(e.clientX/innerWidth-x)<rx&&Math.abs(e.clientY/innerHeight-y)<ry;
  function gate(e) {
    if (room!==0) return false;
    const portrait=matchMedia('(max-aspect-ratio:4/5)').matches;
    const height=Math.max(innerHeight,innerWidth*(portrait?1823/863:941/1672));
    const center=height*(portrait ? 0.52 : .554)+(innerHeight-height)*(portrait ? 0.46 : .05);
    return inside(e,.5,center/innerHeight,Math.max(30,height*.052)/innerWidth,Math.max(32,height*.069)/innerHeight);
  }
  function presents(e) {
    if(room!==3) return false;
    const narrow=matchMedia('(max-aspect-ratio:4/5)').matches;
    const height=Math.max(innerHeight,innerWidth*(narrow?1.5:941/1672));
    const center=.5+(narrow ? .078 : .126)*height/innerHeight;
    return inside(e,.5,center,.135*height/innerWidth,Math.max(28,height*.05)/innerHeight);
  }
  const orb=e=>room===2&&inside(e,.5,.48,Math.max(.077,.13*innerHeight/innerWidth),.14);
  const world=$('world');
  world.onpointerdown=e=>{
    if (!e.isPrimary || e.button!==0 || switching) return;
    pen={x:e.clientX,y:e.clientY};
    world.setPointerCapture(e.pointerId);
    magic?.touch(pen.x,pen.y);
  };
  world.onpointermove=e=>{
    if (switching) return;
    world.style.cursor=gate(e)||orb(e)||presents(e)?'pointer':'crosshair';
    magic?.trail(e.clientX,e.clientY,!!pen);
  };
  world.onpointercancel=()=>{pen=null;};
  world.onpointerup=e=>{
    if (!pen || !e.isPrimary) return;
    const {x,y}=pen;pen=null;
    if (Math.hypot(x-e.clientX,y-e.clientY)>11) return;
    if (presents(e)) {show('letter');audio?.chime(1);return;}
    if (gate(e)) return travel(1);
    if (orb(e)) return show('wish');
    magic?.cast(x,y);
    audio?.chime(Math.floor(x/innerWidth*4));
  };
  window.addEventListener('keydown',e=>{
    if (document.querySelector('dialog[open]') || switching || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key==='Escape' && room && !document.fullscreenElement) travel(room===3 ? 0 : room-1);
    if (e.code==='KeyM') $('musicBtn').click();
    if (e.code==='KeyC') $('cameraBtn').click();
    if (e.key===' ' && e.target===document.body) { e.preventDefault();magic?.cast(innerWidth*.5,innerHeight*.45);audio?.chime(room); }
  });
})();
