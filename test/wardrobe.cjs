'use strict';
// node test/wardrobe.cjs [--source DIR] [--offline exported-outfit.html]
// WINTER_BASE_URL, WINTER_CHROME, WINTER_OFFLINE and WINTER_REPORT_DIR mirror outfit-view.cjs.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const arg=name=>{const i=process.argv.indexOf(name);if(i>0)return process.argv[i+1]};
const here=path.resolve(__dirname,'..'),root=arg('--source')||(fs.existsSync(path.join(here,'index.html'))?here:path.join(here,'snow-closet'));
const site=process.env.WINTER_BASE_URL||pathToFileURL(path.resolve(root,'index.html')).href;
const standalone=arg('--offline')||process.env.WINTER_OFFLINE,report=process.env.WINTER_REPORT_DIR;
const store='starbell.wardrobe.1',journey='aurora.pals.journey.1';
const save={x:0,z:37,yaw:1.278,fruit:17,friends:[0,3]};
if(report)fs.mkdirSync(report,{recursive:true});

function instrument({journey,save}){
  if(!localStorage.getItem(journey))localStorage.setItem(journey,JSON.stringify(save));
  localStorage.setItem('starbell.detail','fine');
  // Hold the simulation clock while comparing clothing. Feed the actual game
  // tick, not a substitute renderer. Read before WebGL discards its buffer.
  let now=1000,stamp=1000,next,prev;
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>{if(fn.name!=='tick')return raf(fn);next=fn;return -1};
  performance.now=()=>now;
  // The lake's animated shader also consumes the RAF timestamp. Lock it to
  // the same simulation time so a moving reflection can't pass a dye test.
  let renderer;
  Object.defineProperty(window,'adventureRenderer',{configurable:true,get:()=>renderer,set:make=>{
    renderer=(...args)=>{
      const view=make(...args),draw=view.draw;
      view.draw=(cam,...rest)=>{cam.time=now*.001;return draw.call(view,cam,...rest)};
      return view;
    };
  }});
  window.wardrobeFrame=({advance=0,sample=false})=>{
    do{
      const dt=Math.min(advance,350);advance-=dt;now+=dt;stamp+=Math.max(dt,36);
      const fn=next;next=null;fn(stamp);
    }while(advance>0);
    if(!sample)return;
    const canvas=document.getElementById('world'),gl=canvas.getContext('webgl2');
    const w=canvas.width,h=canvas.height,pixels=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL frame read failed');
    let changed=0,lit=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i]+pixels[i+1]+pixels[i+2]>45)lit++;
      if(prev&&Math.abs(prev[i]-pixels[i])+Math.abs(prev[i+1]-pixels[i+1])+Math.abs(prev[i+2]-pixels[i+2])>32)changed++;
    }
    prev=pixels;
    return {w,h,changed,lit};
  };
}
async function visit(browser,phone,offline=false){
  const tag=offline?'offline':phone?'phone':'desktop';
  const url=new URL(offline?pathToFileURL(path.resolve(standalone)).href:site);
  if(!offline)url.searchParams.set('view','outfit');
  const viewport=phone?{width:390,height:844}:{width:1280,height:720};
  const page=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,deviceScaleFactor:1,offline:url.protocol==='file:'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|shader.*error/i.test(m.text()))errors.push(m.text().slice(0,190))});
  if(url.protocol==='file:')page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const loc=q=>page.locator(q),pick=q=>phone?loc(q).tap():loc(q).click();
  const frame=(advance=0,sample=false)=>page.evaluate(a=>window.wardrobeFrame(a),{advance,sample});
  const panel=loc('#closetPanel');
  const shot=async name=>{if(report)await page.screenshot({path:path.join(report,tag+'-'+name+'.png')})};
  const open=async()=>{
    const opening=!await panel.isVisible();
    if(opening)await pick('#closetToggle');
    await panel.waitFor({state:'visible'});
    assert.equal(await loc('#closetToggle').getAttribute('aria-expanded'),'true');
    if(opening)await frame(800); // Let the portrait camera clear the drawer.
  };
  const close=async()=>{
    if(await panel.isVisible())await pick('#closetToggle');
    await panel.waitFor({state:'hidden'});
    assert.equal(await loc('#closetToggle').getAttribute('aria-expanded'),'false');
  };
  const resize=async size=>{
    await page.setViewportSize(size);
    // The asynchronous resize event clears all three canvases. Dispatch
    // a controlled game tick only after the new viewport is committed.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const s=await frame(120,true);
    assert.ok(Math.abs(s.w/s.h-size.width/size.height)<.01&&s.lit>s.w*s.h*.04,'empty resized frame');
  };
  const state=async(coat,scarf,persist=true)=>{
    const current=await page.evaluate(()=>window.snowWardrobe.current());
    assert.deepEqual({coat:current.coat,scarf:current.scarf},{coat,scarf});
    if(persist){
      const value=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),store);
      assert.deepEqual({coat:value?.coat,scarf:value?.scarf},{coat,scarf},'wardrobe storage');
    }
  };
  const selected=async(coat,scarf)=>{
    for(const [key,id] of Object.entries({coat,scarf})){
      const pressed=loc('button[data-'+key+'][aria-pressed="true"]');
      assert.equal(await pressed.count(),1,key+' selection count');
      assert.equal(await pressed.getAttribute('data-'+key),id);
    }
  };
  const layout=async()=>{
    const hidden=await page.evaluate(()=>{
      const issues=[];
      for(const el of document.querySelectorAll('#closetPanel, #closetPanel button, #closetToggle, #outfitBar, #outfitBar button')){
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height)continue;
        const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
        if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
            (el.tagName==='BUTTON'&&(!top||!el.contains(top))))issues.push([el.id||el.textContent.trim(),r.toJSON()]);
      }
      return issues;
    });
    assert.deepEqual(hidden,[],tag+' controls clipped or covered');
  };
  const ready=async(selector='#closetToggle')=>{
    await page.waitForFunction(()=>document.body?.dataset.ready==='yes',null,{timeout:45000});
    assert.equal(await page.evaluate(()=>document.body.dataset.renderer),'webgl2');
    await loc(selector).waitFor({state:'visible'});
    await frame(80);
  };
  const change=async(key,value,coat,scarf)=>{
    await open();await pick('button[data-'+key+'="'+value+'"]');
    await state(coat,scarf);await open();await selected(coat,scarf);
  };
  const camera=async(id,coat,scarf)=>{
    await close();const q='[data-look="'+id+'"]';await pick(q);await frame(800);
    assert.equal(await loc(q).getAttribute('aria-pressed'),'true');
    await state(coat,scarf);
  };
  try{
    page.setDefaultTimeout(9000);
    await page.addInitScript(instrument,{journey,save});
    await page.goto(url.href,{waitUntil:'load',timeout:45000});await ready();
    await state('ash','berry',false);await open();await selected('ash','berry');
    await layout();await shot('initial');
    const start=await frame(0,true),noise=await frame(0,true);
    assert.ok(start.lit>start.w*start.h*.04,'empty WebGL image');
    const compare=async label=>{
      const s=await frame(0,true);
      assert.equal(s.w,start.w);assert.equal(s.h,start.h);
      console.log(tag,label,'changed pixels',s.changed,'control',noise.changed);
      assert.ok(s.changed>noise.changed*2+30,label+' did not change the actual WebGL image');
    };
    await change('coat','oat','oat','berry');await compare('oat');
    await change('scarf','fjord','oat','fjord');await compare('fjord');
    await change('scarf','none','oat','none');await compare('none');await shot('no-scarf');
    await camera('balance','oat','none');await camera('back','oat','none');
    await change('coat','ash','ash','none');await change('scarf','fjord','ash','fjord');
    await change('scarf','berry','ash','berry');
    await camera('pocket','ash','berry');await shot('ash-pocket');
    await change('coat','oat','oat','berry');await change('scarf','fjord','oat','fjord');
    assert.equal(await loc('[data-look=pocket]').getAttribute('aria-pressed'),'true');
    await frame(450);await layout();await shot('oat-pocket');
    if(phone){
      for(const [width,height] of [[320,568],[568,320]]){
        await resize({width,height});await open();
        await layout();await selected('oat','fjord');await shot('width-'+width);
      }
      await resize(viewport);
    }else{
      await page.keyboard.press('Escape');
      assert.ok(await panel.isHidden()&&await loc('#outfitBar').isVisible(),'Escape should dismiss the drawer first');
      await page.keyboard.press('Space');await panel.waitFor({state:'visible'});
      await state('oat','fjord');
    }
    await page.reload({waitUntil:'load',timeout:45000});
    await ready(url.protocol==='file:'?'#closetToggle':'#menu');
    if(url.protocol!=='file:'){
      // Reloading the shared address returns to exploration. Reopen the
      // wardrobe from the guide and check the same saved garments.
      assert.equal(await loc('#menu').isVisible(),true);
      await pick('#menu');await pick('#outfit');await frame(800);
    }
    await state('oat','fjord');await open();await selected('oat','fjord');await shot('restored');
    await camera('shoes','oat','fjord');await camera('front','oat','fjord');
    await pick('#leaveLook');await frame(60);
    assert.ok(await panel.isHidden()&&await loc('#closetToggle').isHidden()&&await loc('#outfitBar').isHidden());
    await state('oat','fjord');
    const restored=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),journey);
    for(const key of Object.keys(save))assert.deepEqual(restored[key],save[key],'journey field '+key);
    await pick('#menu');await pick('#outfit');await frame(60);await open();
    await selected('oat','fjord');await state('oat','fjord');
    assert.deepEqual(errors,[]);console.log(tag,'wardrobe OK');
  }catch(e){console.error(tag,errors);throw e}finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({...(process.env.WINTER_CHROME?{channel:'chrome'}:{}),headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    if(!process.argv.includes('--offline-only')){await visit(browser,false);await visit(browser,true)}
    if(standalone)await visit(browser,false,true);
    else if(process.argv.includes('--offline-only'))throw Error('Provide --offline exported-outfit.html');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
