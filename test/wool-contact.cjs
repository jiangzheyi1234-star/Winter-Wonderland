'use strict';
// node test/wool-contact.cjs --source . --samples 32 --fps 120 --strict
// --modes rest,portrait --at .85 --detail fine checks one time per mode.
// --trace appends individual poses. Optional modes: deploy,cancel,reopen,vault.
// --self also checks each sleeve against its own non-adjacent triangles.
// --from 9 (default) also disallows the transition from the sewn cap into the armpit.
// Row j denotes the strip between sleeve rings j and j+1, counted from 0.
// "fixed" and "underarm" always count actual intersecting triangle pairs.
// The strict gate applies to all other pairs, or to more with --from 0..11.
const assert=require('node:assert/strict'),path=require('node:path');
const standard='rest,portrait,carry,walk,run,turn,veer,dart,swerve,stop,reverse,jump,leap,turnJump,flight';
const transitions=['deploy','cancel','reopen','vault'];
const {values:o}=require('node:util').parseArgs({options:{
  source:{type:'string',default:path.join(__dirname,'..')},
  modes:{type:'string',default:standard},
  samples:{type:'string',default:'10'},fps:{type:'string',default:'120'},
  detail:{type:'string',default:'both'},acting:{type:'string',default:'auto'},
  calm:{type:'boolean'},self:{type:'boolean'},
  from:{type:'string',default:'9'},at:{type:'string'},strict:{type:'boolean'},trace:{type:'boolean'}
}});
const root=path.resolve(o.source),samples=Number(o.samples),fps=Number(o.fps),start=Number(o.from);
const modes=o.modes.split(','),dt=1/fps;
assert(Number.isInteger(samples)&&samples>0&&fps>=12&&fps<=480);
assert.equal(new Set(modes).size,modes.length,'Duplicate mode');
assert(Number.isInteger(start)&&start>=0&&start<=12,'--from must be an integer between 0 and 12');
assert(['both','fine','low'].includes(o.detail));
if(o.at!==undefined)assert(+o.at>=0&&Number.isFinite(+o.at));
const {intersects,pierces}=require(path.join(root,'test/intersections.cjs'));
const load=name=>require(path.join(root,'journey',name+'.js'));
global.window=global;
for(const n of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'])load(n);
let footing;
if(process.env.WINTER_COAT){
  snowWardrobe.wear({coat:process.env.WINTER_COAT});
  assert.equal(snowWardrobe.current().coat,process.env.WINTER_COAT);
}
if(modes.includes('carry')){
  for(const n of ['trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])load(n);
  footing=snowOutfitStage(buildValley()).footing;
}
const {min,max,round,floor,sin}=Math,g=artist(),stop=Symbol('after collar');
// Both diagonals of each 28-column strip. Identify the duplicated UV seam
// by topology (28 == 0), never by a positional tolerance.
const corners=Array.from({length:37*56},(_,i)=>{
  const a=floor(i/2),b=a%28===27?a-27:a+1;
  return i%2?[a,b+28,a+28]:[a,b,b+28];
});
let marks;
g.onSection((name,n)=>{marks[name]=n;if(name==='scarf')throw stop;});
let data,surface;
function tri(id,part,i){
  const k=id*18,a=data.subarray(k,k+3),b=data.subarray(k+6,k+9),c=data.subarray(k+12,k+15);
  const f={a,b,c,part,i,last:-1,x:min(a[0],b[0],c[0]),X:max(a[0],b[0],c[0]),
    y:min(a[1],b[1],c[1]),Y:max(a[1],b[1],c[1]),z:min(a[2],b[2],c[2]),Z:max(a[2],b[2],c[2])};
  if(!Number.isFinite(f.x+f.y+f.z+f.X+f.Y+f.Z))throw Error('Invalid mesh '+part+' '+i);
  return f;
}
// Real Float32 positions, after the cloth solver, tailoring and skinning.
// Stop as soon as the standing collar is complete. No model source rewrite.
const grid=new Map();
function cells(f,visit){
  for(let x=floor(f.x*26);x<=floor(f.X*26);x++)
    for(let y=floor(f.y*26);y<=floor(f.Y*26);y++)
      for(let z=floor(f.z*26);z<=floor(f.Z*26);z++)visit((x*128+y)*128+z);
}
function add(f){
  cells(f,key=>{const b=grid.get(key);if(b)b.push(f);else grid.set(key,[f]);});
}
// Localise a two-sided hit with the same interior-edge test as intersects().
// Coordinates are millimetres from the actor's origin. A triangle corner
// can be several centimetres from the actual line of intersection.
function locate(a,b){
  for(const [s,t] of [[a,b],[b,a]]){
    for(const [u,v] of [[s.a,s.b],[s.b,s.c],[s.c,s.a]]){
      if(!pierces(u,v,t))continue;
      const x=t.b[0]-t.a[0],y=t.b[1]-t.a[1],z=t.b[2]-t.a[2];
      const X=t.c[0]-t.a[0],Y=t.c[1]-t.a[1],Z=t.c[2]-t.a[2];
      const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
      const distance=p=>nx*(p[0]-t.a[0])+ny*(p[1]-t.a[1])+nz*(p[2]-t.a[2]);
      const d=distance(u),ratio=d/(d-distance(v));
      assert(ratio>=0&&ratio<=1);
      return Array.from(u,(x,i)=>round((x+ratio*(v[i]-x))*1e5)/100);
    }
  }
  assert.fail('Intersecting pair has no interior crossing');
}
function inspect(p,t,detail,mode,tick){
  marks={};g.reset();grid.clear();
  const camera=mode==='carry'?{balance:1,footing}:null;
  try{drawTraveler(g.local(0,0,0),p.phase,p.move,t,0,p.flying,0,{...p,detail,camera});}
  catch(e){if(e!==stop)throw e;}
  ({data,surface}=g.build());
  const {top,neck,neckEnd,cape,scarf}=marks;
  const width=detail?64:40,bodyCount=width*66;
  assert(top>0&&top+bodyCount<neck&&neck<neckEnd&&neckEnd<cape&&cape<scarf&&scarf===data.length/18);
  const wool=i=>surface[12*i+3]===18;
  let panels=0;
  for(let id=top;id<neck;id++){
    const i=id-top;let part;
    if(i<bodyCount){assert(wool(id));part='body';}
    else if(!wool(id))part=panels?'button':'binding';
    else{
      // Double facing, folded lapel, then two 18 x 9 welt pockets.
      const n=panels++;
      part=n<462?'wrap':n<930?'lapel':n<1254?'pocketR':'pocketL';
    }
    add(tri(id,part,i));
  }
  assert.equal(panels,1578,'Update facing/pocket topology');
  assert.equal(scarf-cape,(detail?76:60)*40,'Update collar topology');
  for(let id=cape;id<scarf;id++)add(tri(id,'collar',id-cape));
  const sets=[];
  // Only the outer wool and its turned-under cuff carry the melton tag.
  // The separate inner knit, hands and leather are not wool panels.
  for(let id=neckEnd;id<cape;){
    if(!wool(id)){id++;continue;}
    const list=[],side=sets.length?'L':'R';
    while(id<cape&&wool(id))list.push(tri(id++,side,list.length));
    assert.equal(list.length,37*56,'Update sleeve topology');sets.push(list);
  }
  assert.equal(sets.length,2,'Both outer sleeves required');
  let seq=0,fixed=0,underarm=0;
  const contacts={};
  for(const arm of sets){
    for(const a of arm){
      seq++;
      cells(a,key=>{
        const list=grid.get(key);if(!list)return;
        for(const b of list){
          if(b.last===seq)continue;b.last=seq;
          if(!intersects(a,b))continue;
          if(a.part===b.part&&corners[a.i].some(p=>corners[b.i].includes(p)))continue;
          const j=floor(a.i/56),row=floor(b.i/(2*width));
          // Upper shell only, through v = -.10. Strips 0-8 end at a = -.618
          // in the kinematically fixed cap. Strip 9 straddles a = -.55,
          // strips 9-11 ease the underarm down to a = -.36, then free cloth.
          // No exemptions on the placket, trim, lapel, pockets or second sleeve.
          if(b.part==='body'&&row<10){
            if(j<9)fixed++;else if(j<12)underarm++;
            if(j<start)continue;
          }
          const k=a.part+'-'+b.part;
          const f=contacts[k]??={pairs:0,first:37,last:-1};
          f.pairs++;f.first=min(j,f.first);
          if(j>f.last){
            f.last=j;f.col=floor(a.i/2)%28;f.triangles=[a.i,b.i];
            f.mm=locate(a,b);
            if(b.part==='body')f.bodyRow=row;
            if(b.part==='R'||b.part==='L')f.otherSleeveRow=floor(b.i/56);
          }
        }
      });
      if(o.self)add(a);
    }
    if(!o.self&&arm===sets[0])arm.forEach(add);
  }
  return {mode,t:+t.toFixed(9),tick,detail:detail?'fine':'low',fixed,underarm,contacts};
}
const result={fps,samples:o.at!==undefined?1:samples,from:start,wind:o.calm?0:1,
  poses:0,failed:0,fixed:0,underarm:0,
  pairs:{body:0,wrap:0,binding:0,button:0,lapel:0,collar:0,pocketR:0,pocketL:0,sleeves:0},results:{}};
if(o.self)result.pairs.self=0;
if(o.trace)result.trace=[];
for(const mode of modes){
  const transition=transitions.includes(mode);
  assert(transition||standard.split(',').includes(mode),'Unknown mode '+mode);
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();p.acting=actor.pose;assert(actor.set(o.acting));
  const motion=createTravelerMotion(p,{windScale:result.wind});
  assert(p.motion.woolBody&&p.motion.woolSleeves,'Expected both wool solvers');
  const stats=result.results[mode]={poses:0,failed:0,contacts:{}};
  const input={forward:['rest','portrait','jump','carry'].includes(mode)?0:1,
    sprint:transition||['run','dart','swerve','leap','turnJump','stop','reverse'].includes(mode)};
  const open=round((mode==='vault'?.39:.68)*fps);
  const close=open+round((mode==='cancel'?.23:.78)*fps);
  let tick=0;
  for(let j=0;j<result.samples;j++){
    const t=o.at!==undefined?+o.at:.18+j*4.83/samples;
    while(tick<round(t*fps)){
      const beat=tick*120/fps;
      if(['turn','dart','veer','swerve'].includes(mode))
        input.right=mode==='turn'||mode==='dart'?Math.sign(sin(beat*.027)):sin(beat*.054);
      if(mode==='turnJump')input.right=Math.sign(sin(beat*.037));
      if(mode==='stop')input.forward=beat%119<58?1:0;
      if(mode==='reverse')input.forward=Math.sign(sin(beat*.053));
      if(mode==='flight'&&tick===round(.05*fps))ctrl.fly();
      input.jump=['jump','leap','turnJump','flight'].includes(mode)&&beat%151<24;
      if(transition){
        const i=tick+1;
        const flip=mode==='reopen'&&(i===open+round(.16*fps)||i===open+round(.29*fps));
        if(i===open||i===close||flip)ctrl.fly();
        input.jump=mode==='vault'&&i*dt>.11&&i*dt<.22;
        input.right=mode==='reopen'?sin(4.4*i*dt):0;
      }
      ctrl.step(dt,input);
      actor.tick(dt,{portrait:mode==='portrait',viewer:mode==='portrait'?.0934:0,carry:mode==='carry',
        walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
      motion.tick(dt);tick++;
    }
    for(const detail of o.detail==='both'?[true,false]:[o.detail==='fine']){
      const frame=inspect(p,t,detail,mode,tick);
      stats.poses++;result.poses++;result.fixed+=frame.fixed;result.underarm+=frame.underarm;
      const entries=Object.entries(frame.contacts);if(entries.length){stats.failed++;result.failed++;}
      for(const [key,f] of entries){
        const part=key.slice(2);
        result.pairs[part===key[0]?'self':part==='R'?'sleeves':part]+=f.pairs;
        const s=stats.contacts[key]??={poses:0,pairs:0,first:37,last:-1};
        s.poses++;s.pairs+=f.pairs;s.first=min(f.first,s.first);
        if(f.last>s.last){
          s.last=f.last;s.worst={t:frame.t,tick,detail:frame.detail,...f};
        }
      }
      if(o.trace)result.trace.push(frame);
    }
  }
}
console.log(JSON.stringify(result));
if(o.strict)assert.equal(result.failed,0,'Free wool panels intersect');
