'use strict';
// WINTER_REPORT_DIR optionally captures the visual checks. Run from the repository root.
const {chromium}=require("playwright"),path=require("node:path"),assert=require("node:assert/strict"),fs=require("node:fs"),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve("index.html")).href;
const dir=process.env.WINTER_REPORT_DIR;
if(dir)fs.mkdirSync(dir,{recursive:true});
const KEY='starbell.wardrobe.1',book='starbell.lookbook.1';
const berry={coat:'ash',pants:'tights',shoes:'bow',scarf:'berry'},lake={coat:'oat',pants:'denim',shoes:'loafer',scarf:'fjord'},cocoa={coat:'flight',pants:'wide',shoes:'chelsea',scarf:'none'};
async function run(b,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1280,height:720};
 const tag=mobile?'phone':'desk',p=await b.newPage({viewport,hasTouch:mobile,isMobile:mobile,offline:true,reducedMotion:'no-preference'});
 const issues=[],errors=[];
 const shot=async label=>dir&&p.screenshot({path:path.join(dir,tag+'-'+label+'.png')});
 const check=async label=>{
  const result=await p.evaluate(()=>{
   const issues=[];
   for(const b of document.querySelectorAll('#dressRoom button, #closet button,#outfitBar button,#quickDress,#practice button')){
    const {x,y,width:w,height:h}=b.getBoundingClientRect();if(!w||!h)continue;
    const node=document.elementFromPoint(x+w/2,y+h/2);
    if(x<-.1||y<-.1||x+w>innerWidth+.1||y+h>innerHeight+.1||!b.contains(node)||b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)
      issues.push([b.id||b.textContent.trim(),[x,y,w,h].map(Math.round),b.scrollHeight,b.scrollWidth,node?.id||node?.textContent.slice(0,10)]);
   }
   return issues;
  });if(result.length)issues.push([label,...result]);
 };
 const go=async q=>{await p.goto(url+q,{waitUntil:'load',timeout:60000});await p.waitForSelector('body[data-ready=yes]',{timeout:60000});await wait(360)};
 const loc=s=>p.locator(s),pick=s=>mobile?loc(s).tap({timeout:15000}):loc(s).click({timeout:15000}),wait=t=>p.waitForTimeout(t);
 const visible=s=>loc(s).isVisible(),press=k=>p.keyboard.press(k);
 const storage=k=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
 const outfit=()=>p.evaluate(()=>snowWardrobe.current());
 const outfitAssert=async (x,y=null)=>{assert.deepEqual(await outfit(),x);assert.deepEqual(await storage(KEY),y)};
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
 try{
  await go('?view=dress');await check('main');await shot('main');
  await press('Tab');assert(await loc('#dressExit').evaluate(el=>document.activeElement===el));
  await press('Shift+Tab');assert(await loc('#dressApply').evaluate(el=>document.activeElement===el));
  await outfitAssert(berry);
  await pick('[data-ensemble=lake]');await wait(350);await shot('lake');
  await pick('[data-pose=shoes]');await pick('[data-category=shoes]');await pick('[data-piece=bow]');
  const h={...lake,shoes:'bow'};
  await outfitAssert(h);
  await wait(620);await check('shoes');await shot('shoes');
  await pick('#dressCompare');assert(await loc('#dressApply').isDisabled());await outfitAssert(berry);
  await pick('#dressCompare');await outfitAssert(h);await pick('#dressPin');assert.deepEqual(await storage(book),[h]);
  await pick('#dressReset');await outfitAssert(berry);
  await pick('#dressLibrary');await wait(200);await shot('library');
  await pick('[data-saved-look="0"]');await outfitAssert(h);
  await pick('#dressApply');await outfitAssert(h,h);
  assert(!await visible('#dressRoom'));await pick('#quickDress');await check('quick');await shot('quick');await pick('#dressOpen');
  await wait(400);await check('return-to-room');await pick('[data-category=scarf]');await pick('[data-piece=none]');await press('i');assert(await visible('#dressRoom'));
  await press('w');await press('p');await press('h');assert(await visible('#dressRoom'));await press('Escape');await outfitAssert(h,h);
  assert(await visible('#closetPanel'));await check('quick-again');
  await pick('#tryAtLake');await wait(490);await check('wardrobe');await shot('wardrobe');
  await pick('[data-look=balance]');await pick('#stillAir');await pick('#dressOpen');await pick('#dressWind');await pick('#dressExit');
  assert.equal(await loc('#stillAir').getAttribute('aria-pressed'),'true');assert.equal(await loc('[data-look=balance]').getAttribute('aria-pressed'),'true');
  await pick('#leaveLook');await outfitAssert(h,h);
  console.log(tag,'basic OK');
  await go('?view=wardrobe&style=cocoa&look=shoes');await outfitAssert(cocoa,h);
  await pick('#dressOpen');await pick('[data-category=coat]');await pick('[data-piece=ash]');await pick('#dressExit');
  await outfitAssert(cocoa,h);assert.equal(await loc('[data-look=shoes]').getAttribute('aria-pressed'),'true');
  await pick('#leaveLook');await outfitAssert(h,h);
  await go('?view=wardrobe&style=cocoa');await pick('#dressOpen');await pick('#dressApply');await pick('#leaveLook');await outfitAssert(cocoa,cocoa);
  await press('u');assert(await visible('#dressRoom'));await pick('#dressLibrary');assert.equal(await loc('.savedLook').count(),1);
  await pick('.removeLook');assert.deepEqual(await storage(book),[]);
  await press('Escape');assert(!await visible('#dressBook'));assert(await visible('#dressRoom'));
  console.log(tag,'preview OK');
  for(const [width,height] of (mobile?[[320,568],[568,320],[375,667],[844,390],[768,1024],[390,844]]:[[812,611],[900,610],[1024,768],[1366,768],[1440,900],[1024,1024]])){
   const lab=width+'x'+height;
   await p.setViewportSize({width,height});await wait(460);if(await visible('[data-category=all]'))await pick('[data-category=all]');
   await check(lab);await shot(lab);await pick('[data-pose=balance]');await wait(500);await shot(lab+'-bag');
   await pick('[data-pose=pocket]');await pick('[data-category=pants]');await check(lab+'-pants');
  }
  await press('u');assert(!await visible('#dressRoom'));
  await go('?view=motion');await check('motion');await pick('#dressOpen');await pick('#dressExit');await wait(300);await check('motion2');await shot('motion2');
  await pick('#runTake');await wait(1050);await shot('motion3');
  await pick('#wingTake');await pick('#halfSpeed');await pick('#dressOpen');await pick('#dressExit');
  assert.equal(await loc('#wingTake').getAttribute('aria-current'),'true');
  assert.equal(await loc('#halfSpeed').getAttribute('aria-pressed'),'true');
  await go('?view=portrait&scene=lake');await press('u');await pick('#dressExit');
  assert(await p.evaluate(()=>document.body.matches('.portrait-mode.clean')));
  await go('?view=wardrobe&look=balance');await pick('#hideLook');await press('u');await pick('#dressExit');
  assert(await p.evaluate(()=>document.body.matches('.outfit-mode.clean')));
  await go('');await press('h');await pick('#dressGuide');await pick('#dressExit');await wait(180);await check('guide');await shot('guide');
  assert.deepEqual(issues,[]);assert.deepEqual(errors,[]);
 }catch(e){await shot('fail');throw e}
 finally{console.log(tag,JSON.stringify({issues,errors}));await p.close()}
}
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});try{await run(b,false);await run(b,true)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
