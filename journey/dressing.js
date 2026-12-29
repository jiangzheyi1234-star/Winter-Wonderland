'use strict';
// A fitting is a transaction. Only the confirmation button changes the
// player's everyday outfit. The collection is independent of journey saves.
window.createDressingRoom=function({clothes,styles,enter,leave,preview,look,air}){
  const $=id=>document.getElementById(id);
  const tabs={coat:'外套',pants:'裤装',shoes:'鞋履',scarf:'围巾'};
  const parts=Object.keys(tabs),bookKey='starbell.lookbook.1';
  const compact=matchMedia('(max-aspect-ratio:1/1), (max-height:610px), (max-width:810px)');
  const root=$('dressRoom'),gallery=$('dressStyles');
  const same=(a,b)=>parts.every(k=>a[k]===b[k]);
  const pieces=s=>parts.map(k=>clothes.items[k].find(x=>x.id===s?.[k]));
  const heart='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20.8 4.2 13C-2.2 6.1 6.2-.4 12 6.4 17.8-.4 26.2 6 19.8 13Z"/></svg>';
  const tick='<svg class="dressTick" aria-hidden="true" viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>';
  const make=(s,cls,title)=>{
    const el=document.createElement(s);el.className=cls;
    if(title)el.textContent=title;
    if(s==='button')el.type='button';
    return el;
  };
  const pressed=(el,b)=>el.setAttribute('aria-pressed',String(b));
  let original,draft,part='coat',collection=[],saved=false,compare=false,priorFocus;
  let timer;
  function message(text){
    clearTimeout(timer);$('dressNote').textContent=text;
    timer=setTimeout(()=>{$('dressNote').textContent=''},2500);
  }
  function readBook(){
    const looks=[];
    try{
      const list=JSON.parse(localStorage.getItem(bookKey));
      if(Array.isArray(list))for(const set of list){
        if(pieces(set).every(Boolean)&&!looks.some(x=>same(x,set)))
          looks.push(Object.fromEntries(parts.map(k=>[k,set[k]])));
      }
    }catch{}
    return looks;
  }
  function storeBook(note){
    try{localStorage.setItem(bookKey,JSON.stringify(collection));message(note)}
    catch{message('收藏仅本次有效')}
    mark();if(saved)showBook();
  }
  function saveFavourite(){
    const i=collection.findIndex(x=>same(x,draft));
    if(i===-1)collection.unshift({...draft});
    else collection.splice(i,1);
    storeBook(i===-1?'已加入收藏':'已取消收藏');
  }
  const poseButtons=Array.from(root.querySelectorAll('[data-pose]'));
  let lens='front';
  function selectPose(name){
    lens=name;look(name);
    for(const b of poseButtons)pressed(b,b.dataset.pose===name);
  }
  for(const b of poseButtons)b.onclick=()=>selectPose(b.dataset.pose);
  $('dressWind').hidden=!air;
  $('dressWind').onclick=()=>{
    const off=air();
    pressed($('dressWind'),off);
    message(off?'已停风':'已恢复湖风');
  };
  const cards=[],buttons=[];
  function mark(){
    for(const [button,set] of cards)pressed(button,same(set,draft));
    for(const [button,k,id] of buttons)pressed(button,draft[k]===id);
    const count=collection.length;
    $('dressCount').textContent=count?' · '+count:'';
    const favourite=collection.some(x=>same(x,draft));
    $('dressPin').disabled=compare;
    pressed($('dressPin'),favourite);
    $('dressPin').title=favourite?'取消收藏':'收藏这套搭配';
    $('dressPin').setAttribute('aria-label',$('dressPin').title);
    $('dressReset').disabled=same(draft,original);
    $('dressCompare').disabled=same(draft,original);
    pressed($('dressCompare'),compare);
    const label=compare?'看试穿':'看原搭配';
    $('dressCompareText').textContent=label;$('dressCompare').setAttribute('aria-label',label);
    $('dressCompare').title=label;
    $('dressApply').disabled=compare;
  }
  function change(set,focus){
    compare=false;draft=clothes.wear({...draft,...set});
    if(lens==='shoes'&&!['shoes','pants'].includes(focus)||lens==='close'&&focus!=='scarf')
      selectPose('front');
    preview();mark();
    if(saved)showBook();
  }
  for(const [id,name,set] of [...styles].reverse()){
    const b=make('button','dressStyle');
    const img=make('img','');img.src=window.dressPlates[id];img.alt='';img.draggable=false;
    b.append(img,make('span','',name));b.insertAdjacentHTML('beforeend',tick);
    b.dataset.ensemble=id;b.title=pieces(set).map(item=>item.title).join(' · ');
    b.onclick=()=>change(set);
    gallery.append(b);cards.push([b,set]);
  }
  const groups=[];
  for(const [k,name] of Object.entries({all:'套装',...tabs})){
    const tab=make('button','dressTab',name);
    tab.dataset.category=k;
    tab.onclick=()=>choosePart(k);
    $('dressTabs').append(tab);
    const row=k==='all'?gallery:make('div','dressItems');
    if(k!=='all'){
      row.setAttribute('role','group');row.setAttribute('aria-label',name);
      for(const {id,title} of clothes.items[k]){
        const b=make('button','dressPiece');
        b.dataset.piece=id;b.dataset.slot=k;
        b.append(garmentIcon(id),make('span','',title));
        b.insertAdjacentHTML('beforeend',tick);
        b.onclick=()=>change({[k]:id},k);row.append(b);buttons.push([b,k,id]);
      }
      $('dressGoods').append(row);
    }
    groups.push([k,tab,row]);
  }
  function choosePart(k){
    part=(k==='all'&&!compact.matches)?'coat':k;
    for(const [id,b,row] of groups){
      pressed(b,part===id);
      row.hidden=id!==part&&(id!=='all'||compact.matches);
    }
  }
  function showBook(){
    const pane=$('dressBook');pane.replaceChildren();
    if(!collection.length){
      const empty=make('div','dressEmpty');
      empty.innerHTML=heart;
      empty.append(make('strong','','还没有收藏的搭配'),make('span','','点下方爱心，收好这一身。'));
      pane.append(empty);return;
    }
    collection.forEach((set,index)=>{
      const b=make('button','savedLook'),icons=make('span','savedPieces');
      const list=pieces(set),name=styles.find(a=>same(a[2],set))?.[1]||list[0].title+' · '+list[1].title;
      const label=make('span','savedName',name);
      label.append(make('small','',list.slice(2).map(x=>x.title).join('　')));
      for(const item of list)icons.append(garmentIcon(item.id));
      b.append(icons,label);b.dataset.savedLook=index;
      pressed(b,same(draft,set));
      b.onclick=()=>{change(set);toggleBook(false);$('dressLibrary').focus()};
      const row=make('div','savedRow'),remove=make('button','removeLook');
      remove.setAttribute('aria-label','取消收藏 '+name);remove.title='取消收藏';remove.innerHTML=heart;
      remove.onclick=()=>{collection.splice(index,1);storeBook('已取消收藏');$('dressLibrary').focus()};
      row.append(b,remove);pane.append(row);
    });
  }
  function toggleBook(on){
    saved=on;
    $('dressLibraryText').textContent=on?'继续搭配':'我的收藏';
    pressed($('dressLibrary'),on);
    $('dressShop').hidden=on;$('dressBook').hidden=!on;
    if(on)showBook();
  }
  $('dressLibrary').onclick=()=>toggleBook(!saved);
  $('dressPin').innerHTML=heart;$('dressPin').onclick=saveFavourite;
  $('dressCompare').onclick=()=>{
    compare=!compare;
    clothes.wear(compare?original:draft);preview();mark();
  };
  $('dressReset').onclick=()=>{change(original);message('已还原搭配')};
  const active=()=>!root.hidden;
  function open(){
    if(active())return;
    original=clothes.current();priorFocus=document.activeElement;
    if(!enter())return;
    draft={...original};compare=false;message('');
    document.body.classList.add('dressing');root.hidden=false;
    toggleBook(false);choosePart(compact.matches?'all':'coat');
    selectPose('front');mark();pressed($('dressWind'),$('stillAir').getAttribute('aria-pressed')==='true');
    $('dressTitle').tabIndex=-1;$('dressTitle').focus({preventScroll:true});
  }
  function close(commit=false){
    if(!active())return;
    clothes.wear(commit?draft:original);
    root.hidden=true;document.body.classList.remove('dressing');
    leave(commit);message('');
    if(priorFocus?.getClientRects().length)priorFocus.focus({preventScroll:true});
  }
  $('dressExit').onclick=()=>close();
  $('dressApply').onclick=()=>close(true);
  $('dressOpen').onclick=$('dressGuide').onclick=open;
  collection=readBook();
  compact.addEventListener('change',()=>{if(active())choosePart(part)});
  return {get active(){return active()},open,close,scene:$('dressScene'),
    key(e){
      if(e.code==='Escape'||e.code==='KeyU'){
        e.preventDefault();
        if(!e.repeat){if(saved)toggleBook(false);else close()}
      }else if(e.key==='Tab'){
        const focusable=[...root.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
        const first=focusable[0],last=focusable.at(-1);
        if(!root.contains(document.activeElement)||document.activeElement===$('dressTitle')||e.shiftKey&&document.activeElement===first||
           !e.shiftKey&&document.activeElement===last){
          e.preventDefault();(e.shiftKey?last:first).focus();
        }
      }
    }
  };
};
