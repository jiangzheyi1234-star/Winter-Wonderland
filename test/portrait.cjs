'use strict';
// node test/portrait.cjs. Optionally set WINTER_BASE_URL, WINTER_REPORT_DIR,
// or WINTER_CHROME=1. Use isolated desktop and touch profiles sequentially.
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const start=process.env.WINTER_BASE_URL||pathToFileURL(join(__dirname,'../index.html')).href;
const report=process.env.WINTER_REPORT_DIR;
if(report)mkdirSync(report,{recursive:true});
const moods=['auto','soft','joy','awe','shy','sad','focus'];

// Leave DOM layout, keyboard, pointer capture and rendering to Chrome.
// Advance the game clock in repeatable increments, independent of GPU speed.
function observe(){
  const scene=window.sceneTest={};
  const watch=(name,field)=>{
    let factory;
    Object.defineProperty(window,name,{configurable:true,get(){return factory;},set(fn){
      factory=(...args)=>scene[field]=fn(...args);
    }});
  };
  watch('createSnowActing','actor');
  watch('createTravelerControl','control');
  const raf=window.requestAnimationFrame.bind(window);
  let now=1000,frame;
  window.requestAnimationFrame=fn=>{
    if(fn.name!=='tick')return raf(fn);
    frame=fn;return -1;
  };
  performance.now=()=>now;
  scene.step=ms=>{
    while(ms>0){
      const dt=Math.min(ms,400);
      now+=dt;
      ms-=dt;
      const fn=frame;frame=null;
      fn(now);
    }
  };
  localStorage.setItem('starbell.detail','light');
}

