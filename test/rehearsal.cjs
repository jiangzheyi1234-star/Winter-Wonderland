'use strict';
// Exercise the actual DOM input, simulation and WebGL passes with a fixed
// clock. Do not advance the character directly or replace the game camera.
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const report=process.env.WINTER_REPORT_DIR;
if(report)fs.mkdirSync(report,{recursive:true});
const entry=process.env.WINTER_MOTION_FILE?pathToFileURL(path.resolve(process.env.WINTER_MOTION_FILE)):
  new URL(process.env.WINTER_BASE_URL||pathToFileURL(path.join(__dirname,'../index.html')));
if(!process.env.WINTER_MOTION_FILE)entry.searchParams.set('view','motion');
function observe(){
  const key='aurora.pals.journey.1',save=JSON.stringify({x:38,z:15,yaw:.92,fruit:18});
  localStorage.setItem(key,save);localStorage.setItem('starbell.detail','fine');
  const raf=window.requestAnimationFrame.bind(window);
  let now=1000,render,make,ctrl,cam,actual,uses=0,stepsOffIce=0;
  performance.now=()=>now;
  window.requestAnimationFrame=fn=>{
    if(fn.name!=='tick')return raf(fn);
    render=fn;return -1;
  };
  Object.defineProperty(window,'createTravelerControl',{configurable:true,get:()=>make,set:fn=>{
    make=(...args)=>{
      ctrl=fn(...args);const camera=ctrl.camera;
      const step=ctrl.step;
      ctrl.step=(...input)=>{
        const p=step(...input);if(!p.grounded)stepsOffIce++;
        return p;
      };
      ctrl.camera=(...args)=>cam=camera(...args);return ctrl;
    };
  }});
  Object.defineProperty(window,'snowLocks',{configurable:true,get:()=>actual,set:fn=>{
    actual=options=>{
      if(options.motion&&options.motion===ctrl.p.motion)uses++;
      return fn(options);
    };
  }});
  // Check actual feather vertices, including their near-side perspective,
  // against the unobstructed portion of each rehearsal viewport.
  let glider,wingBounds;
  Object.defineProperty(window,'drawGlider',{configurable:true,get:()=>glider,set:fn=>{
    glider=(g,...args)=>{
      const orig=g.sink.add,world=document.getElementById('world');
      const {sin,cos}=Math,sy=sin(cam.yaw),cy=cos(cam.yaw),sp=sin(cam.pitch),cp=cos(cam.pitch);
      wingBounds=[1,1,0,0];
      g.sink.add=function(...data){
        for(let i=0;i<3;i++){
          const p=data[i],x=p[0]-cam.x,y=p[1]-cam.y,z=p[2]-cam.z;
          const a=x*sy-z*cy,k=cam.focal/(a*cp+y*sp);
          const u=.5+k*(x*cy+z*sy)/world.width,v=.5-k*(y*cp-a*sp)/world.height;
          wingBounds[0]=Math.min(wingBounds[0],u);wingBounds[1]=Math.min(wingBounds[1],v);
          wingBounds[2]=Math.max(wingBounds[2],u);wingBounds[3]=Math.max(wingBounds[3],v);
        }
        return orig.apply(this,data);
      };
      try{return fn(g,...args);}finally{g.sink.add=orig;}
    };
  }});
  window.takeStep=ms=>{
    while(ms>0){
      const dt=Math.min(ms,225);ms-=dt;now+=dt;
      render(now);
    }
    const {p,rig}=ctrl;
    const {sin,cos}=Math;
    function screenY([x,y,z]){
      x-=cam.x;y-=cam.y;z-=cam.z;
      const a=x*sin(cam.yaw)-z*cos(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch);
      return .5-(cam.focal/document.getElementById('world').height)*(y*cp-a*sp)/(a*cp+y*sp);
    }
    const tip=p.motion?.guides?.[20];
    const crown=cam.crown,bar=document.getElementById('practice').getBoundingClientRect();
    // The top of the hair is about 18 cm above the camera's head marker.
    const hairTop=crown?screenY([crown[0],crown[1]+.18,crown[2]])*innerHeight:null;
    return {x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,grounded:p.grounded,stepsOffIce,
      wingBounds:p.motion?.deploy>.175?wingBounds:null,shot:rig.rehearsal,flying:p.flying,deploy:p.motion?.deploy,arm:Math.hypot(cam.x-p.x,cam.z-p.z),angle:cam.yaw,
      hairTop,barBottom:bar.top<innerHeight/2?bar.bottom:0,
      load:p.land,tracking:!!rig.tracking,flow:p.motion?.flow,tip:tip&&Array.from(tip.slice(-4)),
      active:!!p.motion?.active,uses,save:localStorage.getItem(key)===save,
      height:cam.crown?screenY(cam.crown):null,sole:screenY([p.x,p.y,p.z]),renderer:document.body.dataset.renderer};
  };
}
async function exercise(browser,mobile,calm=false,layout){
  const name=layout||(calm?'calm':mobile?'touch':'keys');
  const context=await browser.newContext({
    viewport:layout==='narrow'?{width:320,height:568}:layout==='wide'?{width:568,height:320}:
      mobile?{width:390,height:844}:{width:1280,height:720},
    isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,
    reducedMotion:calm?'reduce':'no-preference',offline:entry.protocol==='file:'
  });
  try{
    const page=await context.newPage(),errors=[],trace={};
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/WebGL: INVALID_|GL_INVALID_|shader.*(?:error|fail)/i.test(m.text()))errors.push(m.text())});
    if(entry.protocol==='file:')page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url())});
    await page.addInitScript(observe);
    page.setDefaultTimeout(60000);
    const pick=id=>mobile?page.locator('#'+id).tap():page.locator('#'+id).click();
    const key=code=>page.keyboard.press(code);
    const step=async(ms,label)=>{
      const s=await page.evaluate(ms=>takeStep(ms),ms);
      assert(s.save,'practice changed the adventure save');
      if(label){
        trace[label]=s;
        if(report)await page.screenshot({path:path.join(report,name+'-'+label+'.png')});
      }
      return s;
    };
    await page.goto(entry.href,{waitUntil:'load'});
    await page.waitForFunction(()=>document.body?.dataset.ready==='yes');
    const init=await step(40,'start');
    assert(init.tracking&&init.grounded);
    assert.equal(init.renderer,'webgl2');
    assert.equal(init.uses>0,!calm);
    const rect=await page.locator('#practice').boundingBox();
    assert(rect&&rect.x>=0&&rect.x+rect.width<=page.viewportSize().width+.5);
    assert(await page.locator('#practice button').evaluateAll(buttons=>buttons.length===7&&buttons.every(b=>{
      const r=b.getBoundingClientRect(),el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&b.contains(el);
    })),'all seven controls must be visible and usable');
    if(mobile)await pick('up');else await key('Space');
    // Fixed instants from the standing take. The controller integrates
    // the launch and fall, including samples that straddle toe-off.
    const push=await step(75,'push');
    assert(!push.grounded&&push.y-init.y<.03&&(calm?push.load===0:push.load>.09),'missing anticipation');
    const rise=await step(149,'rise');
    assert(Math.abs(rise.y-init.y-.791)<.025&&rise.active===!calm);
    const peak=await step(208,'apex');
    assert(Math.abs(peak.y-init.y-1.32)<.015);
    const down=await step(270,'down');
    assert(!down.grounded&&Math.abs(down.y-init.y-.493)<.03);
    const catchStep=await step(168,'catch');
    assert(catchStep.grounded&&(calm?catchStep.load===0:catchStep.load>.09));
    const settled=await step(400,'rest');
    assert(settled.grounded&&Math.abs(settled.load)<.002);
    if(!calm){
      if(mobile)await pick('halfSpeed');else await key('z');
      assert.equal(await page.locator('#halfSpeed').getAttribute('aria-pressed'),'true');
      await pick('jumpOnce');
      for(const [dt,pose] of [[75,push],[149,rise],[208,peak],[270,down],[168,catchStep]]){
        const slow=await step(2*dt);
        assert.equal(slow.grounded,pose.grounded);
        assert(Math.abs(slow.y-pose.y)<.01&&Math.abs(slow.load-pose.load)<.01,'half speed changed the jump');
      }
      await pick('halfSpeed');await pick('runTake');
      const run=await step(1310,'run');
      assert(!run.grounded&&run.z<init.z-3);
      const stop=await step(1780,'stop');assert(stop.grounded&&stop.z<run.z-2);
      await pick('wingTake');
      const rising=await step(1580,'opening');
      assert(rising.flying&&rising.deploy>.16&&rising.deploy<.5&&rising.shot==='wing');
      const checkSpan=s=>{
        const [l,t,r,b]=s.wingBounds;
        assert(l>.008&&r<.992&&t>s.barBottom/page.viewportSize().height&&b<1,'wing clipping '+name+' '+s.wingBounds);
      };
      checkSpan(rising);
      for(let i=0;i<10;i++)checkSpan(await step(50));
      const glide=await step(90,'glide');
      assert(glide.flying&&glide.deploy===1);checkSpan(glide);
      const fold=await step(710,'fold');
      assert(!fold.flying&&fold.deploy>.45&&fold.deploy<.8);
      const landing=await step(1340,'landed');
      assert(landing.grounded&&landing.deploy===0&&!landing.flying);
      await pick('halfSpeed');await pick('wingTake');
      const slowWing=await step(3160);
      assert(slowWing.flying&&Math.abs(slowWing.deploy-rising.deploy)<.061);
      await pick('halfSpeed');
      await pick('hairTake');
      const hair=await step(150,'hair');
      assert.equal(hair.shot,'hair');
      assert(hair.arm<init.arm-.5&&hair.angle>init.angle+.8,'missing rear close-up');
      const drive=await step(930,'drive');
      assert(drive.z<hair.z-2.8&&drive.speed>4&&drive.flow>.65);
      const brake=await step(300,'brake');
      assert(brake.speed<.6&&brake.flow>.08,'tail should lag behind the first stop');
      const turn=await step(900,'turn');
      assert(turn.x<hair.x-1.7&&turn.yaw< -1.22&&turn.speed>3);
      const swing=await step(1220,'swing');
      const rest=await step(980,'settle');
      assert.equal(rest.stepsOffIce,hair.stepsOffIce,'close-up must never jump');
      assert(rest.grounded&&rest.speed<.01&&Math.abs(rest.yaw)<.05&&rest.flow<.01);
      assert(swing.tip.some((n,i)=>Math.abs(n-rest.tip[i])>.01),'hair did not move after braking');
      await pick('halfSpeed');await pick('hairTake');
      const half=await step(2160);
      assert(Math.abs(half.z-drive.z)<.1&&Math.abs(half.speed-drive.speed)<.04,'half-speed turn drifted');
      await pick('halfSpeed');
      if(mobile){
        await pick('up');const manual=await step(224);
        assert(!manual.grounded&&manual.shot==='jump');
        const done=await step(1890);
        assert(Math.abs(done.x-half.x)<.05&&done.grounded,'touch jump did not interrupt the turn');
        await pick('hairTake');const moving=await step(430);
        await pick('stick');const interrupted=await step(1730);
        assert(interrupted.shot==='hair'&&interrupted.speed<.01&&Math.abs(interrupted.z-moving.z)<.5,
          'touching the stick should release the scripted movement without leaving the close-up');
      }else{
        await page.keyboard.down('d');const manual=await step(740);await page.keyboard.up('d');
        assert(manual.x>half.x+.65&&manual.yaw>1.4,'manual input did not take over');
        const done=await step(1120);
        assert(done.speed<.01&&Math.abs(done.x-manual.x)<.2,'turn resumed after manual input');
      }
      await pick('hairTake');await step(430);
      if(mobile)await pick('firstMark');else await key('r');
      const reset=await step(80);assert.equal(reset.z,init.z);assert.equal(reset.x,init.x);
      assert.equal(reset.shot,'jump');assert.equal(reset.speed,0);
      assert.equal((await step(790)).z,init.z,'reset left a pending demonstration');
      await pick('freeView');assert(!(await step(50)).tracking);
      assert(await page.locator('#practice').isHidden());
      if(!mobile){
        await key('j');assert((await step(50)).tracking);
        await page.keyboard.down('w');await page.keyboard.down('Shift');await step(710);
        await key('Space');const leap=await step(368);
        assert(!leap.grounded&&leap.z<init.z-3);
        await page.keyboard.up('w');await page.keyboard.up('Shift');
        await step(1010);await key('r');await step(180);
        await key('m');assert(await page.locator('#panel').isVisible());
        const before=await step(0);const paused=await step(1100);
        assert.deepEqual(paused,before,'the map should pause the character');
        await key('m');await step(60);
      }
    }
    assert.deepEqual(errors,[]);
    for(const [pose,frame] of Object.entries(trace)){
      if(frame.height!==null){
        assert(frame.height>.104&&(frame.shot==='hair'||frame.sole<.894),'framing at '+pose+' '+JSON.stringify(frame));
        assert(frame.hairTop>frame.barBottom,'toolbar covers head at '+pose+' '+JSON.stringify(frame));
      }
    }
    console.log(name,init.renderer,'max rise',+(peak.y-init.y).toFixed(4),'hair passes',settled.uses,'saved adventure intact');
    if(report)fs.writeFileSync(path.join(report,name+'.json'),JSON.stringify(trace,null,2));
  }finally{await context.close()}
}
(async()=>{
  const browser=await chromium.launch({...(process.env.WINTER_CHROME?{channel:'chrome'}:{}),args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    await exercise(browser,false);await exercise(browser,true);
    for(const layout of ['narrow','wide'])await exercise(browser,true,false,layout);
    await exercise(browser,false,true);
  }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
