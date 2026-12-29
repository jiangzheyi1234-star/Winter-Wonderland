'use strict';
// Run on the built website via WINTER_BASE_URL, or open the local index.
const { chromium }=require('playwright');
const { pathToFileURL }=require('node:url');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.env.WINTER_BASE_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const out=process.env.WINTER_REPORT_DIR,save='starbell.wardrobe.1';
async function verify(browser,touch){
  const tag=touch?'phone':'desktop',errors=[];
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:740},
    deviceScaleFactor:1,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.message));
  const see=q=>page.locator(q).isVisible();
  const pick=async q=>touch?page.locator(q).tap():page.locator(q).click();
  const shot=async label=>{if(out)await page.screenshot({path:path.join(out,tag+'-'+label+'.png')})};
  const check=async()=>{
    const clipped=await page.evaluate(()=>{
      const result=[];
      for(const b of document.querySelectorAll('#hud nav button, #place button,#closetPanel button,#stick')){
        const r=b.getBoundingClientRect();if(!r.width||!r.height)continue;
        if(r.x<0||r.y<0||r.bottom>innerHeight||r.right>innerWidth||
           !b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)))result.push(b.id||b.textContent);
      }
      return result;
    });
    assert.deepEqual(clipped,[],'overlapping wardrobe controls');
  };
  try{
    await page.goto(base,{waitUntil:'load',timeout:50000});
    const ready=()=>page.waitForSelector('body[data-ready=yes]',{timeout:50000});
    await ready();
    const zone=await page.locator('#zone').textContent();
    await check();await pick('#quickDress');await check();
    await pick('[data-coat=oat]');await pick('[data-scarf=fjord]');
    assert.equal(await page.locator('#zone').textContent(),zone);
    assert(!await see('#outfitBar'));
    await page.waitForTimeout(450);await shot('wear');
    const outfit=()=>page.evaluate(()=>snowWardrobe.current());
    assert.deepEqual(await outfit(),{coat:'oat',pants:'tights',shoes:'bow',scarf:'fjord'});
    assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save),await outfit());
    if(touch){
      for(const [width,height] of [[320,568],[568,320],[390,844]]){
        await page.setViewportSize({width,height});await page.waitForTimeout(200);await check();await shot(String(width));
      }
    }else{
      await page.keyboard.press('Escape');assert(!await see('#closetPanel'));
      await page.keyboard.press('i');assert(await see('#closetPanel'));
    }
    await pick('#tryAtLake');assert(await see('#outfitBar')&&await see('#closetPanel'));
    if(touch)await page.touchscreen.tap(180,330);else await page.mouse.click(580,345);
    assert(!await see('#closetPanel')&&await see('#outfitBar'),'tap dismisses drawer only');
    await pick('[data-look=shoes]');await pick('#closetToggle');
    await pick('[data-pants=denim]');await pick('[data-shoes=loafer]');await pick('[data-shoes=lace]');
    assert.equal(await page.locator('[data-look=shoes]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await outfit(),{coat:'oat',pants:'denim',shoes:'lace',scarf:'fjord'});
    await pick('[data-coat=ash]');
    assert.equal(await page.locator('[data-look=front]').getAttribute('aria-pressed'),'true');
    await pick('[data-look=pocket]');await pick('[data-coat=oat]');
    assert.equal(await page.locator('[data-look=pocket]').getAttribute('aria-pressed'),'true');
    await pick('#leaveLook');assert(await see('#quickDress')&&!await see('#closetPanel'));
    await page.reload({waitUntil:'load',timeout:50000});await ready();
    assert.deepEqual(await outfit(),{coat:'oat',pants:'denim',shoes:'lace',scarf:'fjord'});
    const saved=await outfit();
    const preview=new URL(base);
    preview.search='?view=wardrobe&style=cocoa';
    await page.goto(preview.href,{waitUntil:'load',timeout:50000});await ready();
    const cocoa={coat:'flight',pants:'wide',shoes:'chelsea',scarf:'none'};
    const stored=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),save);
    assert.deepEqual(await outfit(),cocoa);
    assert.deepEqual(await stored(),saved,'opening a look wrote to wardrobe storage');
    await check();await shot('preview');
    await pick('#leaveLook');
    assert.deepEqual(await outfit(),saved,'leaving a preview lost the previous outfit');
    await pick('#quickDress');
    await pick('[data-style=berry]');
    assert.deepEqual(await outfit(),{coat:'ash',pants:'tights',shoes:'bow',scarf:'berry'});
    await pick('[data-style=lake]');
    assert.deepEqual(await outfit(),{coat:'oat',pants:'denim',shoes:'loafer',scarf:'fjord'});
    await pick('[data-style=cocoa]');
    assert.deepEqual(await outfit(),cocoa);assert.deepEqual(await stored(),cocoa);
    await pick('[data-shoes=bow]');
    assert.deepEqual(await outfit(),{...cocoa,shoes:'bow'});
    assert.equal(await page.locator('[data-style][aria-pressed=true]').count(),0);
    await pick('[data-shoes=chelsea]');
    assert.equal(await page.locator('[data-style=cocoa]').getAttribute('aria-pressed'),'true');
    await page.goto(base,{waitUntil:'load',timeout:50000});await ready();
    assert.deepEqual(await outfit(),cocoa);
    assert.deepEqual(errors,[]);console.log(tag,'in-place wear, fitting, preview, looks and reload passed');
  }catch(e){await shot('failure');console.error(errors);throw e}
  finally{await page.close()}
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({headless:true,...(process.env.WINTER_CHROME?{channel:'chrome'}:{}),
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{await verify(browser,false);await verify(browser,true)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
