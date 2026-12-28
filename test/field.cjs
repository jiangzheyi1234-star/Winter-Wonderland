'use strict';
// Run with `node test/field.cjs`. No DOM, GPU, package install or network needed.
const assert = require('node:assert/strict');
global.window = global;
const storage = new Map(), notes = [];
global.localStorage = {
  getItem(key) { return storage.get(key) ?? null; },
  setItem(key, value) { storage.set(key, String(value)); }
};
global.winterMusic = { chime(note) { notes.push(note); } };
for (const script of ['drawing', 'trees', 'town', 'citadel', 'isles', 'starfir', 'festival', 'snow', 'shore', 'icegarden', 'valley',
                      'spirits', 'acting', 'rig', 'face', 'features', 'locks', 'traveler', 'snowpath', 'royalfriends', 'crown', 'treads', 'skyway',
                      'footwork','leap','control', 'trails', 'moonwings', 'lanterns', 'sleigh', 'field']) {
  require('../journey/' + script + '.js');
}

const env = buildValley();
const ctrl = createTravelerControl(env), { p } = ctrl;
const notices = [];
const field = createField(env, ctrl, message => notices.push(message));
const { state, species, fixed, buddy } = field;
const { hypot, abs, min, round } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const spawn = { x: 0, z: 37 };
const finite = (...values) => assert.ok(values.every(Number.isFinite), 'non-finite coordinate');
const dt = 1 / 30;
let time = 0;
function tick(input = {}) {
  ctrl.step(dt, input);
  field.tick(dt, time += dt);
  finite(p.x, p.y, p.z, p.yaw, buddy.x, buddy.y, buddy.z, buddy.angle);
}
const materials = new Set();
function mesh({data,surface}) {
  assert.ok(surface instanceof Int8Array);
  assert.equal(surface.length, data.length/6*4);
  for(let i=3;i<surface.length;i+=4) {
    const m=surface[i];
    assert.ok(m>=0&&m<=20, 'undeclared material '+m);
    materials.add(m);
  }
  assert.ok(data.length > 0 && data.length % 18 === 0, 'expected whole XYZ/RGB triangles');
  assert.ok(data.every(Number.isFinite), 'model produced a non-finite vertex');
}
function checkActors() {
  const a = artist(), cam = ctrl.camera(540);
  finite(cam.x, cam.y, cam.z, cam.pitch, cam.yaw, cam.focal);
  field.draw(a, cam, time);
  mesh(a.build());
  for (const l of a.lights) finite(l.x, l.y, l.z, l.r);
}

assert.equal(distance(p, spawn), 0);
assert.equal(p.flying, false);
assert.deepEqual([...state.friends], [0]);
assert.equal(state.ally, 0);
assert.equal(state.bells.size, 0);
assert.equal(species.length, 8);
assert.equal(field.unlocked(7), false);
assert.equal(field.find(7), undefined);
assert.ok(!field.visible().some(a => a.id === 7));

// A lamp behind the player used to push the view above the post carrier.
// Sweep the four residents' accessible approaches, including tight corners.
{
  const prev={x:p.x,z:p.z},before={...ctrl.rig};
  let count=0;
  const residents=fixed.filter(a=>a.type==='npc');
  assert.equal(residents.length,4);
  for(const a of residents) {
    const eyes=[0,1.673,1.599,1.731][a.id];
    for(const r of [.27,.91,1.73,2.53,3.18])for(let deg=0;deg<360;deg+=3) {
      const theta=deg*Math.PI/180;
      p.x=a.x+r*Math.sin(theta);p.z=a.z+r*Math.cos(theta);
      if(env.blocked(p.x,p.z,.34,env.height(p.x,p.z)))continue;
      const c=ctrl.dialogueCamera(a,eyes,1366,768,572);
      finite(c.x,c.y,c.z,c.yaw,c.pitch,c.focal);
      assert.equal(c.speaker,a);
      assert.ok(distance(c,a)>1.04&&Math.cos(c.faceYaw-c.yaw)<-.83,a.name+' turned away');
      assert.ok(abs(c.y-a.y-eyes)<.12,a.name+' outside eye level');
      for(let k=1;k<=30;k++){
        const x=a.x+(c.x-a.x)*k/30,z=a.z+(c.z-a.z)*k/30;
        assert.ok(!env.blocked(x,z,.135,c.y-.15,true)&&!env.blocked(x,z,.19,c.y-.1),'blocked view of '+a.name);
      }
      count++;
    }
  }
  assert.ok(count>2000);
  assert.deepEqual(ctrl.rig,before);
  Object.assign(p,prev);
  console.log('Verified',count,'clear dialogue views with no change to exploration camera.');
}

