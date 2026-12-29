'use strict';
// Local-only Chrome A/B of the subdirectory deployment and standalone outfit export.
// node compare.cjs [--dist DIR] [--offline FILE] [--out DIR] [--mobile] [--strict]
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {once}=require('node:events'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {chromium}=require('playwright');
const {PNG}=require(path.join(path.dirname(require.resolve('playwright-core/package.json')),'lib/utilsBundle.js'));
const opt=(name,def)=>{const i=process.argv.indexOf('--'+name);return i<0?def:process.argv[i+1]};
const flag=name=>process.argv.includes('--'+name);
const dist=fs.realpathSync(path.resolve(opt('dist',path.join(__dirname,'../dist'))));
const offline=fs.realpathSync(path.resolve(opt('offline',path.join(__dirname,'../星铃物语-晴岚-穿搭.html'))));
const mobile=flag('mobile'),out=path.resolve(opt('out',path.join(__dirname,'../winter-visual-report',mobile?'mobile':'desktop')));
const viewport={width:+opt('width',mobile?390:1280),height:+opt('height',mobile?844:720)};
const cfg={seed:+opt('seed',61037),detail:opt('detail','fine'),span:+opt('ms',850),step:+opt('step',100)};
assert(['fine','auto','light'].includes(cfg.detail));
assert(cfg.span>0&&cfg.step>=34&&cfg.step<=400&&Number.isSafeInteger(cfg.seed));
assert(fs.statSync(path.join(dist,'index.html')).isFile()&&fs.statSync(offline).isFile());
fs.mkdirSync(out,{recursive:true});
const sha=a=>createHash('sha256').update(a).digest('hex');
const cases=[
  {name:'front',look:'front',coat:'ash',scarf:'berry'},
  {name:'pocket',look:'pocket',coat:'ash',scarf:'berry'},
  {name:'carry',look:'balance',coat:'oat',scarf:'fjord'},
  {name:'back',look:'back',coat:'oat',scarf:'none'}
];
const prefix='/Winter-Wonderland/';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const httpFiles=new Set();
// Optional third arm. Only the three local sky responses change. The first
// two runs are always unmodified HTTP vs unmodified file, even with --control.
let replacement=null;
const matchedPlates=new Set();
function embeddedPlates(){
  const m=fs.readFileSync(offline,'utf8').match(/window\.sunrisePlates\s*=\s*(\[[^\]]+\])/);
  assert(m,'Offline export lacks sunrisePlates');
  const plates=JSON.parse(m[1]);
  assert.equal(plates.length,3);
  return new Map(['north','east','west'].map((side,i)=>{
    const prefix='data:image/png;base64,';
    assert(plates[i].startsWith(prefix),'Expected a standalone PNG plate');
    return ['journey/'+side+'.webp',Buffer.from(plates[i].slice(prefix.length),'base64')];
  }));
}
const server=http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(url.pathname);
    if(!pathname.startsWith(prefix)||req.method!=='GET')throw Error('not a local asset');
    const rel=pathname.slice(prefix.length)||'index.html';
    const file=fs.realpathSync(path.resolve(dist,rel));
    if(!file.startsWith(dist+path.sep)||!fs.statSync(file).isFile())throw Error('asset outside root');
    const type=types[path.extname(file)];if(!type)throw Error('unsupported');
    if(replacement?.has(rel)){
      matchedPlates.add(rel);res.setHeader('Content-Type','image/png');res.setHeader('Cache-Control','no-store');
      res.end(replacement.get(rel));return;
    }
    httpFiles.add(rel);res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');
    res.end(fs.readFileSync(file));
  }catch{res.writeHead(404).end()}
});

