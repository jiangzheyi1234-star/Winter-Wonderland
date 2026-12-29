'use strict';
// node test/eyeline.cjs [path/to/offline-dress.html]
// Sample the dressed WebGL character, including the portrait-expression clock,
// camera and panel shift. A unit test of the pocket pose alone misses these.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const url=process.argv[2]?pathToFileURL(path.resolve(process.argv[2])).href:
  pathToFileURL(path.resolve(__dirname,'../index.html')).href+'?view=dress';
function setup(){
  const raf=requestAnimationFrame.bind(window);
  let tick,draw,t=1200;
  performance.now=()=>t;
  window.requestAnimationFrame=f=>{if(f.name!=='tick')return raf(f);tick=f;return -1};
  localStorage.setItem('starbell.detail','fine');
  Object.defineProperty(window,'drawTraveler',{configurable:true,get:()=>draw,set:f=>{
    draw=(...args)=>{
      const result=f(...args),camera=args[7]?.camera;
      if(camera?.outfit&&!args[4])window.sample={root:args[0],camera,bones:snowWardrobeRig.anchors()};
      return result;
    };
  }});
  window.advance=n=>{
    for(let i=0;i<n;i++)tick(t+=90);
    const {root,camera:c,bones:b}=window.sample;
    const {sin,cos,hypot,atan2,PI}=Math;
    // As in the renderer, divide by forward depth before measuring the
    // slope. Window scale, pixel ratio and focal length cancel out.
    function project(p){
      const v=root.p(...p),x=v[0]-c.x,y=v[1]-c.y,z=v[2]-c.z;
      const forward=x*sin(c.yaw)-z*cos(c.yaw),d=forward*cos(c.pitch)+y*sin(c.pitch);
      return [(x*cos(c.yaw)+z*sin(c.yaw))/d,(y*cos(c.pitch)-forward*sin(c.pitch))/d];
    }
    const delta=(u,v)=>u.map((x,i)=>x-v[i]);
    const [x,y,z]=delta(b.rightEye,b.leftEye);
    const [dx,dy]=delta(project(b.rightEye),project(b.leftEye));
    const turn=k=>{
      const [x,,z]=delta(b['right'+k],b['left'+k]);
      return atan2(z,x);
    };
    const degrees=x=>Math.abs(x*180/PI);
    const twist=turn('UpperArm')-turn('UpperLeg');
    return {roll:degrees(atan2(y,hypot(x,z))),eyes:degrees(atan2(dy,Math.abs(dx))),
      twist:degrees(atan2(sin(twist),cos(twist)))};
  };
}
async function check(browser,width,height,reducedMotion){
  const p=await browser.newPage({offline:true,viewport:{width,height},reducedMotion,hasTouch:width<500,isMobile:width<500});
  try{
    await p.addInitScript(setup);
    await p.goto(url);
    await p.waitForSelector('body[data-ready=yes]',{timeout:60000});
    assert.equal(await p.evaluate(()=>document.body.dataset.renderer),'webgl2');
    assert.equal(await p.locator('[data-pose=front]').getAttribute('aria-pressed'),'true');
    const results={};
    for(const mode of ['front','pocket','balance','close']){
      if(mode!=='front')await p.locator('[data-pose='+mode+']').click({timeout:8000});
      const samples=await p.evaluate(()=>[advance(17),advance(6),advance(10)]);
      const peaks={};
      for(const k of ['roll','eyes','twist'])peaks[k]=Math.max(...samples.map(r=>r[k]));
      results[mode]=Object.fromEntries(Object.entries(peaks).map(([k,x])=>[k,+x.toFixed(2)]));
      const label=[width,height,mode,JSON.stringify(results[mode])].join(' ');
      assert(peaks.roll<(mode==='balance'?1.6:.8),label+' head roll');
      assert(peaks.eyes<4,label+' projected eye line');
      assert(peaks.twist<18,label+' opposing rotations of shoulders and hips');
    }
    console.log(JSON.stringify({width,height,reducedMotion,results}));
  }finally{await p.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    await check(browser,1280,720,'no-preference');
    await check(browser,390,844,'no-preference');
    await check(browser,1024,768,'reduce');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
