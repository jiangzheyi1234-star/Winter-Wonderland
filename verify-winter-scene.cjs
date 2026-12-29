'use strict';
// Run against the actual Pages subpath. Only seed saves in isolated test profiles.
const {chromium, devices} = require('playwright');
const assert = require('node:assert/strict');
const {mkdirSync} = require('node:fs');
const {execFileSync} = require('node:child_process');
const {join} = require('node:path');
const base = process.env.WINTER_BASE_URL || 'http://127.0.0.1:4173/Winter-Wonderland/';
const report = process.env.WINTER_REPORT_DIR || 'winter-visual-report';
mkdirSync(report,{recursive:true});
execFileSync(process.execPath,[require.resolve('./test/field.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/acting.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/face.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/locks.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/gait.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/cape.cjs')],{stdio:'inherit'});
execFileSync(process.execPath,[require.resolve('./test/treads.cjs')],{stdio:'inherit'});

// SwiftShader can queue several costly full-screen passes during a single
// screenshot. Drive the desktop and mobile game with Playwright's browser
// clock so only the requested animation frames compete with the capture.
// Chrome, 2D fallback and both reflection runs retain live timing.
const chrome=process.env.WINTER_CHROME==='1';
async function cameraClock(page,enabled) {
  if(enabled){
    const start=Date.now();
    await page.clock.install({time:start});
    await page.clock.pauseAt(start+60000);
  }
  return {
    // Commit the next HUD and scene after input, before checking or saving it.
    frame:async()=>{if(enabled)await page.clock.fastForward(80);},
    // advance() accepts at most 450 ms of motion per render. Keep each slice
    // smaller so walking, flight and stair physics see the full elapsed time.
    motion:async ms=>{
      if(!enabled)return page.waitForTimeout(ms);
      while(ms>0){
        const slice=Math.min(400,ms);
        await page.clock.fastForward(slice);
        ms-=slice;
      }
    }
  };
}

// Exercise the normal save hook without having to wait for an autosave.
const readSave = (page,flush=false)=>page.evaluate(flush=>{
  if(flush)window.dispatchEvent(new Event('pagehide'));
  return JSON.parse(localStorage.getItem('aurora.pals.journey.1'));
},flush);
async function reloadAt(page,x,z){
  // Install the fixture after the old document's pagehide, only once.
  await page.addInitScript(({x,z})=>{
    const slot='testSlot:'+x+','+z;
    if(sessionStorage.getItem(slot))return;
    sessionStorage.setItem(slot,'yes');
    localStorage.setItem('aurora.pals.journey.1',JSON.stringify({x,z,yaw:0}));
  },{x,z});
  await page.reload();
  await page.waitForSelector('body[data-ready="yes"]',{timeout:40000});
}