async function exercise(browser,mobile){
  const label=mobile?'touch':'keyboard';
  const context=await browser.newContext({
    viewport:mobile?{width:390,height:844}:{width:1280,height:720},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,
    reducedMotion:'no-preference',offline:start.startsWith('file:')
  });
  try{
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/WebGL: INVALID_|GL_INVALID_|shader.*(?:error|fail)/i.test(m.text()))errors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
    await page.addInitScript(observe);
    page.setDefaultTimeout(15000);
    const loc=s=>page.locator(s);
    const pick=s=>mobile?loc(s).tap():loc(s).click();
    const key=s=>page.keyboard.press(s);
    const step=ms=>page.evaluate(ms=>sceneTest.step(ms),ms);
    const position=()=>page.evaluate(()=>{const {x,z}=sceneTest.control.p;return {x,z};});
    const orbit=()=>page.evaluate(()=>({...sceneTest.control.rig}));
    const face=()=>page.evaluate(()=>({...sceneTest.actor.pose}));
    const shot=async name=>{if(report)await page.screenshot({path:join(report,'portrait-'+label+'-'+name+'.png')});};
    const hidden=async()=>{
      assert.ok(await loc('#portraitBar').isHidden(),'portrait bar should be hidden');
      assert.ok(!await loc('body.portrait-mode').count());
      assert.equal(await page.evaluate(()=>sceneTest.actor.mode),'auto');
      assert.equal(await loc('#closeup').textContent(),'人物近景');
    };
    const selected=async name=>{
      assert.ok(await loc('#portraitBar').isVisible());
      assert.equal(await loc('#portraitBar [aria-pressed=true]').getAttribute('data-mood'),name);
      assert.equal(await page.evaluate(()=>sceneTest.actor.mode),name);
      assert.equal(await loc('#closeup').textContent(),'恢复视角');
      assert.ok(await loc('body.portrait-mode').count());
    };
    const layout=async()=>{
      const faults=await page.evaluate(()=>{
        const faults=[];
        const sky=document.querySelector('#sky').getContext('2d');
        if(!sky.getImageData(5,5,1,1).data[3])faults.push('scene not painted yet');
        const buttons=[...document.querySelectorAll('#portraitBar button,nav button')].filter(b=>b.getClientRects().length);
        const rects=buttons.map(b=>b.getBoundingClientRect());
        const name=b=>b.getAttribute('aria-label');
        for(let i=0;i<buttons.length;i++){
          const b=buttons[i],r=rects[i];
          if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)faults.push(name(b)+' offscreen');
          if(r.width<24||r.height<24)faults.push(name(b)+' small hit target');
          if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))faults.push(name(b)+' blocked');
          for(const el of b.querySelectorAll('span,svg')){
            const c=el.getBoundingClientRect();
            if(c.width&&(c.left<r.left-1||c.right>r.right+1||c.top<r.top-1||c.bottom>r.bottom+1))faults.push(name(b)+' clipped');
          }
          for(let j=0;j<i;j++){
            const c=rects[j];
            if(r.left<c.right-.5&&r.right>c.left+.5&&r.top<c.bottom-.5&&r.bottom>c.top+.5)faults.push(name(b)+' overlaps '+name(buttons[j]));
          }
        }
        if(document.querySelectorAll('#portraitBar button').length!==8)faults.push('missing button');
        for(const s of ['#moves','#stick','#hint','#callout','#place','#route','#notice']){
          if(document.querySelector(s).getClientRects().length)faults.push(s+' still visible');
        }
        return faults;
      });
      assert.deepEqual(faults,[],label+' '+JSON.stringify(page.viewportSize())+' '+faults.join(', '));
    };
    await page.goto(start);
    await page.waitForSelector('body[data-ready=yes]',{timeout:45000});
    await step(160);
    await hidden();
    if(!mobile){
      await key('3');await hidden();
      await page.mouse.move(430,280);await page.mouse.down();await page.mouse.move(480,297);await page.mouse.up();
    }
    const base=await orbit(),spawn=await position();
    const heading=()=>page.evaluate(()=>sceneTest.control.p.yaw);
    const originalYaw=await heading();
    if(mobile){await pick('#menu');await pick('#closeup');}
    else await key('v');
    await step(650);
    await selected('auto');await shot('auto');await layout();
    const initial=await orbit();
    assert.ok(initial.distance<base.distance);
    assert.equal(await heading(),originalYaw,'portrait must preserve travel heading');
    const angle=initial.yaw-Math.PI-originalYaw;
    assert.ok(Math.abs(angle+.082)<1e-6,'keep the face nearly frontal without losing the tucked ear');
    assert.ok(Math.abs(initial.portraitTurn+originalYaw-3.855)<1e-6,'compose the east bank portrait across the water');
    if(!mobile){
      await step(1400);
      const wonder=await face();
      assert.ok(wonder.gazeY>.2&&wonder.gazeX>.36&&wonder.surprise>.4,'auto should look up');
      await step(2300);
      const laugh=await face();
      assert.ok(laugh.joy>.9&&laugh.blinkL>.97&&laugh.blinkR>.97,'auto should smile with eyes shut');
      await shot('joy');
      await step(1950);
      const shy=await face();
      assert.ok(shy.gazeY<-.12&&shy.shy>.7,'auto should glance down');
      for(const i of [1,2,3,4,5,6,0]){
        await key(String(i+1));await selected(moods[i]);
        if(i===3){await step(800);assert.ok((await face()).surprise>.88);}
      }
      await key('Numpad5');await selected('shy');
      await key('Shift+4');await selected('shy');
      // Native keyboard activation must select the focused mood without
      // forwarding Space to the global jump binding.
      await loc('[data-mood="soft"]').focus();await key('Tab');
      assert.ok(await loc('[data-mood="joy"]:focus').count());
      await page.keyboard.down('Space');await step(150);await page.keyboard.up('Space');
      await selected('joy');assert.ok(await page.evaluate(()=>sceneTest.control.p.grounded));
      await key('Tab');await key('Tab');await key('Enter');await selected('shy');
      await key('h');assert.ok(await loc('#portraitBar').isHidden());
      await key('4');await key('Escape');await selected('shy');
      await key('p');assert.ok(await loc('#portraitBar').isHidden());
      await key('6');await key('p');await selected('shy');
      await page.mouse.move(440,310);await page.mouse.down();await page.mouse.move(520,350);await page.mouse.up();
      assert.ok(Math.abs((await orbit()).yaw-initial.yaw)>.2,'drag should rotate');
      await page.mouse.wheel(0,140);
      await page.waitForFunction(d=>sceneTest.control.rig.distance>d,initial.distance);
      await step(300);await key('Escape');
      await hidden();assert.deepEqual(await orbit(),base);assert.deepEqual(await position(),spawn);
      assert.equal(await heading(),originalYaw);
      await key('v');await selected('auto');
      await pick('[data-mood="sad"]');await selected('sad');
      await pick('#portraitBar .leave');await hidden();assert.deepEqual(await orbit(),base);
      await key('v');await key('4');await key('v');await hidden();assert.deepEqual(await orbit(),base);
      await key('v');await key('j');await hidden();assert.ok((await orbit()).tracking);
      await key('v');await selected('auto');assert.ok(!(await orbit()).tracking);
      await key('7');await page.keyboard.down('w');await step(500);await page.keyboard.up('w');
      await hidden();assert.deepEqual(await orbit(),base);
    }else{
      for(const name of moods.slice(1).concat('auto')){
        await pick('[data-mood="'+name+'"]');await selected(name);
      }
      await pick('[data-mood="awe"]');await step(800);
      assert.ok((await face()).surprise>.88);
      await pick('#focusMode');assert.ok(await loc('#portraitBar').isHidden());
      await page.touchscreen.tap(160,220);await selected('awe');
      await pick('#menu');assert.ok(await loc('#portraitBar').isHidden());
      await pick('#close');await selected('awe');
      assert.deepEqual(await orbit(),initial,'button taps should not move the camera');
      for(const [width,height] of [[320,568],[375,812],[430,932],[768,1024],[844,390],[568,320],[390,844]]){
        await page.setViewportSize({width,height});
        // The resize event clears canvas buffers. Await it before drawing
        // the first frame of the new orientation on the controlled clock.
        await page.waitForFunction(({width,height})=>{
          const s=document.querySelector('#sky');
          return s.width===width&&s.height===height;
        },{width,height});
        await step(360);
        await shot(width+'x'+height);await layout();
      }
      const cdp=await context.newCDPSession(page);
      const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
      const release=()=>send('touchEnd',[]);
      await send('touchStart',[[140,240]]);await send('touchMove',[[205,258]]);await release();
      assert.ok(Math.abs((await orbit()).yaw-initial.yaw)>.2,'touch drag should rotate');
      await send('touchStart',[[100,240],[290,240]]);
      await send('touchMove',[[120,240],[270,240]]);await release();
      assert.ok((await orbit()).distance>initial.distance+.1,'pinch should zoom');
      await step(400);await pick('#portraitBar .leave');
      await hidden();assert.deepEqual(await orbit(),base);assert.deepEqual(await position(),spawn);
      await pick('#menu');await pick('#closeup');await selected('auto');
      await pick('#menu');await pick('#closeup');await hidden();assert.deepEqual(await orbit(),base);
      const stick=await loc('#stick').boundingBox();
      assert.ok(stick,'joystick should return');
      const x=Math.round(stick.x+stick.width/2),y=Math.round(stick.y+stick.height/2);
      await send('touchStart',[[x,y]]);await send('touchMove',[[x,y-40]]);await step(500);await release();
      await cdp.detach();
    }
    const end=await position();
    assert.ok(Math.hypot(end.x-spawn.x,end.z-spawn.z)>.1,'walking after portrait');
    await step(400);await shot('walk');assert.deepEqual(errors,[]);
    console.log('Verified',label,'portrait, moods, layout, camera controls, exit and walking.');
  }finally{await context.close();}
}

