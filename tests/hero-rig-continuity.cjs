'use strict';
// Exercise the production presentation rig, not a second implementation.
// This is a transform contract test, not a visual or gameplay-quality verdict.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('const drHeroRig=Object.freeze('),end=html.indexOf('function drHeroMaskPath(',start);
assert(start>=0&&end>start,'hero rig source boundaries');
const c=vm.runInNewContext(html.slice(start,end)+'\n;({rig:drHeroRig,coil:drHeroCoil,pose:drHeroRigPose})');
const ids=Object.keys(c.rig);
assert.equal(ids.length,8);
assert.deepEqual(Object.keys(c.coil).sort(),ids.slice().sort());
const distance=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
let samples=0;
for(const id of ids){
 assert.equal(c.coil[id].length,4,id+' attack slots');
 for(let slot=0;slot<4;slot++)for(const amount of [0,.5,1])for(const direction of [-1,1])for(const dash of [false,true])for(const limp of [null,{left:2,right:1}]){
  const phase=1.2,clock=3.4,gait={direction,bob:1};
  const pose=recoil=>c.pose(id,0,phase,limp,true,amount,clock,recoil,slot,dash,gait);
  const rest=pose(0);let previous=null;
  for(let i=0;i<=60;i++){
   const p=pose(.14*(1-i/60));
   for(const k of ['torso','trail','off','hand','left','right','weapon']){
    assert.equal(p[k].length,3,id+' '+k);
    assert(p[k].every(Number.isFinite),id+' nonfinite '+k);
    if(previous)assert(distance(p[k],previous[k])<.5,id+' discontinuity '+k);
   }
   assert.equal(p.weapon[0],p.hand[0],id+' weapon grip x');
   assert.equal(p.weapon[1],p.hand[1],id+' weapon grip y');
   if(id!=='nyx'&&id!=='revenant'){
    assert.equal(distance(p.left,rest.left),0,id+' left support drift');
    assert.equal(distance(p.right,rest.right),0,id+' right support drift');
   }
   if(i===60)for(const k of Object.keys(rest))assert(distance(p[k],rest[k])<1e-10,id+' release did not settle '+k);
   previous=p;samples++;
  }
 }
 assert.equal(c.pose(id,0,0,null,false,0,0,0,0),null);
}
console.log('Hero rig: '+samples+' sampled poses; eight heroes, four slots, gait directions, dash and limp; weapon anchors and attack settling.');
