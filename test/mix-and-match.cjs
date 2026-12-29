'use strict';
// Render every outfit at the same instant. Confirm the actual buffers change
// for the requested item and that unrelated meshes remain byte-identical.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
global.window=global;
for(const n of ['drawing','acting','skyway','footwork','leap','control','rig','face','features','locks',
  'motion','traveler','trees','town','citadel','isles','starfir','festival','snow','shore','icegarden','valley'])
  require('../journey/'+n+'.js');
const {footing}=snowOutfitStage(buildValley());
const wardrobe=window.snowWardrobe,parts=Object.keys(wardrobe.items);
const initial={coat:'ash',pants:'tights',shoes:'bow',scarf:'berry'};
assert.deepEqual(wardrobe.current(),initial);
assert.deepEqual(wardrobe.wear({coat:'oat',scarf:'fjord'}),{...initial,coat:'oat',scarf:'fjord'});
assert.deepEqual(wardrobe.wear({pants:'missing',shoes:null}),{...initial,coat:'oat',scarf:'fjord'});
wardrobe.wear(initial);
const sets=parts.reduce((sets,part)=>sets.flatMap(set=>wardrobe.items[part].map(({id})=>({...set,[part]:id}))),[{}]);
assert.equal(sets.length,144);
const stop=Symbol('garments done');
const g=artist(),marks={};
g.onSection((name,n)=>{marks[name]=n;if(name==='face')throw stop});
function draw(p,t,camera,detail){
  g.reset();
  try{drawTraveler(g.local(0,.003,0),p.phase,p.move,t,0,p.flying,0,{...p,camera,detail})}
  catch(e){if(e!==stop)throw e}
  const {data,surface}=g.build();
  const hash=(start,end,sharedRim=false)=>{
    const l=typeof start==='number'?start:marks[start],r=typeof end==='number'?end:marks[end];
    assert(l<=r,start+' order');
    const h=createHash('sha256').update(data.subarray(18*l,18*r));
    const attributes=surface.subarray(12*l,12*r);
    // The stocking shares its terminating ring with low shoes. Normals on
    // that ring are re-averaged when a high boot covers it. Require exact
    // positions, colour and material across shoes; compare normals by fit.
    if(sharedRim){
      const material=new Float32Array(3*(r-l));
      for(let i=0;i<material.length;i++)material[i]=attributes[4*i+3];
      return h.update(material).digest('hex');
    }
    return h.update(attributes).digest('hex');
  };
  assert.equal(data.length,marks.face*18);
  assert(data.every(Number.isFinite)&&surface.every(Number.isFinite));
  const common=side=>{
    // Only the two hip rows follow the waist of a cropped jacket.
    const offset=2*32*2,leg=marks[side+'Leg']+offset;
    if(wardrobe.fit.trousers)return hash(leg,side+'Boot',true);
    // Three rings of the stocking are hidden inside the Chelsea shaft.
    // Require the exposed leg and short hem to match even across shaft heights.
    const end=marks[side+'Shorts']-(wardrobe.fit.boot?0:3*32*2);
    return hash(leg,end,true)+hash(marks[side+'Shorts']+offset,side+'Boot',true);
  };
  return {
    pants:common('right')+common('left'),
    seams:hash('rightLeg','rightBoot')+hash('leftLeg','leftBoot'),
    shoes:hash('rightBoot','leftLeg')+hash('leftBoot','hips'),
    coat:hash('top','cape'),scarf:hash('scarf','face')
  };
}
function verify(mode,detail){
  const ctrl=createTravelerControl({height:()=>0,blocked:()=>false,garden:{distance:()=>100}});
  const p=ctrl.p,actor=createSnowActing();p.acting=actor.pose;actor.set('soft');actor.reset();
  const motion=createTravelerMotion(p),active=mode==='run'||mode==='leap',carry=mode==='carry';
  const camera=active?null:{outfit:true,pocket:mode==='pocket',balance:Number(carry),footing};
  wardrobe.wear(initial);
  for(let i=0;i<132;i++){
    ctrl.step(1/120,{forward:active?1:0,sprint:active,jump:mode==='leap'&&i>95&&i<120});
    actor.tick(1/120,{walk:p.move,run:p.steps.run,air:p.steps.air,jump:p.steps.jump,carry,portrait:!active,fitting:!active});
    motion.tick(1/120);
  }
  if(mode==='leap')assert(!p.grounded);
  const byPart=new Map(),unique=new Set(),pants=new Set(),feet=new Map(),coats=new Map(),wraps=new Map();
  const add=(table,key,val)=>{if(!table.has(key))table.set(key,new Set());table.get(key).add(val)};
  for(const set of sets){
    for(const part of parts){
      const before=wardrobe.current();
      if(before[part]!==set[part])assert.deepEqual(wardrobe.wear({[part]:set[part]}),{...before,[part]:set[part]});
    }
    assert.deepEqual(wardrobe.current(),set);
    const fit=wardrobe.fit;
    assert.equal(fit.fittedWaist,set.coat==='flight');
    assert.equal(fit.innerCollar,set.scarf==='none');
    assert.equal(fit.coveredShaft,set.pants!=='tights'&&set.shoes==='chelsea');
    assert.equal(fit.wide,set.pants==='wide');
    const mesh=draw(p,1.1,camera,detail);
    // Socks at the instep belong to the trousers. The scarf casts a
    // local shadow on the upper coat, so test both dependencies explicitly.
    const keys={coat:set.coat+'/'+set.scarf,pants:set.pants,shoes:set.pants+'/'+set.shoes,scarf:set.scarf+'/'+set.coat};
    keys.seams=[set.pants,fit.boot?'boot':'low',fit.fittedWaist?'fitted':'covered'].join('/');
    for(const part of [...parts,'seams']){
      const key=part+'/'+keys[part];
      if(byPart.has(key))assert.equal(mesh[part],byPart.get(key),mode+' unexpected change to '+key);
      else byPart.set(key,mesh[part]);
    }
    unique.add(Object.values(mesh).join('/'));
    pants.add(mesh.pants);add(feet,set.pants,mesh.shoes);add(coats,set.scarf,mesh.coat);add(wraps,set.coat,mesh.scarf);
  }
  assert.equal(pants.size,4);
  for(const list of feet.values())assert.equal(list.size,4);
  for(const list of coats.values())assert.equal(list.size,3);
  for(const list of wraps.values())assert.equal(list.size,3);
  assert.equal(unique.size,sets.length);
  console.log(JSON.stringify({mode,detail,combinations:sets.length,distinct:unique.size}));
}
for(const mode of ['front','pocket','carry','run','leap'])for(const detail of [true,false])verify(mode,detail);
