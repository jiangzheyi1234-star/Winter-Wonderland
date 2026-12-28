'use strict';
// Distil angular transients only. The game already handles equilibrium
// drag, current wind direction, contact and live acceleration.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../build/physics'));
const read=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const response=read('response.json');
const {fps}=response;
assert.equal(fps,60);
const curves={fps:30,scale:.001},summary={};
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const round=x=>+x.toFixed(5);
const filter=(a,i)=>[1,4,6,4,1].reduce((v,w,j)=>v+w*a[Math.max(0,Math.min(a.length-1,i+j-2))],0)/16;
for(const id of ['jump','stop','flight']){
  const {event,frames,landing}=response.clips[id];
  const duration=(frames.length-1-event)/fps;
  const info=summary[id]={event,landing,duration};
  const out=curves[id]={};
  for(const kind of ['hair','scarf']){
    const a=frames.map(f=>f[kind+'Angle']);
    const before=mean(a.slice(event-18,event));
    const after=id==='jump'?before:mean(a.slice(-54));
    const s=out[kind]=[];
    for(let i=event;i<a.length;i+=2){
      const t=(i-event)/fps;
      // The broad mode of the response already exists in the game:
      // steady run, damped stop or continuous unfolding. Keep the lag,
      // first overshoot and settling, with smooth endpoints for blending.
      const ratio=id==='stop'?1-(1+12*t)*Math.exp(-12*t):id==='flight'?smooth(t/.5):0;
      const residual=filter(a,i)-before-(after-before)*ratio;
      const mix=smooth(t/.095)*smooth((duration-t)/.65);
      s.push(Math.round(180*Math.tanh(residual*(id==='stop'?2.5:1.8))*mix));
    }
    assert(s[0]===0&&s.at(-1)===0&&s.length>=43&&s.every(v=>Math.abs(v)<=180));
    const peak=(lo,hi,sign)=>{
      let j=lo;
      for(let i=lo+1;i<=hi&&i<a.length;i++)if(sign*a[i]>sign*a[j])j=i;
      return {offset_s:round((j-event)/fps),angle_rad:round(a[j]),tip_m:frames[j][kind]};
    };
    const end=a.length-1,low=peak(event,end,-1),high=peak(event,end,1);
    const band=id==='stop'?.035:.12;
    let i=end;
    while(i>event&&Math.abs(a[i]-after)<band)i--;
    const rebound=id==='stop'?peak(event+Math.round(low.offset_s*fps)+1,end,1):null;
    info[kind]={running_rad:round(before),target_rad:round(after),low,high,rebound,
      settlingBand_rad:band,settledAfter_s:i<end?round((i+1-event)/fps):null,
      residual_mrad:[Math.min(...s),Math.max(...s)]};
  }
  console.log(id,out.hair.length,'samples',info.hair.residual_mrad,info.scarf.residual_mrad);
}
fs.writeFileSync(path.join(root,'bends.json'),JSON.stringify(curves)+'\n');
fs.writeFileSync(path.join(root,'response-summary.json'),JSON.stringify(summary,null,2)+'\n');
