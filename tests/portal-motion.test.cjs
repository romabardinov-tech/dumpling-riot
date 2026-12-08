'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const models=JSON.parse(html.match(/const portalPortraits=Object.freeze\((\{[^\n]+\})\);/)[1]);
const source=html.slice(html.indexOf('const portraitMotionProfiles'),html.indexOf('function portalPortraitFrame'));
const {portraitMotionProfiles,portraitPartMotion,portraitRamp}=vm.runInNewContext(source+'\n;({portraitMotionProfiles,portraitPartMotion,portraitRamp});');
const defaultPose={tick:1,stride:0,moving:0,side:1,wind:0,hit:0,recovery:0,shift:0,injury:0,after:0,death:0};
let tested=0;
assert.equal(Object.keys(models).length,26);
for(const [key,model] of Object.entries(models)){
 const tail=key.lastIndexOf('-'),phase=+key.slice(tail+1),rig=portraitMotionProfiles[key.slice(0,tail)];
 assert.equal(rig.length,7,key);
 assert.ok(model.layers.filter(p=>p.role).length>=2,key+' has no independent moving layers');
 for(const part of model.layers.filter(p=>p.role)){
  const motion=(m,dir=1)=>Array.from(portraitPartMotion(part,model,{...defaultPose,...m},dir,rig,phase));
  const idle=motion({}),warn=motion({kind:'dimension',shift:0,wind:.85}),fire=motion({kind:'projectile',hit:.95});
  assert.notDeepEqual(warn,idle);assert.notDeepEqual(fire,warn);
  for(const [active,dir] of [[{},1],[{wind:1},-1],[{hit:1,after:-1},1],[{recovery:1},-1],[{shift:1},-1],[{moving:1,stride:3},1],[{death:1},-1]]){
   const [r,x,y,scale]=motion(active,dir);
   assert.ok([r,x,y,scale].every(Number.isFinite),key);
   assert.ok(Math.abs(r)<1.9&&scale>.8&&scale<1.3,key+' pose envelope');
   if(!active.death)assert.ok(Math.abs(x)<model.w*.04&&Math.abs(y)<model.h*.055,key+' detached placement');
   tested++;
  }
 }
}
assert.equal(portraitRamp(.29,.30,.47),0);
assert.equal(portraitRamp(.48,.30,.47),1);
assert.ok(portraitRamp(.39,.30,.47)>0);
console.log('Portal motion:',Object.keys(models).length,'forms,',tested,'part/pose samples. Does not certify visual quality.');
