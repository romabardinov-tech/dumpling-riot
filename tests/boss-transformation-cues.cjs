'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)}
const unit=t=>Math.max(0,Math.min(1,t));
const c=vm.createContext({horrorTime:0,isOnlineGuest:false,onlineMode:false,hostileMarks:new Map(),hazards:[],hostileUnit:unit,hostileEase:t=>{t=unit(t);return t*t*(3-2*t)},hostileAim:()=>0});
vm.runInContext([
 section('const bossEncounterProfiles=','function bossStageFor('),
 section('function hostilePose(kind,','let hostileFocusActor='),
 section('const hostilePoseRank=','function hostilePrepTick('),
 'this.read=hostileLiveBeat;this.encounter=bossEncounterFor;'
].join('\n'),c);
let samples=0;
for(let id=0;id<15;id++)for(let phase=2;phase<=3;phase++){
 const d=c.encounter(id)[0],e={type:'boss',bossId:id,stage:phase,phaseShift:d};
 const event={kind:'phase',dir:1.5,t:0,max:d,index:0,phase};
 c.hostileMarks.set(e,{last:0,releases:[{kind:'special',dir:0,t:0,max:2,index:0,phase:phase-1},event],pending:[]});
 for(let i=0;i<100;i++){
  const p=i/100;c.horrorTime=p*d;e.phaseShift=d*(1-p);
  for(const withEvent of [true,false]){
   if(withEvent)c.hostileMarks.set(e,{last:0,releases:[event],pending:[]});else c.hostileMarks.delete(e);
   const v=c.read(e);
   assert.equal(v.kind,'phase');
   assert.equal(v.phase,phase);
   assert.equal(v.hit,0);assert.equal(v.recover,0);assert.equal(v.after,0);
   assert(Math.abs(v.wind-Math.sin(p*Math.PI))<1e-10);
   samples++;
  }
 }
 c.hostileMarks.set(e,{last:0,releases:[event],pending:[]});c.horrorTime=d;e.phaseShift=0;assert.equal(c.read(e),null);
}
const e={type:'boss',bossId:0,stage:2};
c.horrorTime=.1;c.hostileMarks.set(e,{last:0,releases:[{kind:'special',dir:0,t:0,max:.48,index:1,phase:2}],pending:[]});
assert(c.read(e).hit>0,'real attacks must retain release amplitude');
console.log('Boss transformation: '+samples+' samples; 15 identities, phases 2/3, event and timer paths, normal attack preserved.');