const seen = new Set();
function checkChunks(chunks) {
  for (const chunk of chunks) {
    if (seen.has(chunk.data)) continue;
    seen.add(chunk.data);
    mesh(chunk);
    finite(chunk.x, chunk.y, chunk.z, chunk.r);
  }
}
for (let i = 0; i < 8; i++) {
  const cam = ctrl.camera(540);
  finite(cam.x, cam.y, cam.z, cam.pitch, cam.yaw, cam.focal);
  checkChunks(env.visible(cam,960,540));
  ctrl.turn(Math.PI / 4, 0);
}
assert.ok(seen.size > 0, 'no visible world geometry');
ctrl.home();
const initial = ctrl.camera(540);
ctrl.zoom(1);
tick();
assert.ok(ctrl.camera(540).z > initial.z, 'orbit arm did not extend');
ctrl.home();
checkActors();
// The traveler's ribbons and locks are inked planes (14). The old
// normal-driven hair shader (3) is no longer used for her hairstyle.
for(const m of [1,2,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20])
  assert.ok(materials.has(m), 'missing material '+m);
const ball=artist();
ball.mat('glass').local(1,3,-1).ell(0,0,0,1,1,1,'#ff1155',24,16);
const {surface:normals, data:vertices}=ball.build();
for(let i=0,j=0;i<normals.length;i+=4,j+=6){
  const x=normals[i],y=normals[i+1],z=normals[i+2];
  assert.equal(normals[i+3],6);
  assert.ok(abs(hypot(x,y,z)-127)<1);
  assert.ok((vertices[j]-1)*x+(vertices[j+1]-3)*y+(vertices[j+2]+1)*z>124);
}
ctrl.zoom(-20);
ctrl.turn(Math.PI,0);
const portrait=ctrl.camera(540);
assert.ok(portrait.z < p.z && portrait.z > p.z-2 && portrait.y>1.35);
assert.ok(portrait.macro>.99 && portrait.focal>900);
checkActors();
ctrl.home();
console.log('Verified material attributes, smooth normals and close orbit.');

// Walkers still stop at the trunk. The orbit should be able to look back
// through the foreground boughs, without changing the saved heading.
for(const [x,z,yaw,X,Z] of [[-5.24,22.68,2.59,-7.55,18.6],[0,56.39,0,0,60]]){
  const orbit=createTravelerControl(env);
  assert.ok(env.blocked(X,Z,.34,0));
  assert.ok(orbit.place(x,z));
  orbit.rig.yaw=yaw;
  const eye=orbit.camera(600);
  assert.ok(hypot(eye.x-x,eye.z-z)>4);
  assert.ok(eye.behindFirCut(X,2,Z));
  assert.ok(!eye.behindFirCut(X,0,Z));
  assert.equal(orbit.rig.yaw,yaw);
  const parts=env.visible(eye,1000,630);
  assert.ok(parts.some(part=>part.fir));
  assert.ok(parts.every(part=>!part.parcel||!eye.behindFirCut(...part.parcel)));
}
console.log('Verified clear views through both holiday firs.');
// The north-east spruce has low, projecting branches outside its trunk
// collider. Test a restored orbit with the lens inside its lower crown.
{
  const orbit=createTravelerControl(env);
  assert.ok(orbit.place(31.44,-100.9));
  orbit.rig.yaw=-2.63;
  const eye=orbit.camera(550);
  assert.ok(hypot(eye.x-orbit.p.x,eye.z-orbit.p.z)>5.5);
  assert.ok(eye.behindFirCut(32.97,1.96,-103.64));
  assert.ok(!eye.behindFirCut(29,1.96,-97));
  assert.ok(env.blocked(36.645,-104.046,.34,0));
  const parts=env.visible(eye,1024,580);
  let needles=0;
  for (const part of parts) {
    const {data,surface}=part;
    for(let i=0,j=3;i<data.length;i+=6,j+=4){
      if(surface[j]!==8||hypot(data[i]-33,data[i+1]-2,data[i+2]+104)>1.6)continue;
      assert.ok(part.fir,'forest canopy missing from sightline pass');
      needles++;
    }
  }
  assert.ok(needles>0);
  console.log('Verified restored view under the spruce behind the castle.');
}
// Turn into a low bough, and then back into a narrow window alcove.
// Camera avoidance shouldn't orphan the targets for contact shadows.
{
  const c=createTravelerControl(env),f=createField(env,c,()=>{});
  for(const [x,z,angle] of [[-2.67,29.7,1.65],[6,-55.3,2.354],[0,-81,0]]){
    assert.ok(c.place(x,z));
    c.rig.distance=4.7;c.rig.yaw=c.p.yaw=angle;
    for(let i=0;i<42;i++){
      c.turn(.07,0);
      c.step(dt,i<6?{right:1}:{});
      f.tick(dt,i*dt);
      const eye=c.camera(550);
      finite(eye.x,eye.y,eye.z,eye.yaw,eye.pitch);
      assert.equal(c.p.party.length,3);
      for(const q of c.p.party){
        finite(q.x,q.y,q.z);
        if(q.visible)assert.ok(!env.blocked(q.x,q.z,.17,q.y));
      }
    }
  }
  console.log('Verified the traveling party at the fir and the palace windows.');
}

