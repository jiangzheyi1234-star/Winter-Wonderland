// Deterministic, real-time game cinematography. The only override is the
// lens path. Action, cloth, lighting, reflection and weather are the game.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const mode=process.argv[2]||'preview',src=process.argv[3]||path.join(__dirname,'../index.html');
const full=mode==='movie',still=mode==='still',fps=24,inspect=mode==='steps';
const dir=path.resolve(process.env.WINTER_FRAMES||path.join(__dirname,'build',mode));
const url=/^https?:/.test(src)?src:pathToFileURL(path.resolve(src)).href;
const width=(full||still)?1920:1152,height=width*9/16;
const prime=[34,-6,-.163];
const shots=[
  ['cove',66,prime],
  ['wind',240,prime],
  ['walk',176,[21,-11,0]],
  ['run',72,[25,-14,-.91]],
  ['town',84,[0,37,0]],
  ['stairs',86,[0,37,0]],
  ['bridge',74,[0,-20,0]],
  ['after',162,prime]
];
function install({width,height,shot,origin,mode,fps}){
  let seed=48371;
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  localStorage.setItem('starbell.detail','fine');
  localStorage.setItem('aurora.pals.journey.1',JSON.stringify({x:origin[0],z:origin[1],yaw:origin[2]}));
  let frame=0,t=1000,queue=[],ctrl,shotU=0;
  const key=(code,on)=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,cancelable:true}));
  window.requestAnimationFrame=fn=>queue.push(fn);
  performance.now=()=>t;
  const next=()=>{
    t=1000+1000*++frame/fps;
    const q=queue;queue=[];
    for(const f of q)f(t);
  };
  const hook=(name,wrap)=>{
    let fn;Object.defineProperty(window,name,{configurable:true,get:()=>fn,set:raw=>{fn=wrap(raw)}});
  };
  const {sin,cos,atan2,PI,hypot}=Math;
  hook('createTravelerControl',raw=>function(...args){
    const c=ctrl=raw(...args),old=c.camera;
    c.camera=function(focal){
      const cam=old(focal),p=c.p,base=origin[2];
      const u=shotU*shotU*(3-2*shotU);
      // Distances and heights in metres, focal length in frame heights.
      function orbit(az,d,eye,target,k,shift=0,macro=0){
        cam.x=p.x-d*sin(az);cam.z=p.z+d*cos(az);cam.y=p.y+eye;
        cam.yaw=az+shift;cam.pitch=atan2(target-eye,d);
        cam.focal=k*height;cam.macro=macro;
        cam.firSight=null;cam.behindFirCut=null;
      }
      if(shot==='cove')orbit(base+.018*(u-.5),8.39-.88*u,2.5-.28*u,2.99-.33*u,.78+.024*u,-.006);
      if(shot==='wind'){
        // Let the in-game portrait view drive gaze, breath and expression.
        const angle=base-PI-.38+.32*u;
        c.rig.yaw=angle;
        orbit(angle+(cam.portraitTurn||0),1.59-.26*u,1.654+.015*u,1.635+.014*u,1.78+.13*u,0,1.);
      }
      // "walk" is the playable tracking view, with no camera override.
      if(shot==='run')orbit(base+.51-.19*u,6.28+.68*u,1.16+.77*u,1.71+.75*u,1.14-.056*u,-.071);
      if(shot==='town')orbit(base+.035-.061*u,5.7+.34*u,2.399-.24*u,2.231-.24*u,.93+.04*u,.014);
      if(shot==='bridge')orbit(base-.087+.113*u,6.41+.22*u,1.65-.21*u,2.61-.03*u,.866,-.025);
      if(shot==='after')orbit(base+.078-.043*u,5.29+2.21*u,1.73+.49*u,2.29+.365*u,.887-.086*u,-.013);
      if(shot==='steps')orbit(base-PI/2,3.34,1.02,.94,1.539,0);
      if(shot==='angle')orbit(base-2.49,2.3,1.49,1.35,1.815,0,.52);
      return cam;
    };return c;
  });
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{alpha:false});ctx.imageSmoothingQuality='high';
  const capture=()=>{
    for(const id of ['sky','world','effects'])ctx.drawImage(document.getElementById(id),0,0,width,height);
    return canvas.toDataURL(mode==='still'?'image/png':'image/jpeg',.975).split(',')[1];
  };
  window.roll={
    prime(){
      if(document.body.classList.contains('portrait-mode')){key('KeyV',true);key('KeyV',false)}
      key('KeyP',true);key('KeyP',false);
      for(let i=0;i<9;i++)next();
      if(shot==='walk'){key('KeyJ',true);key('KeyJ',false);next()}
      if(shot==='wind'){key('KeyV',true);key('KeyV',false)}
      if(shot==='stairs'){
        key('KeyT',true);key('KeyT',false);
        for(let i=0;i<66;i++)next();
      }
      if(shot==='run'){key('KeyW',true);for(let i=0;i<12;i++)next()}
      if(shot==='town'||shot==='bridge')key('KeyW',true);
    },
    sample(i,n,save){
      shotU=i/(n-1);
      const action=(at,k,on)=>{if(i===at)key(k,on)};
      if(shot==='walk'){
        action(10,'KeyW',true);action(86,'ShiftLeft',true);
        action(n-42,'ShiftLeft',false);action(n-26,'KeyW',false);
      }
      if(shot==='steps'){
        action(4,'KeyW',true);action(48,'ShiftLeft',true);
        action(85,'KeyW',false);action(85,'ShiftLeft',false);
      }
      if(shot==='run'){action(1,'ShiftLeft',true);action(n-19,'ShiftLeft',false)}
      if(shot==='town')action(n-15,'KeyW',false);
      if(shot==='bridge')action(n-24,'KeyW',false);
      if(shot==='after')action(14,'KeyQ',true);
      next();
      const {x,y,z,yaw,speed}=ctrl.p;
      return {jpeg:save?capture():null,x,y,z,yaw,speed};
    }
  };
}
(async()=>{
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({channel:process.env.WINTER_CHROME?'chrome':undefined,
    args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    let count=0;
    const list=inspect?[['steps',106,[21,-11,0]]]:shots;
    const only=(process.env.WINTER_SHOTS||'').split(',').filter(Boolean),takes=[];
    for(const [shot,n,origin] of list){
      if(only.length&&!only.includes(shot)){count+=n;continue}
      const page=await browser.newPage({viewport:{width,height},offline:!/^https?:/.test(url)});
      const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
      page.on('request',req=>{if(!/^https?:/.test(url)&&/^https?:/.test(req.url()))errors.push('Unexpected request')});
      await page.addInitScript(install,{width,height,shot,origin,mode,fps});
      await page.goto(url,{waitUntil:'load',timeout:90000});
      await page.waitForFunction(()=>document.body?.dataset.ready==='yes',null,{polling:75,timeout:65000});
      await page.evaluate(()=>roll.prime());
      const start=count,frames=[];
      let last;
      for(let i=0;i<n;i++){
        const capture=full||inspect||i===0||i===n-1||i===Math.floor(.53*n)||
          (shot==='wind'&&[13,44,87,103,106,151,215].includes(i));
        const result=await page.evaluate(args=>roll.sample(...args),[i,n,capture]);
        if(errors.length)throw Error(errors[0]);
        if(capture){
          const name=full||inspect?'f'+String(count).padStart(4,'0'):shot+'-'+String(i).padStart(3,'0');
          fs.writeFileSync(path.join(dir,name+(still?'.png':'.jpg')),Buffer.from(result.jpeg,'base64'));
        }
        delete result.jpeg;
        frames.push(result);count++;last=result;
      }
      if(await page.evaluate(()=>document.body.dataset.renderer)!=='webgl2')throw Error('WebGL2 required');
      await page.close();takes.push({shot,start,n,frames});
      console.log(shot,start,n,'frames, endpoint',last.x.toFixed(2),last.z.toFixed(2));
    }
    fs.writeFileSync(path.join(dir,'shotlist.json'),JSON.stringify({fps,width,height,count,takes}));
    console.log(dir,count);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
