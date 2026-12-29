'use strict';
// Deliberately overlap synthetic forearms. The normal choreography never
// makes the two cuffs cross, so a passing pose sweep alone is insufficient.
const fs=require('node:fs'),assert=require('node:assert/strict');
const js=fs.readFileSync(require.resolve('../journey/traveler.js'),'utf8');
const scope={};
Function('window',js.replace('  function fitWool(', '  window.test=fitWool;function fitWool('))(scope);
const {cos,sin,PI,abs}=Math;
const frame={x:0,y:0,z:0,a:1,b:0,s:1,yaw:0};
const ring=(x,y,z,w,d,n)=>({ring:Array.from({length:n+1},(_,i)=>{
  const angle=2*PI*(i%n)/n;
  return [x+w*cos(angle),y,z+d*sin(angle)];
})});
function solve(x,z){
  const body=Array.from({length:35},(_,j)=>ring(0,1.46-j*.02,0,.18,.115,64));
  const panels=[-1,1].map(side=>Array.from({length:38},(_,j)=>{
    const t=Math.max(0,Math.min(1,(j-18)/10));
    return ring(side*(.32+(x-.32)*t),1.44-j*.014,z*Math.min(1,t*2),.056,.052,28);
  }));
  const pins=panels.map(a=>structuredClone(a[0]));
  const fit=scope.test(frame,{...frame,panels},body);
  const arm=[panels[0][30].ring[0],panels[1][30].ring[14]];
  for(const i of [0,1]){
    assert.deepEqual(panels[i][0],pins[i]);
    for(const {ring:r} of panels[i]){
      assert.deepEqual(r[0],r[28],'split seam');
      assert(r.every(p=>p.every(Number.isFinite)));
    }
  }
  const a=arm[1][0],b=arm[0][0];
  assert(abs(a+b)<1e-6,'biased reaction');
  const side=fit([.18,1.02,0])[0];
  return {armGap:a-b,bodyGap:a-side,edge:a,side};
}
const touch=solve(.22,0),close=solve(.048,-.34),apart=solve(.32,0);
assert(touch.side<.179&&touch.edge>.165&&touch.bodyGap>.002,'forearm and torso must both yield');
assert(close.armGap>.003&&close.armGap<.012,'cuffs did not resolve');
assert(abs(apart.edge-.264)<1e-9&&abs(apart.side-.18)<1e-9,'spurious contact');
console.log(JSON.stringify({unit:'mm',forearm:[-16,1000*touch.bodyGap],cuffs:[-16,1000*close.armGap],pins:'fixed'}));