// Start near the holiday tree as an existing player would. Follow the
// whole path at normal speed, including the walk back off the balcony.
{
  const control=createTravelerControl(env),{p:q,skyway,rig}=control;
  assert.ok(control.place(-5.24,22.68));
  skyway.toggle();
  assert.equal(skyway.mode,'walk');
  for(let i=0;i<300&&skyway.mode==='walk';i++){
    control.step(dt);
    assert.ok(!env.blocked(q.x,q.z,.34,q.y));
  }
  assert.equal(skyway.mode,'steps');
  assert.equal(distance(q,spawn),0);
  let frames=0;
  const renderChecks=new Set();
  while(skyway.mode==='steps'&&frames<1500){
    const y=q.y,level=skyway.level;
    control.step(dt);
    assert.ok(q.y>=y&&q.y-y<.08&&skyway.level>=level);
    assert.ok(skyway.growth>=Math.min(104,skyway.level));
    assert.equal(distance(skyway.saved,spawn),0);
    const eye=control.camera(540);
    finite(eye.x,eye.y,eye.z,eye.yaw,eye.pitch);
    const n=Math.floor(skyway.level);
    if([2,52,98,109].includes(n)&&!renderChecks.has(n)){
      renderChecks.add(n);
      const scene=artist();
      skyway.draw(scene,eye,frames*dt);
      drawSnowPair(scene,q,eye,frames*dt,1,skyway.locate);
      mesh(scene.build());
    }
    frames++;
  }
  assert.equal(renderChecks.size,4);
  assert.ok(frames*dt>42&&frames*dt<44);
  assert.equal(skyway.mode,'crown');
  assert.ok(abs(q.y-24.96)<.001);
  // Match the 1.64 m/s walk on the promenade, covering 2.3 metres.
  for(let i=0;i<Math.ceil(1.4/dt);i++)control.step(dt,{right:1});
  assert.ok(q.x>2);
  skyway.toggle();
  assert.equal(skyway.mode,'return');
  for(let i=0;i<1100&&skyway.mode;i++){
    const last={...q};
    control.step(dt);
    assert.ok(distance(q,last)<.12&&q.y<=last.y);
  }
  assert.equal(skyway.mode,'');
  assert.ok(q.grounded&&q.y===0&&distance(q,spawn)<.01);
  control.home();
  skyway.toggle();
  for(let i=0;i<330;i++)control.step(dt);
  skyway.toggle();
  const savedLevel=skyway.level;
  control.turn(1,.11);
  const yaw=rig.yaw;
  for(let i=0;i<30;i++)control.step(dt);
  assert.equal(skyway.level,savedLevel);
  assert.equal(rig.yaw,yaw);
  control.step(dt,{forward:-1});
  assert.ok(skyway.level<savedLevel);
  skyway.toggle();
  for(let i=0;i<30;i++)control.step(dt);
  assert.ok(skyway.level>savedLevel);
  assert.ok(control.fly()&&q.y>4);
  assert.equal(skyway.mode,'');
  assert.equal(skyway.saved,null);
  console.log('Verified 104 rising steps, royal companions, balcony, descent, pause, orbit and flight.');
}

