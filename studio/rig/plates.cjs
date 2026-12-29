'use strict';
// Run from the project root with Playwright and Chrome available.
// node studio/rig/plates.cjs [output-file]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const output=path.resolve(process.argv[2]||'journey/dress-plates.js');
const wardrobe=pathToFileURL(path.resolve('index.html')).href;
const shots=[
  ['berry','front',-5,173,83,18,{coat:'ash',pants:'tights',shoes:'bow',scarf:'berry'}],
  ['lake','front',14,181,85,25,{coat:'oat',pants:'denim',shoes:'loafer',scarf:'fjord'}],
  ['cocoa','front',-13,191,85,14,{coat:'flight',pants:'wide',shoes:'chelsea',scarf:'none'}]
];
function stage(){
  let factory,clock,time=1200,seed=963;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  performance.now=()=>time;
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>{if(f.name!=='tick')return raf(f);clock=f;return -1};
  localStorage.setItem('starbell.detail','fine');
  Object.defineProperty(window,'createTravelerControl',{configurable:true,get:()=>factory,set:fn=>{
    factory=(...a)=>window.wardrobeActor=fn(...a);
  }});
  window.frameAt=(angle,ticks)=>{
    const {rig,p}=wardrobeActor;
    rig.yaw=rig.outfit.yaw=p.yaw+Math.PI+angle*Math.PI/180;
    for(let i=0;i<ticks;i++)clock(time+=66);
  };
}
async function shoot(browser,[name,pose,angle,x,y,ticks,pieces]){
  const page=await browser.newPage({viewport:{width:900,height:1240},deviceScaleFactor:1,offline:true,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(stage);
    await page.goto(wardrobe+'?view=outfit&look='+pose,{waitUntil:'load'});
    await page.waitForSelector('body[data-ready=yes]',{timeout:50000});
    const ready=await page.evaluate(({pieces,angle,ticks})=>{
      snowWardrobe.wear(pieces);document.getElementById('hideLook').click();
      frameAt(angle,ticks);
      return {outfit:snowWardrobe.current(),pose:wardrobeActor.rig.outfit.view,
        clean:document.body.classList.contains('clean'),engine:document.body.dataset.renderer};
    },{pieces,angle,ticks});
    assert.deepEqual(ready,{outfit:pieces,pose,clean:true,engine:'webgl2'});
    const still=await page.screenshot({clip:{x,y,width:640,height:852}});
    const url=await page.evaluate(async src=>{
      const image=new Image();image.src=src;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=320;canvas.height=426;
      const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
      ctx.drawImage(image,0,0,320,426);
      return canvas.toDataURL('image/webp',.91);
    },'data:image/png;base64,'+still.toString('base64'));
    assert(url.startsWith('data:image/webp;base64,'));
    assert.deepEqual(errors,[]);
    console.log(name,pose,angle,url.length);
    return url;
  }finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const plates={};
    for(const shot of shots)plates[shot[0]]=await shoot(browser,shot);
    fs.writeFileSync(output,'// WebGL wardrobe stills from studio/rig/plates.cjs\nwindow.dressPlates='+JSON.stringify(plates)+';\n');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
