const { chromium, devices } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const dir=process.env.WINTER_REPORT_DIR||"winter-visual-report";fs.mkdirSync(dir,{recursive:true});
const base = "http://127.0.0.1:4173/Winter-Wonderland/";


async function verifyRealm(page,profile,renderer) {
  await page.waitForSelector('body[data-ready="true"]', {timeout:45000});
  assert.equal(await page.locator('body').getAttribute('data-renderer'),renderer);
  const coords=page.locator('#coordinates');
  assert.match(await coords.innerText(),/X 0\s+Y 5\s+Z 29/);
  await page.screenshot({path:dir+'/'+profile+'-realm.png'});
  await page.keyboard.down('w');
  try { await page.waitForFunction(()=>!document.querySelector('#coordinates').textContent.endsWith('Z 29')); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('f');
  await page.waitForSelector('body.flying');
  await page.keyboard.down('Space');
  try { await page.waitForFunction(()=>!/Y 5\s+Z/.test(document.querySelector('#coordinates').textContent)); }
  finally { await page.keyboard.up('Space'); }
  await page.keyboard.press('r');
  await page.keyboard.press('m');
  await page.locator('#destinations button').first().click();
  await page.getByText(/冰宫来信 · /).waitFor();
  if (profile==='mobile') {
    await page.locator('#stick').waitFor();
    await page.locator('#flight').tap();
    await page.waitForSelector('body.flying');
    await page.keyboard.press('r');
  }
  const {width,height}=page.viewportSize();
  await page.mouse.move(width*.5,height*.45);
  await page.mouse.down();
  await page.mouse.move(width*.5,height*.45+142,{steps:3});
  await page.mouse.up();
  const size=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('winter.snowfall.blocks.v1')||'[]').length);
  await page.keyboard.press('3');
  await page.mouse.click(width*.5,height*.5,{button:'right'});
  assert.equal(await size(),1,'place blue ice');
  await page.mouse.click(width*.5,height*.5);
  assert.equal(await size(),0,'mine blue ice');
  await page.keyboard.press('z');
  assert.equal(await size(),1,'undo mining');
  await page.keyboard.press('z');
  assert.equal(await size(),0,'undo construction');
  console.log('Verified realm',profile,renderer,'WASD, flight, map, editing, undo');
}

async function verifyCastle(page, profile) {
  const scene = n => page.locator('body[data-scene="' + n + '"]').waitFor({ state: "visible" });
  const open = async (trigger, id) => {
    await page.locator(trigger).click();
    const dialog = page.locator("dialog#" + id);
    await dialog.waitFor({ state: "visible" });
    return dialog;
  };
  const dismiss = async dialog => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  };
  await scene(0);
  await page.waitForFunction(() => document.querySelector("#palace")?.naturalWidth > 0);
  await page.locator("#palace").waitFor({ state: "visible" });
  await page.screenshot({ path: dir + "/" + profile + "-castle.png" });
  await dismiss(await open("#letterBtn", "letter"));
  for (const n of [1, 2]) {
    await page.locator("#action").click();
    await scene(n);
  }
  await dismiss(await open("#action", "wish"));
  const map = await open("#mapBtn", "map");
  const village = map.locator('a[href^="./village.html"]');
  await village.waitFor({ state: "visible" });
  const villageURL = new URL(await village.getAttribute('href'), base);
  assert.match(villageURL.searchParams.get('v') || '', /^[a-f0-9]{12}$/);
  assert.equal(await page.locator('script[src*=".js?v="]').count(), 4);
  await map.locator('[data-go="0"]').click();
  await map.waitFor({ state: "hidden" });
  await scene(0);
  // Also exercise the no-WebGL route, after the normal 3D checks passed.
  const fallback = await page.context().newPage();
  await fallback.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind, ...args) {
      return kind.includes('webgl') ? null : get.call(this, kind, ...args);
    };
  });
  try {
    await fallback.goto(villageURL.href, {waitUntil:'commit'});
    await fallback.locator('body[data-scene="3"]').waitFor();
    assert.ok(await fallback.locator('#village').evaluate(el => el.naturalWidth > 0));
    await fallback.locator('#action').click();
    await fallback.locator('body[data-scene="0"]').waitFor();
    console.log("Verified illustrated village without WebGL on " + profile);
    await fallback.goto(base);
    await verifyRealm(fallback,profile+'-fallback','software');
  } finally {
    await fallback.close();
  }
}