for(const [x,z,plane] of [[0,37,null],[8,-17,-.39],[0,-63,.093]]){
  const rig={...ctrl.camera(540),x,z};
  env.mirrors(rig,960,600);
  if(plane==null)assert.equal(rig.mirrorWeight,0);
  else {
    assert.equal(rig.mirrorLevel,plane);
    assert.ok(rig.mirrorParts.length>0 && rig.mirrorWeight>0);
  }
  const trail=createTrails(env),walker={x,z,y:env.height(x,z),yaw:.71,grounded:true};
  assert.ok(trail.bloom(walker));
  assert.equal(trail.bloom(walker),false);
  const ice=artist();
  for(const step of [.37,.9,3.7]){
    trail.tick(walker,step);
    ice.reset();trail.draw(ice,rig);mesh(ice.build());
  }
  trail.tick(walker,1);
  ice.reset();trail.draw(ice,rig);
  assert.equal(ice.build().data.length,0);
}
console.log('Verified mirror frusta and ice flower growth and expiry.');

// New lights are world geometry. They move with time but stay out of portraits.
{
  const camera=ctrl.camera(540),wings=createMoonWings(env);
  for(const effect of ['lanterns','wings']){
    function frame(t,cam=camera){
      const painter=artist();
      if(effect==='lanterns')drawWishes(painter,cam,t);
      else {wings.tick(p,dt,t);wings.draw(painter,cam,t);}
      return painter.build();
    }
    const first=frame(0),second=frame(1);
    mesh(first);mesh(second);
    assert.notDeepEqual(first.data,second.data);
    assert.equal(frame(2,portrait).data.length,0);
  }
  const wake=createTrails(env),pilot={...p,y:4,flying:true,grounded:false};
  for(let i=0;i<18;i++){pilot.z-=.35;wake.tick(pilot,dt);}
  const dust=artist();
  wake.draw(dust,camera);mesh(dust.build());
  pilot.z-=80;wake.tick(pilot,dt);
  dust.reset();wake.draw(dust,camera);
  assert.equal(dust.build().data.length,0,'teleport left a streak across the valley');
  console.log('Verified floating lanterns, moonwings, portrait exclusion and flight trail reset.');
}

// Verify a live ecosystem without moving the player, including turns and idle animation.
const wild = field.visible().map(a => ({a, x: a.x, z: a.z}));
for (let i = 0; i < 240; i++) tick();
assert.ok(wild.some(({a, x, z}) => hypot(a.x - x, a.z - z) > .3), 'local spirits never wandered');
for (const { a } of wild) {
  finite(a.x, a.y, a.z, a.angle, a.move);
  assert.ok(hypot(a.x - a.hx, a.z - a.hz) <= a.range + .1, 'wildlife left its habitat');
}
const first = {...buddy};
const meetings = new Set(), regions = new Set();
// The northbound route is 112 m. Allow 76 s at the new 1.64 m/s walk.
for (let i = 0; i < Math.ceil(76/dt) && state.near?.type !== 'wish'; i++) {
  tick({ forward: 1 });
  assert.ok(!p.flying && abs(p.x) < .01, 'northbound walk left the centre line');
  regions.add(field.region());
  if (state.near) meetings.add(state.near.type);
  if (i % 90 === 0) checkActors();
}
assert.ok(meetings.has('wild'), 'no wild encounter on the way out of town');
assert.equal(state.near?.type, 'wish', 'the bridge should lead straight into the palace');
assert.ok(regions.has('星镜湖') && regions.has('星霜城'));
assert.ok(distance(buddy, first) > 100 && distance(buddy, p) < 3, 'companion did not follow');
checkActors();

// Independent 1 m breadth-first survey. Leave spare clearance for braking and
// check midpoints as well as grid vertices, so a route cannot skip a thin wall.
const key = (x, z) => (z + 150) * 300 + (x + 150);
const queue = [{...spawn, parent: null}], visited = new Set([key(spawn.x, spawn.z)]);
const free = (x, z) => !env.blocked(x, z, .53, env.height(x, z));
for (let i = 0; i < queue.length; i++) {
  const node = queue[i];
  for (const [dx, dz] of [[0,-1],[0,1],[-1,0],[1,0]]) {
    const x = node.x + dx, z = node.z + dz, id = key(x,z);
    if (visited.has(id) || !free(x,z) || !free(x-dx*.5,z-dz*.5)) continue;
    if (abs(env.height(x,z) - env.height(node.x,node.z)) > .85) continue;
    visited.add(id);
    queue.push({x,z,parent:node});
  }
}
function route(target) {
  const node = queue.find(n => distance(target, n) < 1.05);
  if (!node) return null;
  const turns = [];
  for (let n = node; n.parent; n = n.parent) {
    const a = n.parent, b = turns.at(-1);
    if (!b || (a.x !== b.x && a.z !== b.z)) turns.push(n);
  }
  return turns.reverse();
}
// Replay each path with actual grounded physics, without jumping or teleporting
// to the target. Freeze wildlife during path replay, then test field proximity.
function arrive(target, path = route(target)) {
  assert.ok(path, 'no path to ' + target.name);
  ctrl.home();
  for (const turn of path) {
    let frames = 0;
    while (distance(turn, p) > .04) {
      assert.ok(frames++ < 1200, 'obstructed route to ' + target.name + ' at ' + p.x + ',' + p.z);
      const dx = turn.x - p.x, dz = turn.z - p.z;
      const scale = min(1.05, 1 / hypot(dx,dz));
      ctrl.step(dt, {right:dx*scale, forward:-dz*scale, sprint:true});
      assert.equal(p.flying, false);
    }
    ctrl.step(.24);
  }
  tick();
  assert.ok(distance(target,p) < 1.15);
  if(target.id==='garden')assert.equal(field.region(),target.name);
  else assert.equal(state.near, target, 'could not interact with ' + target.name);
  checkActors();
}

