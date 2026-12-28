'use strict';
// Verify the game uses the freshly generated bends at multiple update rates.
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../journey');
const table=require(path.resolve(process.argv[2]||path.join(__dirname,'../build/physics'),'bends.json'));
global.window=global;
for(const m of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks','motion','traveler'])require(path.join(root,m+'.js'));
for(const rate of [30,60,120]){
  for(const id of ['stop','jump','flight']){
    const c=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>99}}),p=c.p,dt=1/rate;
    const a=createSnowActing();assert(a.set('auto'));p.acting=a.pose;
    const m=createTravelerMotion(p,{windScale:0});
    const start=Math.round(.9*rate),event=Math.round(3.3*rate);
    let error=0,first=-1,peak=0;
    for(let i=0;i<=event+3.5*rate;i++){
      const run=i>=start&&(id!=='stop'||i<event);
      if(id==='flight'&&i===event)assert(c.fly());
      c.step(dt,{forward:run?1:0,sprint:run&&!(id==='flight'&&i>=event),jump:id==='jump'&&i===event});
      a.tick(dt,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,flight:p.flying});
      m.tick(dt);
      const h=(i-event)*table.fps/rate,idx=Math.floor(h),u=h-idx;
      for(const k of ['hair','scarf']){
        const raw=table[id][k],val=table.scale*((1-u)*(raw[idx]||0)+u*(raw[idx+1]||0));
        const got=k==='hair'?p.motion.bakedHair:p.motion.bakedScarf;
        if(first<0&&Math.abs(got)>1e-5)first=i;
        error=Math.max(error,Math.abs(val-got));peak=Math.max(peak,Math.abs(got));
      }
    }
    assert.equal(first,event+1,id+' start');
    assert(error<1e-6&&peak>.01,id+' response drift '+error);
    console.log(rate+' Hz',id,'peak',peak.toFixed(3),'rad, max error',error.toExponential(3));
  }
}
