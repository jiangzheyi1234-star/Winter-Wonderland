'use strict';
// Run with WINTER_REPORT_DIR for screenshots, WINTER_OFFLINE for an
// additional exported single-file visit, or WINTER_BASE_URL for a site.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const root=process.env.WINTER_BASE_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const output=process.env.WINTER_REPORT_DIR;
if(output)fs.mkdirSync(output,{recursive:true});
const key='aurora.pals.journey.1',save={x:0,z:37,yaw:1.278,fruit:17,friends:[0,3]};
function observe({key,save}){
  localStorage.setItem(key,JSON.stringify(save));
  localStorage.setItem('starbell.detail','fine');
  const test=window.outfitTest={};
  let frame,time=1000;
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>{if(f.name!=='tick')return raf(f);frame=f;return -1};
  performance.now=()=>time;
  test.step=ms=>{while(ms>0){const d=Math.min(ms,350);time+=d;ms-=d;const fn=frame;frame=null;fn(time)}};
  const intercept=(name,wrap)=>{
    let func;
    Object.defineProperty(window,name,{configurable:true,get:()=>func,set:f=>{func=wrap(f)}});
  };
  intercept('createTravelerControl',make=>(...args)=>test.ctrl=make(...args));
  intercept('createSnowActing',make=>(...args)=>test.actor=make(...args));
  intercept('drawTraveler',draw=>(...a)=>{
    const cam=a[7]?.camera,section=cam&&a[0].sink?.section;
    if(cam)test.camera=cam;
    if(section)section('outfit-in');
    const ret=draw(...a);
    if(section)section('outfit-out');
    return ret;
  });
  intercept('artist',make=>(...args)=>{
    const g=make(...args),build=g.build;
    let start=-1,end=-1;
    const marks={};
    g.onSection?.((name,n)=>{if(name==='outfit-in')start=n*18;
      if(start>=0&&end<0)marks[name]=n*18;if(name==='outfit-out')end=n*18});
    g.build=()=>{
      const mesh=build.call(g);
      if(start>=0&&end>start){
        const cam=test.camera,{data}=mesh,{sin,cos}=Math;
        const sx=sin(cam.yaw),cx=cos(cam.yaw),sy=sin(cam.pitch),cy=cos(cam.pitch);
        const f=cam.focal/document.getElementById('world').height*innerHeight;
        let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
        let shoe=[Infinity,Infinity,-Infinity,-Infinity];
        for(let j=start;j<end;j+=6){
          const x=data[j]-cam.x,y=data[j+1]-cam.y,z=data[j+2]-cam.z,b=x*sx-z*cx;
          const k=f/(b*cy+y*sy),u=innerWidth*.5+k*(x*cx+z*sx),v=innerHeight*.5-k*(y*cy-b*sy);
          if(k<0)continue;
          if((j>=marks.rightBoot&&j<marks.leftLeg)||(j>=marks.leftBoot&&j<marks.hips)){
            shoe=[Math.min(shoe[0],u),Math.min(shoe[1],v),Math.max(shoe[2],u),Math.max(shoe[3],v)];
          }
          if(v>0&&v<innerHeight){left=Math.min(left,u);right=Math.max(right,u)}
          top=Math.min(top,v);bottom=Math.max(bottom,v);
        }
        test.shoe=shoe.map(Math.round);
        test.box=[left,top,right,bottom].map(Math.round);
        start=end=-1;
      }
      return mesh;
    };
    return g;
  });
  test.status=()=>{
    const {p,rig}=test.ctrl,c=test.camera,o=rig.outfit,bar=document.getElementById('outfitBar').getBoundingClientRect();
    return {renderer:document.body.dataset.renderer,x:p.x,z:p.z,yaw:p.yaw,rigYaw:rig.yaw,tilt:rig.tilt,distance:rig.distance,
      outfit:!!o,view:o?.view,zoom:o?.zoom,active:c?.outfit,pose:c?.balance||0,box:test.box,shoe:test.shoe,
      smile:p.acting.smile,gaze:[p.acting.gazeX,p.acting.gazeY],footing:c?.footing,visit:rig.lakeVisit,bar:[bar.left,bar.top,bar.right,bar.bottom].map(Math.round),
      saved:JSON.parse(localStorage.getItem(key)),clean:document.body.classList.contains('clean'),
      party:p.party.map(q=>q.view),air:!p.grounded};
  };
}
async function exercise(browser,mobile,standalone=false){
 const viewport=mobile?{width:390,height:844}:{width:1366,height:768};
 const file=standalone?pathToFileURL(path.resolve(process.env.WINTER_OFFLINE)).href:root;
 const url=new URL(file);if(!standalone)url.searchParams.set('view','outfit');
 const label=standalone?'offline':mobile?'phone':'desktop';
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:url.protocol==='file:'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|shader.*error/i.test(m.text()))errors.push(m.text().slice(0,190))});
 if(url.protocol==='file:')page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 try{
  await page.addInitScript(observe,{key,save});await page.goto(url.href,{waitUntil:'load'});
  await page.waitForFunction(()=>document.body?.dataset.ready==='yes',null,{timeout:25000});
  const loc=s=>page.locator(s),pick=s=>mobile?loc(s).tap():loc(s).click();
  const step=ms=>page.evaluate(ms=>{outfitTest.step(ms);return outfitTest.status()},ms);
  const report=[];
  async function shot(name){
    const s=await step(36),{width:w,height:h}=page.viewportSize();
    report.push({name,w,h,...s});console.log(label,name,s.view,s.box,s.bar);
    if(output)await page.screenshot({path:path.join(output,label+'-'+name+'.png')});
    assert.equal(s.renderer,'webgl2');assert.ok(s.active&&s.outfit);assert.deepEqual(s.saved,save);
    assert.equal(s.visit.x,save.x);assert.equal(s.visit.z,save.z);assert.equal(s.visit.yaw,save.yaw);
    assert.ok(s.party.every(x=>x===0),'companion obscures outfit');
    const [l,t,r,b]=s.box,[bl,bt,br,bb]=s.bar;
    assert.ok(t>h*.01,'top clipped '+name+' '+s.box);
    if(s.zoom<.001){
      assert.ok(b<h-.006*h,'shoe cropped '+name+' '+s.box);
      assert.ok(l>0&&r<w,'outfit crops the sides '+name+' '+s.box);
      if(!s.clean){
        assert.ok(bl>=-1&&bt>=-1&&br<=w+1&&bb<=h+1,'toolbar outside viewport');
        assert.ok(bl>r||bt>b,'toolbar obscures clothing '+name+' '+s.box+' / '+s.bar);
      }
    }
    return s;
  }
  const preset=async id=>{
    await pick('[data-look="'+id+'"]');
    await page.waitForFunction(id=>outfitTest.ctrl.rig.outfit?.view===id,id,{timeout:1500});
    return step(1050);
  };
  const recover=async()=>{
    const s=await step(80);
    assert(!s.outfit&&!s.visit&&!s.pose&&!s.clean);
    assert.ok(Math.hypot(s.x-save.x,s.z-save.z)<.001);assert.equal(s.yaw,save.yaw);
    assert.equal(s.rigYaw,save.yaw);assert.equal(s.distance,5.82);assert.equal(s.tilt,.251);
    assert.equal(s.saved.fruit,save.fruit);assert.deepEqual(s.saved.friends,save.friends);
    assert.ok(await loc('#outfitBar').isHidden());assert.ok(await loc('#portraitBar').isHidden());
    assert.ok(await loc('#menu').isVisible());
  };
  await step(34);
  const initial=await shot('front');assert.equal(initial.view,'front');assert.equal(initial.pose,0);
  assert.equal(initial.x,38.5);assert.equal(initial.z,.7);assert.ok(initial.smile>.28);
  assert.ok(initial.box[3]-initial.box[1]>viewport.height*.68);
  async function checkDetails(){
    const s=await preset('shoes'),[l,t,r,b]=s.shoe;
    const {width:w,height:h}=page.viewportSize();
    console.log('Detail',w,h,s.shoe,s.bar);
    assert.ok(!s.pose&&s.zoom>.5);
    if(output)await page.screenshot({path:path.join(output,label+'-shoes-'+w+'.png')});
    assert.ok(l>0&&r<w&&t>0&&b<h&&r-l>w*.21,'feet clipped or too small');
    assert.ok(r<s.bar[0]||b<s.bar[1],'controls cover a shoe');
    assert.ok(s.bar[0]>=-1&&s.bar[1]>=-1&&s.bar[2]<=w+1&&s.bar[3]<=h+1);
    assert.deepEqual(s.saved,save);
  }
  if(standalone){
    await preset('balance');
    const raised=await shot('balance');
    assert.equal(raised.view,'balance');assert.equal(raised.pose,1);
    assert.ok(raised.box[3]-raised.box[1]>viewport.height*.68);
    await checkDetails();
    await preset('front');assert.equal((await shot('return')).pose,0);
    await pick('#leaveLook');await recover();assert.deepEqual(errors,[]);return;
  }
  await step(5400);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  assert.deepEqual((await step(40)).saved,save);
  await preset('back');assert.equal((await shot('back')).pose,0);
  await preset('balance');
  const single=await shot('balance');assert.equal(single.pose,1);
  assert.ok(Math.abs(single.footing.x+.10872)<.0001&&Math.abs(single.footing.z+.19177)<.0001);
  assert.ok(single.gaze[0]<-.30&&single.gaze[1]>.31);
  const returning=await step(1600);
  assert.ok(returning.gaze[0]>.26&&returning.smile>.54,'gaze and smile should follow the turn');
  const settled=await step(1810);
  assert.ok(settled.gaze[0]<-.30&&settled.gaze[1]>.31&&settled.smile<.44);
  if(mobile){
    const dev=await page.context().newCDPSession(page);
    const touch=(type,ps)=>dev.send('Input.dispatchTouchEvent',{type,touchPoints:ps.map(([x,y],id)=>({x,y,id}))});
    await touch('touchStart',[[150,372],[222,372]]);
    await touch('touchMove',[[77,372],[300,372]]);await touch('touchEnd',[]);
    assert.ok((await step(550)).zoom>.5,'Pinch should zoom');
    assert.equal((await step(25)).pose,1);
    await touch('touchStart',[[95,322]]);await touch('touchMove',[[197,310]]);await touch('touchEnd',[]);
    await dev.detach();
  }else{
    await page.mouse.move(590,330);await page.mouse.wheel(0,-110);
    await page.waitForFunction(()=>outfitTest.ctrl.rig.outfit.target>0);
    const zoom=await step(70);assert.ok(zoom.zoom>0&&zoom.zoom<.16,'wheel should ease');
    await page.mouse.down();await page.mouse.move(735,336);await page.mouse.up();
  }
  const moved=await step(320);assert.ok(Math.abs(moved.rigYaw-initial.rigYaw)>.3);assert.equal(moved.pose,1);
  await preset('close');const close=await shot('close');assert.ok(close.zoom>.99&&close.pose===0);
  await checkDetails();
  await pick('#stillAir');
  await step(2260);
  const air=()=>page.evaluate(()=>{const a=outfitTest.ctrl.p.motion.airflow;return Math.hypot(a.worldX,a.worldZ)});
  assert.equal(await air(),0);
  await pick('#stillAir');await step(630);
  assert.ok((await air())>0);
  await preset('front');await pick('#hideLook');
  assert.ok((await shot('clean')).clean);
  if(mobile)await page.touchscreen.tap(32,256);else await page.keyboard.press('p');
  assert.ok(!(await step(35)).clean);
  if(mobile){
    for(const [width,height] of [[320,568],[568,320],[375,812]]){
      await page.setViewportSize({width,height});await step(350);
      await shot('front-'+width);await checkDetails();
      await preset('balance');await shot('balance-'+width);
      await preset('front');
    }
    await pick('#leaveLook');
  }else await page.keyboard.press('Escape');
  await recover();
  await pick('#menu');await pick('#outfit');assert.equal((await step(40)).view,'front');
  await page.keyboard.down('w');const run=await step(350);await page.keyboard.up('w');
  assert(!run.outfit&&!run.visit);assert.ok(Math.hypot(run.x-save.x,run.z-save.z)>.1&&Math.hypot(run.x-save.x,run.z-save.z)<2);
  assert.deepEqual(errors,[]);
  if(output)fs.writeFileSync(path.join(output,label+'.json'),JSON.stringify(report,null,2));
 }catch(e){console.log(label,errors);throw e}finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({...(process.env.WINTER_CHROME?{channel:'chrome'}:{}),headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  await exercise(browser,false);await exercise(browser,true);
  if(process.env.WINTER_OFFLINE)await exercise(browser,false,true);
  console.log('Verified outfit framing, zoom, orbit, temporary visit and return.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
