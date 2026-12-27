// One deterministic take supplies BOTH the actor mesh and the painted UVs.
// createSnowActing must already have been loaded by stage.cjs.
'use strict';
const fps=24,hz=120,length=264,closeStart=55,closeEnd=97;
const portrait=f=>f>=closeStart&&f<=closeEnd;
// Share the fast eyelid keys with the shape-key sampler. This keeps the
// cheek, jaw and hair at the exact pose used for each painted close-up.
const closeFrames=[82,90,92];
for(let f=closeStart;f<=closeEnd;f+=2)closeFrames.push(f);
function samplePose(f){
  if(f<closeStart)return (f-1)%4===0;
  if(portrait(f))return closeFrames.includes(f);
  return (f-closeEnd-1)%2===0;
}
const smooth=(a,b,f)=>{
  const x=Math.max(0,Math.min(1,(f-a)/(b-a)));
  return x*x*(3-2*x);
};
// The portrait runs from attention (2.00 s of the game's performance)
// through an open smile (3.77 s), closed smile (4.35 s), then reopening.
// Only the facial performance is retimed. Cloth, hair wind, camera and
// contacts use the original clock at 120 Hz, five ticks per film frame.
function time(f){
  if(f<=55)return (f-1)*2/54;
  if(f<=75)return 2+(f-55)*1.77/20;
  if(f<=97)return 3.77+(f-75)*1.24/22;
  return 5.01+(f-closeEnd)/fps;
}
function direct(){
  const actor=createSnowActing(),frames=[];
  let last=0;
  function advance(frame,p){
    const at=time(frame),input={portrait:frame<=97,walk:p.steps?.walk??p.move,
      run:p.steps?.run,air:p.steps?.air,flight:p.flying};
    if(frame>=50&&frame<=97){
      // Look up past a drifting flake, then catch the approaching lens on
      // screen right. Eye targets use viewer space (right/up positive).
      const turn=smooth(54,62,frame);
      input.lookX=-.28+.655*turn-.128*smooth(78,97,frame);
      input.lookY=.237-.23*turn;
    }
    actor.tick(at-last,input);last=at;
  }
  function snapshot(frame){
    // tick mutates its return value, so retain a fresh record for this frame.
    const pose={...actor.pose};
    frames[frame-1]=pose;
    return pose;
  }
  return {advance,snapshot,frames};
}

// UV cell order is chronological, left-to-right and top-to-bottom. Use
// animation on twos for the close-up, on ones at the fast eyelid changes.
// The wide and tracking shots share their closest painted expressions.
function atlas(frames){
  if(frames.length!==length||frames.includes(undefined))throw Error('Missing acting frames');
  const cells=[1,length,...closeFrames];
  const weights={blinkL:3,blinkR:3,gazeX:1.6,gazeY:1.6,smile:1,joy:1,surprise:1,
    open:1.3,shy:1,sad:1,focus:1,blush:.4};
  const fields=Object.keys(weights);
  if(frames.some(p=>fields.some(k=>!Number.isFinite(p[k]))))throw Error('Invalid acting values');
  function error(i,j){
    const a=frames[i-1],b=frames[j-1];
    let d=0;
    for(const k of fields)d+=weights[k]*(a[k]-b[k])**2;
    return d;
  }
  const outside=frames.map((_,i)=>i+1).filter(f=>!portrait(f));
  const score=outside.map(f=>Math.min(error(f,1),error(f,length)));
  // Spend the other cells on the largest remaining differences. This
  // keeps even a one-frame blink when the rest of the shot is very quiet.
  while(cells.length<36){
    const f=outside[score.indexOf(Math.max(...score))];
    if(cells.includes(f))throw Error('Acting take has no variation');
    cells.push(f);
    for(let i=0;i<score.length;i++)score[i]=Math.min(score[i],error(outside[i],f));
  }
  cells.sort((a,b)=>a-b);
  const order=frames.map((_,i)=>{
    const f=i+1;
    if(portrait(f))return cells.findLastIndex(n=>n<=f);
    let best=Infinity,index=-1;
    for(let j=0;j<cells.length;j++){
      if(portrait(cells[j]))continue;
      const d=error(f,cells[j]);
      if(d<best){best=d;index=j;}
    }
    return index;
  });
  return {fps,hz,columns:6,tile:1024,gutter:4,cells:cells.map(frame=>({frame,pose:frames[frame-1]})),order};
}
module.exports={direct,atlas,samplePose,fps,hz,length};