async function verify(browser, mode) {
  const mobile=mode==='mobile',software=mode==='software';
  const context = await browser.newContext(mobile ?
    {...devices['iPhone 13'], deviceScaleFactor:2} :
    {viewport:software ? {width:960,height:600} : {width:1440,height:900}});
  if(software) await context.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'? null : get.call(this,type,...args);
    };
  });
  const page=await context.newPage(),errors=[];
  const paced=!chrome&&!software;
  const clock=await cameraClock(page,paced);
  const el=id=>page.locator('#'+id);
  // A software WebGL capture can take an extra render while the ice stair
  // settles. Asset, shader and interaction assertions still run separately.
  const snap=name=>page.screenshot({path:join(report,mode+'-'+name+'.png'),timeout:75000});
  const ready=async(expected='铃风镇')=>{
    await page.waitForSelector('body[data-ready="yes"]',{timeout:40000});
    await clock.frame();
    assert.equal(await page.locator('body').getAttribute('data-renderer'),software?'software':'webgl2');
    const zone=await el('zone').innerText();
    if(expected instanceof RegExp)assert.match(zone,expected);
    else assert.equal(zone,expected);
    return zone;
  };
  const tap=async id=>mobile?el(id).tap():el(id).click();
  const travel=async zone=>{
    if(mobile)await tap('garden');else await page.keyboard.press('g');
    await clock.frame();
    await page.waitForFunction(name=>document.getElementById('zone').textContent===name,zone);
  };
  page.on('pageerror',err=>{console.error(err);errors.push(err.message);});
  page.on('console',msg=>{
    if (/WebGL: INVALID_|GL_INVALID_|shader.*(?:error|fail)/i.test(msg.text())) errors.push(msg.text());
  });
  page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url());});
  try {
    await page.goto(base);
    const shore=await ready(/^(冰花庭|白桦湾)$/);
    await snap('shore');
    const {x,z,yaw}=await readSave(page,true);
    assert.deepEqual([x,z,yaw],[34,-6,-.163]);
    assert.equal(await page.locator('#garden span').textContent(),'返回村口');
    assert.equal(await el('friend').innerText(),'雪铃狐');
    assert.equal(await el('total').innerText(),'1/8');
    assert.match(await el('festive').innerText(),/点亮圣诞树/);
    await travel('铃风镇');
    assert.equal(await page.locator('#garden span').textContent(),'前往'+shore);
    const home=await readSave(page);
    assert.deepEqual([home.x,home.z,home.yaw],[0,37,0]);
    // Let the village arrival notice expire in the browser's own timer.
    if(paced)await page.clock.fastForward(2000);
    await el('notice').waitFor({state:'hidden'});
    await snap('start');
    console.log('Verified',mode,'fresh shoreline spawn and return to the village.');
    if(!mobile&&!software){
      await page.keyboard.press('v');
      assert.equal(await el('closeup').textContent(),'恢复视角');
      await el('portraitBar').waitFor({state:'visible'});
      assert.equal(await el('portraitBar').locator('button[data-mood]').count(),7);
      assert.equal(await el('portraitBar').locator('[aria-pressed=true]').getAttribute('data-mood'),'auto');
      await page.keyboard.press('p');
      await el('hud').waitFor({state:'hidden'});
      await clock.frame();
      await snap('portrait');
      await page.keyboard.press('v');
      assert.equal(await el('closeup').textContent(),'人物近景');
      await page.keyboard.press('j');
      assert.equal(await el('trackingShot').textContent(),'结束跟拍');
      await page.keyboard.down('w');
      await clock.motion(850);
      await snap('tracking');
      await page.keyboard.up('w');
      await page.keyboard.press('j');
      assert.equal(await el('trackingShot').textContent(),'侧面跟拍');
      await page.keyboard.press('r');
      await page.keyboard.press('q');
      await clock.motion(1200);
      await snap('blossom');
      await page.keyboard.press('Escape');
      await el('hud').waitFor({state:'visible'});
    }
    if(software) {
      // Opening a shared portrait link must not rotate the saved orbit or
      // change where the player was standing, even without a WebGL context.
      const direct=new URL(base);
      direct.searchParams.set('view','portrait');
      await page.goto(direct.href);
      await ready();
      await el('portraitBar').waitFor({state:'visible'});
      assert.equal(page.url(),base,'A legacy view should show the shared game address');
      await page.keyboard.press('4');
      const selected=el('portraitBar').locator('[aria-pressed=true]');
      assert.equal(await selected.getAttribute('data-mood'),'awe');
      await page.waitForTimeout(840);
      await snap('expression');
      const here=await readSave(page,true);
      assert.deepEqual([here.x,here.z,here.yaw],[home.x,home.z,home.yaw]);
      await page.keyboard.press('Escape');
      await el('portraitBar').waitFor({state:'hidden'});
      console.log('Verified direct portrait entry, expression and saved orbit with software rendering.');
      // Reopen the main view before loading the encounter fixture.
      await page.goto(base);
      await ready();
      await reloadAt(page,1.1,33.1);
      await ready();
      assert.match(await el('interact').innerText(),/桃绒兔/);
      await page.keyboard.press('e');
      await page.keyboard.press('1');
      const notes=(await el('dialogue').innerText()).match(/[叮咚铃]/g);
      assert.equal(notes.length,3);
      for(const n of notes) await page.keyboard.press(String('叮咚铃'.indexOf(n)+1));
      assert.match(await el('actions').innerText(),/一起出发/);
      await page.keyboard.press('1');
      assert.equal(await el('friend').innerText(),'桃绒兔');
      await page.reload();await ready();
      assert.equal(await el('friend').innerText(),'桃绒兔');
      assert.equal(await el('total').innerText(),'2/8');
      await page.keyboard.press('b');
      await page.locator('#entries button').first().click();
      await page.locator('#choice button.current').click();
      assert.equal(await el('friend').innerText(),'雪铃狐');
      console.log('Verified a complete encounter, melody, companion, reload and party change.');
    } else {
      if(mobile){
        await el('stick').waitFor({state:'visible'});
        await tap('frost');
        await clock.frame();
        await el('up').waitFor({state:'visible'});
      }
      await tap('openMap');
      assert.equal(await page.locator('#spots button').count(),9);
      await page.locator('#spots').getByRole('button',{name:shore}).waitFor();
      await snap('map');
      await page.getByRole('button',{name:'星霜城',exact:true}).click();
      await el('route').waitFor({state:'visible'});
      await tap('flight');
      assert.equal(await el('flight').getAttribute('aria-pressed'),'true');
      await travel(shore);
      assert.equal(await el('flight').getAttribute('aria-pressed'),'false');
      await snap('garden');
      // The first visit exercised the default resolution on both devices.
      // Reopen on the game's lower setting and test the saved preference.
      if(paced)await page.evaluate(()=>localStorage.setItem('starbell.detail','light'));
      await page.reload();
      await ready(shore);
      if(paced)assert.equal(await el('detail').inputValue(),'light');
      await tap('garden');
      await clock.frame();
      await page.waitForFunction(()=>document.getElementById('zone').textContent==='铃风镇');
      await tap('flight');
      console.log('Verified',mode,'garden travel, save and return.');
      if(mobile){
        await el('down').waitFor({state:'visible'});
        await page.setViewportSize({width:844,height:390});
        await page.waitForFunction(()=>document.getElementById('world').width>document.getElementById('world').height);
        await clock.frame();
        await snap('landscape');
      }else{
        await page.keyboard.down('w');
        await page.keyboard.down('Space');
        try {
          if(paced)await clock.motion(1600);
          await page.waitForFunction(()=>document.getElementById('zone').textContent!=='铃风镇',null,{timeout:35000});
        } finally {
          await page.keyboard.up('Space');await page.keyboard.up('w');
        }
        await page.mouse.move(640,380);await page.mouse.down();
        await page.mouse.move(820,450,{steps:4});await page.mouse.up();
        await page.mouse.wheel(0,110);
        await clock.frame();
        await snap('orbit');
      }
    }
    await tap('journal');
    assert.equal(await page.locator('#entries button').count(),8);
    await snap('journal');
    await tap('close');
    if(!software){
      if(mobile)await page.setViewportSize({width:390,height:844});
      await page.keyboard.press('r');
      const toggleStair=async()=>{
        if(mobile)await tap('ascent');else await page.keyboard.press('t');
        await clock.frame();
      };
      await toggleStair();
      await page.waitForFunction(()=>document.getElementById('zone').textContent==='月光冰阶',null,{timeout:20000});
      await clock.motion(3200);
      await toggleStair();
      await page.getByText('继续登阶',{exact:true}).waitFor({timeout:20000});
      await snap('stair');
      await toggleStair();
      await page.getByText('停步赏景',{exact:true}).waitFor({timeout:20000});
      console.log('Verified',mode,'ice stair controls.');
      await tap('menu');
      await el('detail').selectOption('fine');
      assert.match(await el('detailHelp').textContent(),/清晰度/);
      const longest=()=>el('world').evaluate(c=>Math.max(c.width,c.height));
      const fine=await longest();
      await el('detail').selectOption('light');
      await tap('close');
      await clock.frame();
      assert.ok(fine>await longest(),'Light should reduce the actual drawing buffer');
      await page.waitForFunction(()=>document.getElementById('world').width<=1280,null,{timeout:15000});
      await snap('scaled');
      console.log('Verified',mode,'render resolution choices.');
    }
    assert.deepEqual(errors,[]);
    console.log('Verified',mode,'game with map, HUD and journal.');
  }catch(error){
    await snap('error').catch(()=>{});
    throw error;
  }finally{
    await context.close();
  }
}
(async()=>{
  // CI uses SwiftShader. Local testing can exercise the installed browser's
  // graphics driver as well. Both runs include a separate forced 2D context.
  const browser=await chromium.launch(chrome
    ? {channel:'chrome'}
    : {args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  try {
    for(const mode of ['desktop','mobile','software']) await verify(browser,mode);
    const holiday=await browser.newContext({viewport:{width:1280,height:800}});
    await holiday.addInitScript(()=>{
      if(!sessionStorage.holiday){
        sessionStorage.holiday='y';
        localStorage.setItem('aurora.pals.journey.1',JSON.stringify({x:-5.2,z:23.1,ally:1,friends:[0,1],fruit:3}));
      }
    });
    const page=await holiday.newPage(), errors=[];
    // On SwiftShader the GPU queue can outlast the entire 6.3 s camera
    // cue. Advance to the top of the pan and hold the actual rendered scene
    // through the reward checks and capture. Chrome still uses real time.
    const festiveClock=await cameraClock(page,!chrome);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.waitForSelector('body[data-ready="yes"]');
    await festiveClock.frame();
    assert.match(await page.locator('#interact').innerText(),/圣诞树/);
    await page.keyboard.press('e');
    await page.getByRole('button',{name:'点亮树顶星'}).click();
    assert.equal(await page.locator('#amount').innerText(),'8');
    if(!chrome)await festiveClock.motion(1800);
    await page.waitForSelector('body.looking');
    await page.screenshot({path:join(report,'lighting.png')});
    await page.reload();
    await page.waitForSelector('body[data-ready="yes"]');
    await festiveClock.frame();
    assert.equal(await page.locator('#friend').innerText(),'桃绒兔');
    assert.match(await page.locator('#festive').innerText(),/1\s*\/\s*4/);
    await page.keyboard.press('e');
    await page.getByRole('button',{name:'重放星光'}).click();
    assert.equal(await page.locator('#amount').innerText(),'8');
    assert.deepEqual(errors,[]);
    console.log('Verified holiday rewards, light replay and old save compatibility.');
    await reloadAt(page,0,-78.1);
    await festiveClock.frame();
    assert.match(await page.locator('#interact').innerText(),/许愿/);
    await page.keyboard.press('e');
    const wish='愿白桦林迎来初雪';
    await page.locator('#wish input').fill(wish);
    await page.locator('#wish button').click();
    assert.ok((await page.locator('#notice').textContent()).includes(wish));
    assert.equal(await page.locator('#wish input').inputValue(),'');
    assert.ok(!JSON.stringify(await readSave(page,true)).includes(wish));
    await festiveClock.frame();
    await page.screenshot({path:join(report,'wish.png')});
    assert.deepEqual(errors,[]);
    console.log('Verified the palace wish and that its text is not stored in the save.');
    await holiday.close();
    // The software GL runner shares its worker pool among open tabs.
    // Isolate each capture and wait for the game to commit its first frame.
    for(const [x,z,name] of [[8,-17,'lake'],[0,-60,'nave']]){
      console.log('Loading reflection scene',name);
      const mirror=await browser.newPage({viewport:{width:840,height:504}});
      mirror.setDefaultTimeout(60000);
      await mirror.addInitScript(([x,z])=>{
        localStorage.setItem('aurora.pals.journey.1',JSON.stringify({x,z,yaw:0}));
      },[x,z]);
      mirror.on('pageerror',e=>errors.push(e.message));
      mirror.on('console',msg=>{if(/GL_INVALID_|WebGL: INVALID_/i.test(msg.text()))errors.push(msg.text());});
      await mirror.goto(base,{waitUntil:'commit'});
      await mirror.waitForSelector('body[data-ready="yes"]');
      assert.equal(await mirror.locator('body').getAttribute('data-renderer'),'webgl2');
      await mirror.keyboard.press('q');
      await mirror.waitForTimeout(1200);
      await mirror.screenshot({path:join(report,name+'.png')});
      assert.deepEqual(errors,[]);
      await mirror.close();
      console.log('Verified reflection scene',name);
    }
    console.log('Verified the WebGL lake and hall reflection passes.');
    for(const path of ['storybook.html','village.html','castle/','realm/']){
      const res=await fetch(base+path);
      assert.equal(res.status,200);
      const html=await res.text(),url=html.match(/location\.replace\("([^"]+)"\)/)[1];
      assert.equal(new URL(url,base+path).href,new URL(base).href);
      assert.doesNotMatch(html,/<canvas|<iframe|<script src/i);
    }
    console.log('Verified old bookmarks all point to a single game.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
