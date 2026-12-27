'use strict';
// Sample the same guide curves used by both the game loft and Blender.
// Lengths are measured before head tilt or world transforms, in metres.
const assert=require('node:assert/strict');
global.window=global;
require('../journey/locks.js');
const {hypot,max,min,acos,PI,cos,sin}=Math;
function guides(t,m,stride,detail){
  const hair=[],other=[],outer=new Map(),tucked=[],turns=new Map();
  function add(rows){other.push(rows)}
  function fringe(rows,main,deep,sheen,seed){
    add(rows);
    if(seed>=64&&seed<=71){
      assert.ok(!outer.has(seed),'duplicate outer lock '+seed);
      outer.set(seed,rows);
    }else if(seed>=90&&seed<=101){
      assert.ok(!turns.has(seed),'duplicate secondary curl '+seed);
      turns.set(seed,rows);
    }else if(rows[0][0]<0&&rows.at(-1)[0]<0)tucked.push(rows);
  }
  snowLocks({t,m,stride,detail,brush:rows=>hair.push(rows),fringe,line:add});
  return {hair,other,outer,tucked,turns};
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
function bends(r,i){
  const a=sub(r[i],r[i-1]),b=sub(r[i+1],r[i]);
  const d=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(hypot(...a)*hypot(...b));
  return acos(min(1,max(-1,d)))*180/PI;
}
const dt=1/24;
function outerMotion(initial,detail){
  const ids=[...initial.outer.keys()];
  if(detail)assert.deepEqual([...ids].sort(),[64,65,66,67,68,69,70,71]);
  else assert.ok(ids.length>0&&ids.length<=8,'missing distant outer locks');
  const stats=new Map(),pairs=new Map();
  let peak=0,acceleration=0,looseReach=0,tuckedReach=0;
  for(const [id,rows] of initial.outer){
    const lengths=rows.slice(1).map((row,k)=>hypot(...sub(row,rows[k])));
    assert.ok(lengths.length>=3&&lengths.every(v=>v>1e-5),'collapsed strand '+id);
    stats.set(id,{lengths,prev:rows,drift:0,trail:0});
  }
  function sample(x,i,m){
    assert.deepEqual([...x.outer.keys()],ids,'outer locks changed order');
    const offsets=[];
    for(const [id,r] of x.outer){
      const rest=initial.outer.get(id),s=stats.get(id),tip=r.at(-1);
      assert.deepEqual(r[0],rest[0],'moving hair root '+id);
      assert.ok(tip[3]===0&&tip[4]===0,'untapered tip '+id);
      for(let k=0;k<r.length;k++){
        const row=r[k];
        assert.ok(row.length>=5&&row.every(Number.isFinite)&&row[3]>=0&&row[4]>=0,'invalid lock '+id);
        if(!k)continue;
        const length=hypot(...sub(row,r[k-1]));
        assert.ok(Math.abs(length-s.lengths[k-1])<1e-6,'stretch in lock '+id);
        const speed=hypot(...sub(row,s.prev[k]))/dt;
        peak=max(peak,speed);
        assert.ok(speed<1.8,'jump in lock '+id+' at frame '+i);
      }
      const velocity=sub(tip,s.prev.at(-1)).map(a=>a/dt);
      if(s.velocity){
        const a=hypot(...sub(velocity,s.velocity))/dt;
        acceleration=max(acceleration,a);
        assert.ok(a<25,'abrupt change in lock '+id+' at frame '+i);
      }
      if(i)s.velocity=velocity;
      s.prev=r;
      if(i<480){
        const offset=sub(tip,rest.at(-1));
        s.drift=max(s.drift,hypot(...offset));
        looseReach=max(looseReach,tip[0]);
        // Compare motion after removing the initial separation. A fixed
        // offset between two otherwise identical arcs must not pass.
        for(const [j,q] of offsets){
          const pair=j+'/'+id;
          pairs.set(pair,max(pairs.get(pair)||0,hypot(...sub(offset,q))));
        }
        offsets.push([id,offset]);
      }
      if(m===1)s.trail=max(s.trail,tip[2]-rest.at(-1)[2]);
    }
    if(i<480)for(const r of x.tucked)tuckedReach=max(tuckedReach,-r.at(-1)[0]);
  }
  function finish(){
    for(const [id,s] of stats){
      assert.ok(s.drift>.015,'motionless lock '+id);
      assert.ok(s.trail>.05,'running did not carry lock '+id+' back');
    }
    for(const [pair,d] of pairs)assert.ok(d>.005,'identical wind paths '+pair);
    // Local +X is the viewer's left. The opposite temple lies behind the ear.
    assert.ok(tuckedReach>.045&&looseReach>tuckedReach+.05,'lost the asymmetric silhouette');
    console.log('Outer locks',ids.length,'peak speed',peak.toFixed(3),'m/s, acceleration',
      acceleration.toFixed(2),'m/s², left and right reach',looseReach.toFixed(3),tuckedReach.toFixed(3),'m.');
  }
  return {sample,finish};
}
for(const detail of [false,true]){
  const initial=guides(0,0,0,detail);
  const outer=outerMotion(initial,detail);
  const base=initial.hair;
  const parentKnots={93:[64,8],94:[64,3],95:[65,3],96:[66,3],97:[68,2],98:[68,4]};
  assert.equal(initial.turns.size,detail?12:3,'missing secondary curls');
  function curlLengths(seed,r,pose){
    const pin=parentKnots[seed],root=pin?pose.outer.get(pin[0])[pin[1]]:initial.turns.get(seed)[0];
    return r.map((row,j)=>hypot(...sub(row,j?r[j-1]:root)));
  }
  const rests=new Map([...initial.turns].map(([seed,r])=>[seed,curlLengths(seed,r,initial)]));
  assert.equal(base.length,detail?26:22);
  const signature=g=>g.hair.concat(g.other).map(r=>r.length);
  const topology=signature(initial);
  let maxBend=0,stretch=0,speed=0,drift=0,prev=base;
  for(let i=0;i<960;i++){
    // Twenty seconds in the ambient wind, then walking, running and stopping.
    const t=i*dt,m=i<480?0:min(1,(t-20)/3,max(0,(40-t)/4));
    const x=guides(t,m,.72*m*cos(t*8.6),detail);
    assert.deepEqual(signature(x),topology);
    outer.sample(x,i,m);
    assert.equal(x.turns.size,rests.size,'changing curl count');
    for(const [seed,r] of x.turns){
      const lengths=curlLengths(seed,r,x),rest=rests.get(seed);
      assert.ok(rest&&rest.length===lengths.length,'curl topology '+seed);
      assert.equal(r.at(-1)[3],0,'curl taper '+seed);
      for(let j=0;j<lengths.length;j++){
        assert.ok(Math.abs(lengths[j]-rest[j])<1e-6,'curl detached or stretched '+seed+'/'+j);
      }
    }
    for(const lines of [x.hair,x.other])for(const guide of lines){
      for(const row of guide)assert.ok(row.every(Number.isFinite)&&row[3]>=0);
    }
    for(const [j,r] of x.hair.entries()){
      const root=j<18?4:2;
      const rest=base[j];
      assert.deepEqual(r[0],rest[0]);
      assert.equal(r.at(-1)[3],0);
      for(let k=root+1;k<r.length;k++){
        const l=hypot(...sub(r[k],r[k-1]));
        const ref=hypot(...sub(rest[k],rest[k-1]));
        stretch=max(stretch,Math.abs(l-ref));
        if(k<r.length-1)maxBend=max(maxBend,bends(r,k));
      }
      if(i<480){
        speed=max(speed,hypot(...sub(r.at(-1),prev[j].at(-1)))/dt);
        drift=max(drift,hypot(...sub(r.at(-1),rest.at(-1))));
      }
    }
    prev=x.hair;
  }
  outer.finish();
  assert.ok(stretch<1e-6,'Hair changed its length in a gust');
  assert.ok(maxBend<48,'Kink at a free knot');
  assert.ok(drift>.09&&drift<.66,'Expected a loose but bounded tip arc');
  assert.ok(speed<.85,'Discontinuous tip motion in the idle breeze');
  console.log('Hair',detail?'close':'distant',base.length,'guides, 960 poses, max bend',
    maxBend.toFixed(1),'deg, peak tip speed',speed.toFixed(3),'m/s, stretch',stretch.toExponential(2),'m.');
}