const garden=field.sites.find(s=>s.id==='garden');
assert.match(garden.name,/^(冰花庭|白桦湾)$/);
// Node starts in the village. Recreate the browser's eastern landing and
// make sure place() did not quietly move the party to a different spot.
{
  const {x,y,z,yaw}=env.garden;
  assert.deepEqual([x,z,yaw],[34,-6,-.163]);
  assert.equal(distance(garden,env.garden),0);
  assert.ok(free(x,z) && ctrl.place(x,z));
  ctrl.rig.yaw=p.yaw=yaw;
  field.tick(0,time);
  assert.deepEqual([p.x,p.y,p.z],[x,env.height(x,z),z]);
  assert.ok(p.grounded && !p.flying && p.y===y);
  assert.equal(field.region(),garden.name);
  assert.ok(buddy.visible && distance(p,buddy)<3);
  const birch=env.trees.find(t=>t.type==='birch' && distance(t,p)<10);
  assert.ok(birch && !free(birch.x,birch.z),'missing shoreline birch or trunk collision');
  const cam=ctrl.camera(540);
  assert.equal(cam.yaw,yaw);
  assert.ok(distance(cam,p)>5,'shoreline camera blocked at landing');
  const parts=env.visible(cam,960,540);
  env.mirrors(cam,960,540);
  assert.ok(parts.length && cam.mirrorWeight>0 && cam.mirrorParts.length);
  checkChunks(parts);
  checkChunks(cam.mirrorParts);
  checkActors();
  assert.ok(env.lake(8,-17) && ctrl.place(8,-17));
  assert.equal(p.y,-.39);
  assert.equal(cam.mirrorLevel,p.y);
}
arrive(garden);
assert.equal(p.y,env.height(p.x,p.z));
assert.ok(field.bloom());
for(let i=0;i<150;i++){tick();if(i%30===10)checkActors();}
assert.equal(field.region(),garden.name);
assert.ok(snowPath(env,p.x,p.z)?.length,'ice garden has no route to the stair');
console.log('Verified the east bank landing, birch, reflection, walking route, spell and return path.');

const residents = fixed.filter(a => a.type === 'npc');
const letters = fixed.filter(a => a.type === 'letter');
const bells = fixed.filter(a => a.type === 'chime');
assert.ok(residents.length >= 4 && letters.length >= 2);
assert.equal(bells.length, 3);
for (const resident of [...residents,...letters]) arrive(resident);
// Open in a non-prescribed order. The tree unlocks the light, each box pays once.
const presents=fixed.filter(a=>a.type==='gift');
assert.equal(presents.length,4);
for(const i of [2,0,3,1]){
  const gift=presents.find(a=>a.id===i);
  arrive(gift);
  const quantity=state.fruit,expected=i===0?5:2;
  assert.equal(field.unwrap(gift),expected);
  assert.equal(field.unwrap(gift),0);
  assert.equal(state.fruit,quantity+expected);
  assert.equal(state.starlit,state.presents.has(0));
  console.log('Verified gift',gift.name,'at',p.x,p.z);
}
assert.equal(state.presents.size,4);
for (const bell of bells) {
  assert.ok(!field.unlocked(7));
  arrive(bell);
  // In the browser these state transitions are made by the interaction UI.
  state.bells.add(bell.id);
  state.bells.add(bell.id);
  assert.equal(field.unlocked(7), state.bells.size === 3);
  field.save();
}
assert.ok(field.find(7) && field.unlocked(7), 'the third chime should reveal the dragon');
const recruited = [];
for (const { id, name } of species) {
  const candidates = field.visible().filter(a => a.id === id).sort((a,b) => distance(a,spawn)-distance(b,spawn));
  const target = candidates.find(a => route(a));
  assert.ok(target, 'no walkable home for ' + name);
  arrive(target);
  if (!state.friends.has(id)) {
    const sameSpecies = field.visible().filter(a => a.id === id && a !== target);
    field.recruit(target);
    assert.ok(state.friends.has(id), name + ' was not registered in the journal');
    assert.ok(!field.visible().includes(target), name + ' still visible after recruitment');
    assert.ok(sameSpecies.every(a => field.visible().includes(a)), 'recruiting hid an entire species');
    recruited.push(target);
    tick();
    assert.notEqual(state.near, target, 'recruited spirit can still be encountered');
  }
  state.ally = id;
  checkActors();
}
assert.equal(state.friends.size, species.length);
assert.ok(state.bells.size === 3);
console.log('Surveyed', queue.length, 'walkable points. Walked to the palace,', residents.length,
  'residents, both letters, all three chimes and', species.length, 'species.');