// A postcard link is a visit, including for someone who left their save
// at the village gate. Exercise the real five-second autosave and blur.
async function lakeVisit(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:start.startsWith('file:')});
  const errors=[],key='aurora.pals.journey.1',journey={x:0,z:37,yaw:1.278,fruit:17,friends:[0,3]};
  try{
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/WebGL: INVALID_|GL_INVALID_|shader.*(?:error|fail)/i.test(m.text()))errors.push(m.text());});
    await page.addInitScript(observe);
    await page.addInitScript(({key,journey})=>localStorage.setItem(key,JSON.stringify(journey)),{key,journey});
    const address=new URL(start);
    address.searchParams.set('view','portrait');
    address.searchParams.set('scene','lake');
    await page.goto(address.href,{waitUntil:'load',timeout:90000});
    await page.waitForFunction(()=>document.body.dataset.ready==='yes',null,{polling:100});
    const current=()=>page.evaluate(key=>{
      const {control:{p,rig},actor}=window.sceneTest;
      return {x:p.x,z:p.z,yaw:p.yaw,orbit:rig.yaw,mood:actor.mode,saved:JSON.parse(localStorage.getItem(key)),
        clean:document.body.classList.contains('clean'),close:document.body.classList.contains('portrait-mode')};
    },key);
    await page.evaluate(()=>sceneTest.step(950));
    const initial=await current();
    assert.equal(initial.mood,'soft');assert.ok(initial.clean&&initial.close);
    assert.equal(initial.x,34);assert.equal(initial.z,-6);
    if(report)await page.screenshot({path:join(report,mobile?'lake-phone.png':'lake-desktop.png')});
    await page.evaluate(()=>{sceneTest.step(5200);window.dispatchEvent(new Event('blur'));});
    assert.deepEqual((await current()).saved,journey,'preview must leave the stored journey intact');
    if(mobile){
      await page.touchscreen.tap(162,220);
      await page.locator('#portraitBar .leave').tap();
    }else{
      await page.keyboard.press('p');
      await page.keyboard.press('v');
    }
    await page.evaluate(()=>{sceneTest.step(500);window.dispatchEvent(new Event('blur'));});
    const after=await current();
    assert.ok(!after.clean&&!after.close);
    for(const f of ['x','z','yaw']){
      assert.equal(after[f],journey[f],f+' restored');
      assert.equal(after.saved[f],journey[f],f+' saved on exit');
    }
    assert.equal(after.orbit,journey.yaw);
    assert.equal(after.saved.fruit,journey.fruit);
    assert.deepEqual(after.saved.friends,journey.friends);
    assert.deepEqual(errors,[]);
    console.log('Verified lake portrait, autosave and return on',mobile?'touch':'desktop');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.WINTER_CHROME?'chrome':undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    await exercise(browser,false);
    await exercise(browser,true);
    await lakeVisit(browser,false);
    await lakeVisit(browser,true);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