async function verifyVillageControls(page) {
  // Exercise the player lifecycle without depending on a third-party service.
  await page.route("https://player.bilibili.com/**", route =>
    route.fulfill({ contentType: "text/html", body: "<title>Test player</title>" }));
  const card = page.locator(".xm-love-player");
  const frame = card.locator("iframe");
  assert.equal(await card.isVisible(), false);
  assert.equal(await frame.getAttribute("src"), null);
  await page.locator('[data-k="loveMusic"]').click();
  await card.waitFor({ state: "visible" });
  assert.ok((await frame.getAttribute("src"))?.includes("BV1bS42197xd"));
  await card.locator("button").click();
  await card.waitFor({ state: "hidden" });
  assert.equal(await frame.getAttribute("src"), null);
  await page.locator(".xm-bar .xm-castle").click();
  await page.waitForURL(base);
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
 const reports=[];
 try{
  for(const p of [{name:"desktop",options:{viewport:{width:1440,height:900},deviceScaleFactor:1},res:720,count:23500},{name:"mobile",options:{...devices["iPhone 13"],viewport:{width:390,height:844}},res:440,count:13380}]){
   const context=await browser.newContext(p.options),page=await context.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(String(e)));page.on("console",msg=>{if(msg.type()==="error"&&/THREE|WebGL|Shader|Ice Nebula initialization/.test(msg.text()))errors.push(msg.text());});
   let r={};
   try{
    await page.goto(base+"village.html?intro=0&spin=0&dof=0&res="+p.res,{waitUntil:"domcontentloaded",timeout:60000});
    await page.waitForFunction(()=>{
      const status=document.querySelector(".xm-root")?.dataset.winterReady;
      return status==="error" || (status==="true" && window.HDV?.frames>=4);
    },null,{timeout:150000});
    r=await page.evaluate(()=>{
     const e=document.querySelector(".xm-root"),h=window.HDV,w=h?.world,c=h?.g?.camera,s=w?.winterCharacters,t=w?.iceNebulaTree;
     return {ready:e?.dataset.winterReady,error:e?.dataset.winterError,renderer:e?.dataset.winterRenderer,frames:h?.frames,version:e?.dataset.winterVersion,stats:w?.winterTreeStats,fallback:w?.winterTreeFallback,treeAttached:t?.parent===w?.scene,treeVisible:t?.visible,groundAttached:w?.groundMesh?.parent===w?.scene,groundVisible:w?.groundMesh?.visible,houses:w?.parts?.filter(p=>p.kind==="house"&&p.mesh?.visible).length,stageAttached:s?.parent===w?.scene,stageVisible:s?.visible,characters:h?.winterScene,cameraWidth:c?.right-c?.left,winterCamera:h?.winterCamera,status:document.querySelector(".xm-status")?.textContent};
    });
    assert.equal(r.ready,"true",r.error||"first frame not ready");assert.equal(r.renderer,"webgl");assert.equal(r.fallback,false);assert.equal(r.treeAttached,true);assert.equal(r.treeVisible,true);assert.equal(r.stats?.totalParticles,p.count);assert.equal(r.stats?.foliage,p.name==="desktop"?16500:9500);assert.equal(r.stats?.mist,p.name==="desktop"?4500:2500);assert.equal(r.stats?.ribbons,3);assert.equal(r.stats?.hero,p.name==="desktop"?700:420);assert.equal(r.groundAttached,true);assert.equal(r.groundVisible,true);assert.equal(r.houses,2);assert.equal(r.stageAttached,true);assert.equal(r.stageVisible,true);assert.equal(r.characters?.reindeerCount,2);assert.equal(r.characters?.santaVisible,true);assert.equal(r.characters?.sleighVisible,true);assert.ok(r.cameraWidth>=18.2,"island framing");assert.equal(errors.length,0,errors.join("\n"));r.pass=true;
   }catch(e){r.pass=false;r.failure=String(e);process.exitCode=1;}
   r.errors=errors;
   await page.screenshot({path:dir+"/"+p.name+".png",timeout:30000}).catch(e=>{r.screenshotError=String(e);});
   if(r.pass){await page.locator('[data-k="treeView"]').click({timeout:10000});
     const targetZoom = p.name==="mobile" ? .42 : .58;
     await page.waitForFunction((z)=>{const c=window.HDV?.winterCamera;return c&&Math.abs(c.zoomTarget-z)<.025&&Math.abs(c.zoom-z)<.02&&Math.abs(c.panY)>.35;},targetZoom,{timeout:20000});
     const closeCamera=await page.evaluate(()=>{
       const h=window.HDV,c=h?.g?.camera,t=h?.world?.iceNebulaTree;
       if(!c||!t)return null;
       t.updateMatrixWorld(true);
       const p=t.localToWorld(new (c.position.constructor)(0,5.15,0));
       const e=c.matrixWorldInverse.elements,px=p.x,py=p.y,pz=p.z;
       const x=e[0]*px+e[4]*py+e[8]*pz+e[12],y=e[1]*px+e[5]*py+e[9]*pz+e[13],z=e[2]*px+e[6]*py+e[10]*pz+e[14];
       const q=c.projectionMatrix.elements,w=q[3]*x+q[7]*y+q[11]*z+q[15];
       return {...h.winterCamera,treeCenterNdcX:(q[0]*x+q[4]*y+q[8]*z+q[12])/w,treeCenterNdcY:(q[1]*x+q[5]*y+q[9]*z+q[13])/w};
     });
     r.closeCamera=closeCamera;
     console.log("TREE_CAMERA_CLOSEUP "+p.name+" "+JSON.stringify(closeCamera));
     await page.screenshot({path:dir+"/"+p.name+"-tree.png",timeout:30000});
     assert.ok(closeCamera,"tree camera diagnostics missing");
     assert.ok(Math.abs(closeCamera.zoom-targetZoom)<.035,"tree close-up zoom did not settle");
     assert.ok(Math.abs(closeCamera.treeCenterNdcX)<.18,"tree close-up is not horizontally centered");
     assert.ok(Math.abs(closeCamera.treeCenterNdcY)<.18,"tree close-up is not vertically centered");
     await page.locator('[data-k="wide"]').click({timeout:10000});
     await page.waitForFunction(()=>{const c=window.HDV?.winterCamera;return c&&c.zoomTarget>=.79&&Math.abs(c.panX)<.15&&Math.abs(c.panY)<.15;},{},{timeout:20000});}
   try {
     if (r.pass) await verifyVillageControls(page);
     else await page.goto(base);
     await verifyRealm(page, p.name, 'webgl2');
     await page.goto(base+'storybook.html');
     await verifyCastle(page, p.name);
     assert.equal(errors.length, 0, errors.join("\n"));
     r.castle = true;
   } catch (error) {
     r.pass = r.castle = false;
     r.castleFailure = String(error);
     process.exitCode = 1;
     await page.screenshot({ path: dir + "/" + p.name + "-failure.png" }).catch(() => {});
   }
   reports.push({profile:p.name,...r});fs.writeFileSync(dir+"/report.json",JSON.stringify(reports,null,2));console.log(JSON.stringify(reports.at(-1)));await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