function observe({seed,detail,step,span}){
  let rng=seed>>>0,draws=0,now=1000,scheduled,grab=false,hero=null,cam=null;
  Math.random=()=>{draws++;rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
  performance.now=()=>now;
  Date.now=()=>1767225600000+now;
  localStorage.clear();localStorage.setItem('starbell.detail',detail);
  const raf=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>{if(f.name!=='tick')return raf(f);scheduled=f;return -1};
  const hook=(name,wrap)=>{
    let fn;
    Object.defineProperty(window,name,{configurable:true,get:()=>fn,set:raw=>{fn=wrap(raw)}});
  };
  // Delimit only the player's draw in the live mesh. g.build() has already
  // smoothed normals and is about to pass these same buffers to WebGL.
  hook('artist',make=>(...a)=>{
    const g=make(...a);if(!g.onSection)return g;
    let from=-1,to=-1;
    g.onSection((id,n)=>{if(id==='ab-in')from=n;if(id==='ab-out')to=n});
    const build=g.build;
    g.build=()=>{
      const mesh=build.call(g);
      if(grab&&from>=0&&to>from)hero={data:mesh.data.slice(from*18,to*18),surface:mesh.surface.slice(from*12,to*12)};
      from=to=-1;return mesh;
    };
    return g;
  });
  hook('drawTraveler',fn=>(...a)=>{
    const c=a[7]?.camera;
    if(!grab||!c?.outfit)return fn(...a);
    if(a[4]!==0)throw Error('expected the player');
    cam={x:c.x,y:c.y,z:c.z,yaw:c.yaw,pitch:c.pitch,focal:c.focal,balance:c.balance,
         gameTime:a[3],fineMesh:a[7].detail,light:c.light};
    a[0].sink.section('ab-in');const value=fn(...a);a[0].sink.section('ab-out');return value;
  });
  const tick=delta=>{
    if(!scheduled)throw Error('No pending game tick');
    now+=delta;const fn=scheduled;scheduled=null;fn(now);
  };
  const digest=async bytes=>{
    const buf=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
  };
  // Screen-space coverage from the submitted hero triangles, independent
  // of colour. All outfit vertices are closer than the 5m distant-shore lens.
  const coverage=(xyz,w,h)=>{
    const width=innerWidth,height=innerHeight,mask=new Uint8Array(Math.ceil(width*height/8));
    const cx=Math.cos(cam.yaw),sx=Math.sin(cam.yaw),cy=Math.cos(cam.pitch),sy=Math.sin(cam.pitch);
    const u=new Float64Array(3),v=new Float64Array(3);
    for(let i=0;i<xyz.length;i+=9){
      for(let j=0;j<3;j++){
        const k=i+3*j,x=xyz[k]-cam.x,y=xyz[k+1]-cam.y,z=xyz[k+2]-cam.z;
        const b=x*sx-z*cx,d=b*cy+y*sy;
        if(d<=0||d>5)throw Error('Unsupported outfit depth for silhouette test');
        u[j]=width*(.5+cam.focal*(x*cx+z*sx)/(d*w))-.5;
        v[j]=height*(.5-cam.focal*(y*cy-b*sy)/(d*h))-.5;
      }
      const l=Math.max(0,Math.ceil(Math.min(u[0],u[1],u[2]))),r=Math.min(width-1,Math.floor(Math.max(u[0],u[1],u[2])));
      const t=Math.max(0,Math.ceil(Math.min(v[0],v[1],v[2]))),b=Math.min(height-1,Math.floor(Math.max(v[0],v[1],v[2])));
      const ax=u[1]-u[0],ay=v[1]-v[0],bx=u[2]-u[0],by=v[2]-v[0],area=ax*by-ay*bx;
      if(!area)continue;
      for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
        const dx=x-u[0],dy=y-v[0],s=(dx*by-dy*bx)/area,q=(ax*dy-ay*dx)/area;
        if(s>=0&&q>=0&&s+q<=1){const p=y*width+x;mask[p>>3]|=1<<(p&7)}
      }
    }
    let bytes='';
    for(let i=0;i<mask.length;i+=8192)bytes+=String.fromCharCode(...mask.subarray(i,i+8192));
    return btoa(bytes);
  };
  window.abPrime=()=>tick(0);
  window.abCapture=async()=>{
    hero=cam=null;
    // Equal subdivisions fit the game's fixed simulation limit; no input,
    // draws or animation time elapse while Playwright waits for a click.
    const n=Math.ceil(span/step);
    for(let i=1;i<=n;i++){grab=i===n;tick(span/n)}
    grab=false;
    if(!hero||!cam)throw Error('Player was not submitted in the outfit camera');
    if(!document.body.classList.contains('clean'))throw Error('HUD still visible');
    const w=document.getElementById('world'),gl=w.getContext('webgl2');
    if(!gl||document.body.dataset.renderer!=='webgl2')throw Error('No real WebGL2 context');
    const world=new Uint8Array(w.width*w.height*4);
    // Read synchronously before the browser invalidates the default framebuffer.
    gl.readPixels(0,0,w.width,w.height,gl.RGBA,gl.UNSIGNED_BYTE,world);
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('GPU framebuffer read failed');
    let lit=0;
    for(let i=0;i<world.length;i+=4)if(world[i]+world[i+1]+world[i+2]>45)lit++;
    if(lit<w.width*w.height*.02)throw Error('Empty image');
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    const gpu=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
    const {data,surface}=hero,num=data.length/6,xyz=new Float32Array(num*3),rgb=new Float32Array(num*3),materials={};
    for(let i=0;i<num;i++){
      for(let k=0;k<3;k++){xyz[3*i+k]=data[6*i+k];rgb[3*i+k]=data[6*i+3+k]}
      const m=surface[4*i+3];materials[m]=(materials[m]||0)+1;
    }
    const layer=async id=>{
      const el=document.getElementById(id),{width,height}=el;
      const {data}=el.getContext('2d').getImageData(0,0,width,height);
      return {width,height,sha:await digest(data)};
    };
    const [positions,colors,normalsAndTags,worldHash,sky,effects]=await Promise.all([
      digest(xyz),digest(rgb),digest(surface),digest(world),layer('sky'),layer('effects')]);
    return {gpu,randomDraws:draws,now,cam,outfit:window.snowWardrobe.current(),mask:coverage(xyz,w.width,w.height),
      mesh:{triangles:num/3,corners:num,materials,positions,colors,normalsAndTags},
      world:{width:w.width,height:w.height,lit,sha:worldHash},sky,effects};
  };
}
async function visit(browser,origin,label){
  const local=label==='file'||label==='repeat',url=local?pathToFileURL(offline).href:origin+prefix+'?view=outfit';
  const ctx=await browser.newContext({viewport,deviceScaleFactor:1,offline:local,isMobile:mobile,hasTouch:mobile,
    locale:'zh-CN',timezoneId:'UTC',reducedMotion:'no-preference',serviceWorkers:'block'});
  const errors=[],results={};
  try{
    await ctx.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.protocol==='data:'||u.protocol==='blob:'||(local?u.href===url:u.origin===origin&&u.pathname.startsWith(prefix)))return route.continue();
      errors.push('unexpected network request '+u.href.slice(0,160));return route.abort();
    });
    const page=await ctx.newPage();page.setDefaultTimeout(15000);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL: INVALID|shader.*error/i.test(m.text()))errors.push(m.text().slice(0,220))});
    await page.addInitScript(observe,cfg);
    await page.goto(url,{waitUntil:'load',timeout:50000});
    await page.waitForFunction(()=>document.body?.dataset.ready==='yes',null,{timeout:50000});
    assert.equal(await page.evaluate(()=>document.body.dataset.renderer),'webgl2');
    await page.evaluate(()=>window.abPrime());
    const pick=q=>mobile?page.locator(q).tap():page.locator(q).click();
    for(const [i,take] of cases.entries()){
      if(i)await page.keyboard.press('p');
      await pick('#closetToggle');
      await pick('[data-coat="'+take.coat+'"]');await pick('[data-scarf="'+take.scarf+'"]');
      await pick('#closetToggle');await pick('[data-look="'+take.look+'"]');await pick('#hideLook');
      const s=await page.evaluate(()=>window.abCapture());
      Object.defineProperty(s,'mask',{value:Buffer.from(s.mask,'base64'),enumerable:false});
      assert.equal(s.outfit.coat,take.coat);assert.equal(s.outfit.scarf,take.scarf);
      assert.equal(s.cam.balance,Number(take.look==='balance'));assert.ok(s.mesh.triangles>500);
      const file=label+'-'+take.name+'.png',raw=await page.screenshot({path:path.join(out,file),type:'png'});
      const img=PNG.sync.read(raw);assert.equal(img.width,viewport.width);assert.equal(img.height,viewport.height);
      s.composite={file,sha:sha(img.data)};results[take.name]=s;
      console.log(label,take.name,s.mesh.triangles+' triangles',s.world.width+'x'+s.world.height,s.composite.sha.slice(0,14));
    }
    assert.deepEqual(errors,[]);return results;
  }catch(e){if(errors.length)console.error(errors);throw e}finally{await ctx.close()}
}
function compare(a,b,name){
  const read=s=>PNG.sync.read(fs.readFileSync(path.join(out,s.composite.file)));
  const {data:x,width,height}=read(a),y=read(b).data,pixels=width*height;
  const diff=new PNG({width,height});let changed=0,over1=0,over8=0,maximum=0,total=0,sq=0;
  let bodyPixels=0,bodyChanged=0,corePixels=0,coreChanged=0;
  const inside=p=>(a.mask[p>>3]&b.mask[p>>3]&(1<<(p&7)))!==0;
  for(let i=0;i<x.length;i+=4){
    let peak=0;
    for(let j=i;j<i+3;j++){
      const d=Math.abs(x[j]-y[j]);peak=Math.max(peak,d);total+=d;sq+=d*d;diff.data[j]=Math.min(d*8,255);
    }
    diff.data[i+3]=255;
    const p=i/4;
    if(inside(p)){
      bodyPixels++;if(peak)bodyChanged++;
      // Also report a two-pixel inset, excluding partially covered edges.
      let core=true;
      for(let dy=-2;dy<=2&&core;dy++)for(let dx=-2;dx<=2;dx++)if(!inside(p+dx+dy*width)){core=false;break}
      if(core){corePixels++;if(peak)coreChanged++}
    }
    if(peak>0)changed++;if(peak>1)over1++;if(peak>8)over8++;maximum=Math.max(maximum,peak);
  }
  if(changed)fs.writeFileSync(path.join(out,'diff-'+name+'-x8.png'),PNG.sync.write(diff));
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  assert(corePixels>100,'Projected player missing');
  return {pixels,changed,over1,over8,maximum,meanAbs:total/(pixels*3),rms:Math.sqrt(sq/(pixels*3)),
    bodyPixels,bodyChanged,corePixels,coreChanged,coverage:a.mask.equals(b.mask),
    camera:same(a.cam,b.cam),mesh:same(a.mesh,b.mesh),positions:a.mesh.positions===b.mesh.positions,
    colors:a.mesh.colors===b.mesh.colors,normals:a.mesh.normalsAndTags===b.mesh.normalsAndTags,
    world:same(a.world,b.world),sky:same(a.sky,b.sky),effects:same(a.effects,b.effects),
    random:same(a.randomDraws,b.randomDraws),gpu:a.gpu===b.gpu};
}
(async()=>{
  let browser;
  try{
    server.listen(0,'127.0.0.1');await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    const args=['--disable-background-networking','--disable-component-update','--no-proxy-server',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--force-color-profile=srgb'];
    if(!flag('native'))args.push('--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist');
    browser=await chromium.launch({channel:'chrome',headless:true,args});
    const httpRun=await visit(browser,origin,'http'),fileRun=await visit(browser,origin,'file');
    const comparisons=Object.fromEntries(cases.map(({name})=>[name,compare(httpRun[name],fileRun[name],name)]));
    const identical=Object.values(comparisons).every(c=>!c.changed&&!Object.values(c).includes(false));
    const result={chrome:browser.version(),cfg,viewport,mobile,subdirectory:prefix,httpFiles:[...httpFiles].sort(),
      input:{distIndex:sha(fs.readFileSync(path.join(dist,'index.html'))),offline:sha(fs.readFileSync(offline))},
      cases,http:httpRun,file:fileRun,comparisons,identical};
    const write=()=>fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(result,null,2)+'\n');
    write();
    console.log(httpRun.front.gpu);console.table(comparisons);
    if(flag('repeat')){
      // An A/A baseline measures the device's own repeatability without
      // changing the WebGL driver, scene, network policy or image files.
      const again=await visit(browser,origin,'repeat');
      result.repeat={again,comparisons:Object.fromEntries(cases.map(({name})=>
        [name,compare(again[name],fileRun[name],'repeat-'+name)]))};
      write();
      for(const c of Object.values(result.repeat.comparisons))assert(c.mesh&&c.camera&&c.coverage);
    }
    if(flag('control')){
      replacement=embeddedPlates();
      const matched=await visit(browser,origin,'matched');
      assert.equal(matchedPlates.size,3,'Control did not fetch all PNG plates');
      const checked=Object.fromEntries(cases.map(({name})=>[name,compare(matched[name],fileRun[name],'matched-'+name)]));
      const same=Object.values(checked).every(c=>!c.changed&&!Object.values(c).includes(false));
      result.control={changedOnly:[...matchedPlates].sort(),matched,comparisons:checked,identical:same};
      write();console.log('HTTP with offline sky plates vs unmodified file');console.table(checked);
      assert.ok(same,'Differences persist after isolating the sky images');
    }
    if(flag('strict'))assert.ok(identical,'Pixel, mesh or render-state differences detected');
  }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
