// Standalone deterministic pattern regression, run with node --test.
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const block=html.slice(html.indexOf('// V75.49 — Living Nightmare'),html.indexOf('let dreadHazardAge='));
const api=vm.runInNewContext(block+'\n;({dreadHazardSpecs,dreadHazardPlan})');
for(const [id,spec] of Object.entries(api.dreadHazardSpecs))test(id+' readable environmental attack',()=>{for(const round of [1,7,8,25,50,100])for(const flip of [-1,1]){const a=api.dreadHazardPlan(spec,{x:100,y:100},round,flip,()=>true);assert.equal(a.length,round<8?0:3);for(const h of a){assert.ok(h.delay>=1.85);assert.ok(h.damage<=18);assert.ok(h.radius<=30)}}assert.equal(api.dreadHazardPlan(spec,{x:0,y:0},8,1,()=>false).length,0)});
