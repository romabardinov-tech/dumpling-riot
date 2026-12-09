'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0&&j>i,a);return html.slice(i,j);
}
const ctx=vm.createContext({clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),horrorTime:0,TAU:Math.PI*2,
  butcherEase:v=>Math.max(0,Math.min(1,v)),player:{x:10},
  kitchenE1Arrivals:new WeakMap(),kitchenE1AnimState:e=>e.renderState});
vm.runInContext([
  section('const hostileEliteKinetics=','function hostileVariantCorpse('),
  section('const drEnemyAttackCue=','function drEnemyAttackMat('),
  section('function drEnemyAttackRead(','function drEnemyOrdinaryActorPose('),
  section('const drEliteFollowThrough=','function drEnemyHoundVariant('),
  section('function kitchenE1Frame(','function kitchenE1Layers('),
  'this.profiles=drEliteFollowThrough;this.kinetics=hostileEliteKinetics;this.drive=hostileDriveElite;this.frame=kitchenE1Frame;'
].join('\n'),ctx);
const ids=Object.keys(ctx.profiles);
assert.equal(ids.length,12);
assert.deepEqual(ids.sort(),Object.keys(ctx.kinetics).sort());
assert.equal(new Set(Object.values(ctx.profiles).map(p=>JSON.stringify(p))).size,12);
let samples=0;
for(const id of ids){
  const e={champion:id.includes('champion')||id==='ash'||id==='black'};
  for(const dir of [0,Math.PI,Math.PI/2]){
    for(let i=0;i<=100;i++){
      const p=i/100,prior={less:false,s:{face:-1},rise:.8,blow:.9,settle:.2,stride:.8};
      const wind={kind:'elite',dir,progress:p,wind:p,hit:0,recover:0,after:0};
      const w=ctx.drive(e,id,wind,prior);
      assert.equal(w.blow,0,id+' premature release');
      if(p>.015&&Math.abs(Math.cos(dir))>.22)assert.equal(w.s.face,Math.cos(dir)>0?1:-1);
      const release={kind:'elite',dir,progress:p,wind:0,hit:1-p,recover:Math.sin(p*Math.PI),after:0};
      const m=ctx.drive(e,id,release,{less:false,s:{face:1},rise:.8,blow:.9,settle:.2,stride:.8});
      assert(m.blow>=0&&m.blow<=1.24&&Math.abs(m.settle)<=1);
      assert.equal(m.rise,0);
      if(p<1&&Math.abs(Math.cos(dir))>.22&&Math.max(release.hit,release.recover)>.015)assert.equal(m.s.face,Math.cos(dir)>0?1:-1);
      const less={less:true,s:{face:1},rise:0,blow:0,settle:0,stride:0};
      assert.equal(ctx.drive(e,id,release,less),less);
      samples+=2;
    }
  }
  const actor={x:0,y:0,speed:30,renderState:{x:0,y:0,t:0,steps:0,speed:0,face:1,beats:[{from:0,at:1}]}};
  ctx.horrorTime=.95;
  assert.equal(ctx.frame(actor,id,false).blow,0,id+' early legacy mark');
  ctx.horrorTime=1.01;
  assert(ctx.frame(actor,id,false).blow>0,id+' elapsed legacy mark');
}
console.log('Elite release gate: '+samples+' event pose samples, 12 rigs, 3 headings, legacy clock and reduced motion.');
