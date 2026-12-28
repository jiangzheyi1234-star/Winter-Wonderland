'use strict';
// node test/gravity-hair.cjs
// Check the actual centre lines, including the wisps, in head space.
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['drawing','locks','motion','traveler'])require('../journey/'+name+'.js');
const {abs,max,hypot}=Math;
function capture(t,motion,h,detail=true){
  const back=[],sides=[],other=[];
  snowLocks({h,t,motion,detail,m:0,stride:0,
    brush:rows=>back.push(rows),
    fringe:(rows,main,shade,light,seed)=>(seed>=64&&seed<=71?sides:other).push(rows),
    line:rows=>other.push(rows)});
  return {back,sides,other};
}
const player={x:0,y:0,z:0,yaw:3.855,grounded:true};
const motion=createTravelerMotion(player,{windScale:0});
const mean=a=>a.reduce((n,k)=>n+k,0)/a.length;
const reach=(a,j)=>mean(a.map(r=>r.at(-1)[j]));
const rest=capture(0,motion.pose);
for(let f=1;f<=360;f++){
  motion.tick(1/60);
  if(f%12)continue;
  assert.equal(motion.pose.airflow.speed,0);
  assert.deepEqual(capture(f/60,motion.pose),rest,'clock-driven motion in still air');
}
// A purely lateral test would miss a rigid sweep away from the back.
// Look down the profile from the shoulder and again over the two last
// links. A few tips can curl in opposite directions without lifting.
function checkProfile({back,sides}){
  const outer=back.slice(9,18);
  const tips=back.concat(sides);
  const slope=tips.map(r=>{
    const a=r.at(-3),b=r.at(-1),drop=a[1]-b[1];
    assert.ok(drop>.021,'upturned or compressed tip');
    return abs(a[2]-b[2])/drop;
  });
  const depth=reach(outer,2);
  assert.ok(depth>.24&&depth<.315,'outer hair does not follow the coat');
  assert.ok(max(...tips.map(r=>r.at(-1)[2]))<.344,'floating wisp');
  assert.ok(mean(slope)<.16&&max(...slope)<.50,'tips do not hang down');
  return [Math.round(1000*depth),+mean(slope).toFixed(3)];
}
const calm=checkProfile(rest);
const air=(side,back,detail=true)=>capture(1.4,{airflow:{gust:0,side,back}},null,detail);
checkProfile(air(.022,.014));
checkProfile(air(-.022,-.014,false));
for(const axis of [0,2]){
  const blow=k=>reach((axis?air(0,k):air(k,0)).back.slice(9,18),axis);
  const zero=blow(0);
  assert.ok(blow(.12)-zero>.027&&zero-blow(-.12)>.027,'one-sided breeze');
}
// A raised elbow moving past one shoulder changes contacts. Moving or
// rotating the whole scene must not change any of the head-local guides.
const g=artist();
function posed(x,y,z,yaw,elbow){
  const pelvis=g.local(x,y,z,yaw);
  const q=pelvis.local(.008,-.01,-.058,.13);
  const head=q.local(0,1.59*(1-.77),-.015,-.17,.77);
  const arms=[-1,1].map(s=>({shoulder:[.18*s,1.45,.006],
    elbow:[.205*s,1.266,s>0?elbow:.034],wrist:[.216*s,1.04,.014]}));
  head.support={q,arms,pelvis};
  return capture(0,motion.pose,head);
}
const initial=posed(0,0,0,0,.035),lift=posed(0,0,0,0,.176),shift=posed(62,4,-73,2.38,.176);
const distance=(a,b)=>hypot(...a.slice(0,3).map((v,i)=>v-b[i]));
let gap=0;
for(const label of ['back','sides'])for(const [j,r] of lift[label].entries()){
  const other=initial[label][j];
  for(let i=1;i<r.length;i++){
    gap=max(gap,distance(r[i],other[i]));
    assert.ok(abs(distance(r[i],r[i-1])-distance(other[i],other[i-1]))<1e-8,'contact stretched hair');
    assert.ok(distance(r[i],shift[label][j][i])<1e-8,'world-dependent contact');
  }
}
assert.ok(gap>.02,'no response to returning elbow');
console.log('Still air: outer depth',calm[0],'mm in head space, mean tip slope',calm[1],
  'and elbow clearance response',Math.round(1000*gap),'mm.');
