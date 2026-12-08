const { chromium, devices } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const dir=process.env.WINTER_REPORT_DIR||"winter-visual-report";fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const browser=await chromium.launch({headless:true,args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
 const reports=[];
 try{
  for(const p of [{name:"desktop",options:{viewport:{width:1440,height:900},deviceScaleFactor:1},res:720,count:26956},{name:"mobile",options:{...devices["iPhone 13"],viewport:{width:390,height:844}},res:440,count:14844}]){
   const context=await browser.newContext(p.options),page=await context.newPage(),errors=[];
   page.on("pageerror",e=>errors.push(String(e)));page.on("console",msg=>{if(msg.type()==="error"&&/THREE|WebGL|Shader|Ice Nebula initialization/.test(msg.text()))errors.push(msg.text());});
   let r={};
   try{
    await page.goto("http://127.0.0.1:4173/Winter-Wonderland/?intro=0&spin=0&dof=0&res="+p.res,{waitUntil:"domcontentloaded",timeout:60000});
    await page.waitForFunction(()=>["true","error"].includes(document.querySelector(".xm-root")?.dataset.winterReady),{},{timeout:150000});
    await page.waitForTimeout(1800);
    r=await page.evaluate(()=>{
     const e=document.querySelector(".xm-root"),h=window.HDV,w=h?.world,c=h?.g?.camera,s=w?.winterCharacters,t=w?.iceNebulaTree;
     return {ready:e?.dataset.winterReady,error:e?.dataset.winterError,renderer:e?.dataset.winterRenderer,frames:h?.frames,version:e?.dataset.winterVersion,stats:w?.winterTreeStats,fallback:w?.winterTreeFallback,treeAttached:t?.parent===w?.scene,treeVisible:t?.visible,groundAttached:w?.groundMesh?.parent===w?.scene,groundVisible:w?.groundMesh?.visible,houses:w?.parts?.filter(p=>p.kind==="house"&&p.mesh?.visible).length,stageAttached:s?.parent===w?.scene,stageVisible:s?.visible,characters:h?.winterScene,cameraWidth:c?.right-c?.left,winterCamera:h?.winterCamera,status:document.querySelector(".xm-status")?.textContent};
    });
    assert.equal(r.ready,"true",r.error||"first frame not ready");assert.equal(r.renderer,"webgl");assert.equal(r.fallback,false);assert.equal(r.treeAttached,true);assert.equal(r.treeVisible,true);assert.equal(r.stats?.totalParticles,p.count);assert.equal(r.stats?.ribbons,3);assert.equal(r.groundAttached,true);assert.equal(r.groundVisible,true);assert.equal(r.houses,2);assert.equal(r.stageAttached,true);assert.equal(r.stageVisible,true);assert.equal(r.characters?.reindeerCount,2);assert.equal(r.characters?.santaVisible,true);assert.equal(r.characters?.sleighVisible,true);assert.ok(r.cameraWidth>=18.2,"island framing");assert.equal(errors.length,0,errors.join("\n"));r.pass=true;
   }catch(e){r.pass=false;r.failure=String(e);process.exitCode=1;}
   r.errors=errors;
   await page.screenshot({path:dir+"/"+p.name+".png",timeout:30000}).catch(e=>{r.screenshotError=String(e);});
   if(r.pass){await page.locator('[data-k="treeView"]').click({timeout:10000});
     const targetZoom = p.name==="mobile" ? .30 : .46;
     await page.waitForFunction((z)=>{const c=window.HDV?.winterCamera;return c&&Math.abs(c.zoomTarget-z)<.025&&Math.abs(c.panY)>.35;},targetZoom,{timeout:20000});
     await page.waitForTimeout(1200);
     const closeCamera=await page.evaluate(()=>window.HDV?.winterCamera);
     assert.ok(Math.abs(closeCamera.zoom-targetZoom)<.035,"tree close-up zoom did not settle");
     assert.ok(Math.abs(closeCamera.panY)>.35,"tree close-up did not pan to the tree");
     await page.screenshot({path:dir+"/"+p.name+"-tree.png",timeout:30000});
     await page.locator('[data-k="wide"]').click({timeout:10000});
     await page.waitForFunction(()=>{const c=window.HDV?.winterCamera;return c&&c.zoomTarget>=.79&&Math.abs(c.panX)<.15&&Math.abs(c.panY)<.15;},{},{timeout:20000});}
   reports.push({profile:p.name,...r});fs.writeFileSync(dir+"/report.json",JSON.stringify(reports,null,2));console.log(JSON.stringify(reports.at(-1)));await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
