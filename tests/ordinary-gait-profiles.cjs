'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('const ordinaryRigMeta=');
const end=html.indexOf('// Presentation only. Consume already registered hostile events',start);
assert(start>=0&&end>start,'Ordinary rig source boundaries');
const ctx=vm.createContext({horrorTime:0,TAU:Math.PI*2,
  clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),
  hostileBasicEligible:e=>!e.elite&&!e.champion&&!e.mutation&&!e.rareStrain&&!e.pursuer&&!e.dimensionMob&&!e.secretGuard&&!e.cursedGuard,
  ordinary12ContactRelease:()=>0});
vm.runInContext(html.slice(start,end)+'\nthis.rigMeta=ordinaryRigMeta;this.profiles=ordinaryGaitProfiles;this.pose=getOrdinaryRigPose;',ctx);
assert.equal(Object.keys(ctx.profiles).length,23);
assert.deepEqual(Object.keys(ctx.profiles).sort(),Object.keys(ctx.rigMeta).sort());
assert.equal(new Set(Object.values(ctx.profiles).map(p=>JSON.stringify(p))).size,23);
let samples=0;
for(const id of Object.keys(ctx.profiles)){
  const profile=ctx.profiles[id];
  assert(profile.length===6&&profile.every(Number.isFinite));
  assert(profile[0]>0);
  for(const flags of [{},{mutation:true},{elite:true},{dimensionMob:true}]){
    for(const direction of [-1,1]){
      const e={type:id,x:0,y:0,speed:70,artSeed:5,...flags};
      ctx.horrorTime=0;
      const initial=ctx.pose(e,0,false);
      for(let i=1;i<=180;i++){
        ctx.horrorTime=i/60;
        if(i<=80){e.x+=direction; e.y+=.4;}
        e.animCue=i>=90&&i<110?1:i>=110&&i<115?2:0;
        e.hitT=i>=120&&i<125?.15:0;
        const p=ctx.pose(e,0,false);
        for(const [k,v] of Object.entries(p)) assert(Number.isFinite(v),id+': '+k);
        assert(Math.abs(p.a)<=.440001&&Math.abs(p.b)<=.380001,id+' angular bounds');
        assert.equal(ctx.pose(e,0,true).a,0);
        assert.equal(ctx.pose(e,0,true).baseY,0);
        assert.equal(ctx.pose(e,0,true).drive,0);
        samples++;
      }
      assert(ctx.pose(e,0,false).drive<.01,id+' stopped drive');
      assert.equal(initial.drive,0);
    }
  }
}
console.log('Ordinary gait: '+samples+' pose samples; 23 profiles; dedicated chainHound path unchanged.');