// Test a real pickup, debounce, follower flight, landing and journal reload.
assert.ok(ctrl.place(-2.83,23));
const count = state.fruit;
tick();
assert.equal(state.fruit,count+1);
assert.ok(notes.length > 0);
// Simulate a refresh on the same spot, before the 75 s berry cooldown expires.
field.save();
const resumed = createTravelerControl(env);
const fresh = createField(env, resumed, () => {});
assert.ok(distance(resumed.p,p) < .001, 'berry regression must resume at pickup point');
const priorChimes = notes.length;
fresh.tick(dt, 0);
assert.equal(fresh.state.fruit,count+1, 'berry collected twice after immediate reload');
assert.equal(notes.length, priorChimes, 'pickup sound repeated after immediate reload');
tick();
assert.equal(state.fruit,count+1);
assert.ok(ctrl.fly());
for (let i = 0; i < 30; i++) tick({jump:true});
assert.ok(p.y > 5 && buddy.y > 4, 'companion stayed behind on takeoff');
checkActors();
assert.ok(!ctrl.fly());
for (let i = 0; i < 110; i++) tick();
assert.ok(p.grounded && abs(p.y - env.height(p.x,p.z)) < .001);
ctrl.turn(.63,0);
field.save();
assert.ok(!state.unsaved && storage.size);
const restored = createTravelerControl(env);
const reloaded = createField(env, restored, () => {});
assert.deepEqual(reloaded.state.friends,state.friends);
assert.deepEqual(reloaded.state.presents,state.presents);
assert.ok(reloaded.state.starlit);
assert.equal(reloaded.unwrap(presents[0]),0);
assert.deepEqual(reloaded.state.bells,state.bells);
assert.equal(reloaded.state.ally,state.ally);
assert.equal(reloaded.state.fruit,state.fruit);
assert.ok(reloaded.unlocked(7), 'restoring cooldowns lost the three-bell unlock');
for (const {id, hx, hz} of recruited) {
  assert.ok(!reloaded.visible().some(a => a.id === id && a.hx === hx && a.hz === hz),
    'reloading respawned the recruited ' + species[id].name);
}
assert.ok(distance(restored.p,p)<.001);
assert.equal(restored.rig.yaw,ctrl.rig.yaw);
const [journal] = storage.keys();
// Load an existing save created before the holiday update.
storage.set(journal,JSON.stringify({ally:1,fruit:7,friends:[0,1],bells:[2],x:0,z:37,yaw:0}));
const prior = createField(env,createTravelerControl(env),()=>{});
assert.equal(prior.state.ally,1);
assert.equal(prior.state.fruit,7);
assert.equal(prior.state.bells.size,1);
assert.equal(prior.state.presents.size,0);
assert.equal(prior.state.starlit,false);
storage.set(journal,'{invalid JSON');
const safe = createField(env, createTravelerControl(env), text => notices.push(text));
assert.deepEqual([...safe.state.friends],[0]);
assert.equal(safe.state.bells.size,0);
localStorage.setItem = () => { throw new Error('storage unavailable'); };
const before = notices.length;
safe.save();
safe.save();
assert.ok(safe.state.unsaved);
assert.equal(notices.length,before+1);
console.log('Geometry, orbit, roaming, companion, pickup, flight and journal checks passed.');
