'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('const hostileVariantBiomes='),end=html.indexOf('function hostileVariantActive(',start);
assert(start>=0&&end>start);
const c=vm.createContext({});
vm.runInContext(html.slice(start,end)+'\nthis.pose=hostileVariantPose;this.biomes=hostileVariantBiomes;',c);
const h={type:'chainHound',mutation:'slaughter',mutantRush:0,mutantWindup:.65};
let prev=0,samples=0;
for(let i=0;i<100;i++){
 const p=i/100;h.mutantWindup=.65*(1-p);
 const raw=c.pose(h,null,null,'slaughter');
 const live=c.pose(h,{kind:'mutant-rush',wind:p*p*(3-2*p),hit:0,progress:p},null,'slaughter');
 assert(Math.abs(raw.raise-p)<1e-10);
 assert(live.raise>=prev-1e-10&&live.raise<=1);
 assert.equal(live.hit,0);prev=live.raise;samples++;
}
h.mutantWindup=0;assert.equal(c.pose(h,null,null,'slaughter').raise,0);
for(let i=0;i<100;i++){
 h.mutantRush=.85*(1-i/100);
 const v=c.pose(h,null,null,'slaughter');
 assert(v.push>=.42&&v.push<=.87+1e-10);samples++;
}
const types=['pepper','cableMite','plate','chainHound','boneWalker','sporeBeetle'];
const rigs=new Set();
for(let i=0;i<types.length;i++){
 const map=c.biomes[i],actor={type:types[i],mutation:map,mutantArmor:2};
 const v=c.pose(actor,null,null,map);rigs.add(v.rig);
 assert.equal(v.group,'mutant');assert.equal(v.family,i);
 assert.equal(v.energy,0);assert.equal(v.raise,0);
 assert.equal(v.armor,i===4?2:null);
}
assert.equal(rigs.size,6);
console.log('Mutation anticipation: '+samples+' ramp samples; six distinct mutation rigs; idle and armor state.');
