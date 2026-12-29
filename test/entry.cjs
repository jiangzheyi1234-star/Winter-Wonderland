'use strict';
// Check the public game under its Pages subpath, in isolated browser profiles.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=process.env.WINTER_BASE_URL||'http://127.0.0.1:4173/Winter-Wonderland/';
const report=process.env.WINTER_REPORT_DIR;
if(report)fs.mkdirSync(report,{recursive:true});
const published=fs.readFileSync(path.join(__dirname,'../README.md'),'utf8').match(/https:\/\/jiangzheyi1234-star\.github\.io\/Winter-Wonderland\/[^)\s]*/g);
assert.deepEqual(published,['https://jiangzheyi1234-star.github.io/Winter-Wonderland/']);
async function verify(browser,phone){
  const tag=phone?'phone':'desktop',errors=[];
  const p=await browser.newPage({isMobile:phone,hasTouch:phone,viewport:phone?{width:360,height:800}:{width:1240,height:762}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const click=id=>phone?p.locator('#'+id).tap():p.locator('#'+id).click();
  const snap=async name=>{if(report)await p.screenshot({path:path.join(report,tag+'-'+name+'.png')})};
  const ready=async id=>{
    await p.waitForSelector('body[data-ready=yes]',{timeout:60000});
    await p.waitForSelector('#'+id,{timeout:12000});
    assert.equal(p.url(),base);
    assert.equal(await p.locator('link[rel=canonical]').evaluate(a=>a.href),base);
  };
  const travel=async(id,after)=>{
    await Promise.all([p.waitForEvent('domcontentloaded'),click(id)]);
    await ready(after);
  };
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('aurora.pals.journey.1')));
  try{
    await p.goto(base);await ready('menu');
    await click('garden');await p.waitForFunction(()=>document.getElementById('zone').textContent==='铃风镇');
    const home=await saved();
    await click('menu');await snap('guide');
    await travel('practiceGuide','leavePractice');
    await snap('practice');
    await click('wingTake');
    await p.waitForSelector('#wingTake[aria-current=true]');
    if(phone){
      await click('freeView');await click('menu');
      assert.equal(await p.locator('#practiceGuide').innerText(),'返回冒险');
      await travel('practiceGuide','menu');
    }else await travel('leavePractice','menu');
    assert.equal(await p.locator('#zone').innerText(),'铃风镇');
    const back=await saved();
    for(const k of ['x','z','yaw','fruit','friends'])assert.deepEqual(back[k],home[k]);
    await click('menu');await click('dressGuide');await ready('dressRoom');
    await snap('dress');await click('dressExit');await ready('menu');
    if(!phone){
      for(const [old,id] of [['?view=dress','dressRoom'],['?view=wardrobe&style=cocoa','closetPanel'],['?view=portrait&scene=lake','world'],['index.html?v=old','menu'],['storybook.html','menu'],['village.html','menu'],['castle/','menu'],['realm/','menu']]){
        await p.goto(base+old,{waitUntil:'commit'});await ready(id);
      }
    }
    assert.deepEqual(errors,[]);
    console.log(tag,'one public URL, practice, save restoration, dress and bookmarks OK');
  }finally{await p.close()}
}
(async()=>{
  const b=await chromium.launch({channel:process.env.WINTER_CHROME?'chrome':undefined,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{await verify(b,false);await verify(b,true)}finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
