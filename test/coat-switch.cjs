// Same trajectory, different cloth. Check rest, gait, live change and return.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['motion','traveler'])require('../journey/'+name+'.js');
const events=['walk','run','brake','rise','fall','land','flight','rest'];
assert.notEqual(snowWoolFields.source,snowOatFields.source);
for(const fields of [snowWoolFields,snowOatFields]){
  assert.deepEqual(fields.clips,events);
  for(const [piece,len] of [['body',1008],['right',432],['left',432]]){
    const raw=Buffer.from(fields[piece],'base64');
    assert.equal(raw.length,len*events.length);
    for(let i=0;i<events.length;i++)assert(raw.subarray(len*i,len*(i+1)).some(Boolean),piece+' '+events[i]);
  }
}
function trial(coat,fps){
  const p={x:0,y:0,z:0,yaw:0,grounded:true},b=createWoolBody(p);
  function step(item,speed){
    snowWardrobe.wear({coat:item});
    for(let i=0;i<2*fps;i++){
      p.z-=speed/fps;b.tick(1/fps);
      assert(b.displacement.every(x=>Number.isFinite(x)&&Math.abs(x)<=.0221));
    }
    const sleeve=[];
    for(let k=0;k<12;k++)for(let j=0;j<12;j++)for(const s of [-1,1])
      sleeve.push(...b.sleeve(k*1.93/11-1.164,j*Math.PI/6,s));
    assert(sleeve.every(Number.isFinite));
    return [Array.from(b.displacement),sleeve];
  }
  return [step(coat,0),step(coat,4),step(coat==='ash'?'oat':'ash',4),step(coat,0)];
}
const dist=(a,b)=>a.map((part,i)=>1000*Math.max(...part.map((v,j)=>Math.abs(v-b[i][j]))));
for(const fps of [30,60,120]){
  const a=trial('ash',fps),b=trial('oat',fps);
  const rest=dist(a[0],b[0]),run=dist(a[1],b[1]);
  assert([...rest,...run].every(v=>v>.025));
  const returnMm=Math.max(...dist(a[0],a[3]),...dist(b[0],b[3]),...dist(a[1],b[2]),...dist(b[1],a[2]));
  assert(returnMm<.1,'stale state after changing coat '+returnMm);
  console.log(JSON.stringify({fps,rest,run,returnMm}));
}
