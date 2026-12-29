'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const js=fs.readFileSync(require.resolve('../journey/game.js'),'utf8');
const source=js.slice(js.indexOf('function autoResolution()'),js.indexOf('let reduced=false;'));
const adapt=Function(source+';return autoResolution()')();
let t=0,low=false;
function run(n,ms){
  for(let i=0;i<n;i++)low=adapt(t+=ms,low);
  return low;
}
assert.equal(run(9,100),false); // boot
assert.equal(run(25,18),false);
assert.equal(run(6,72),false);
assert.equal(run(20,17),false);
assert.equal(run(9,72),true); // sustained pressure
assert.equal(run(120,48),true); // no headroom
assert.equal(run(1,5000),true); // background
assert.equal(run(110,20),true);
assert.equal(run(110,20),false); // recovered
assert.equal(run(26,80),true);
assert.equal(run(300,18),true); // failed probe backs off
assert.equal(run(310,18),false);
assert.equal(run(2,600),false);
console.log('Automatic resolution: startup / drop / idle / recovery / retry passed');
