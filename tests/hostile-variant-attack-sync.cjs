'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)}
const unit=t=>Math.max(0,Math.min(1,t));
const c=vm.createContext({horrorTime:0,isOnlineGuest:false,onlineMode:false,hostileMarks:new Map(),hazards:[],hostileUnit:unit,hostileEase:t=>{t=unit(t);return t*t*(3-2*t)},hostileAim:()=>0,squadAttackProfiles:{}});
vm.runInContext([section('const hostileVariantBiomes=','function hostileVariantActive('),section('function hostilePose(kind,','let hostileFocusActor='),section('const hostilePoseRank=','function hostilePrepTick('),'this.biomes=hostileVariantBiomes;this.variant=hostileVariantPose;this.beat=hostileLiveBeat;'].join('\n'),c);
let samples=0;
for(const field of ['elite','champion','mutation'])for(const map of c.biomes){
 const e={type:'fork',[field]:map},kind=field==='mutation'?'mutant-trap':field;
 const h={x:40,y:70,duration:1,remaining:1};
 const m={kind,dir:-.7,phase:1,index:0,h};
 const q={last:0,pending:[m],releases:[]};
 c.hostileMarks.set(e,q);c.hazards=[h];
 for(let i=0;i<60;i++){
  c.horrorTime=i/60;h.remaining=1-i/60;
  const b=c.beat(e),v=c.variant(e,b,null,map);
  assert.equal(b.kind,kind);assert.equal(v.hit,0);assert.equal(v.after,0);assert.equal(b.targetX,40);assert.equal(b.targetY,70);
  assert(v.wind>=.1&&v.wind<=1);
  samples++;
 }
 c.horrorTime=1;h.remaining=0;c.hazards=[];
 assert.equal(c.beat(e),null,'removed warning must not create release');
 q.last=1;q.releases=[{kind,dir:-.7,t:1,max:.4,index:0,phase:1,targetX:40,targetY:70}];
 let negative=0;
 for(let i=0;i<60;i++){
  c.horrorTime=1+.4*i/60;
  const b=c.beat(e),v=c.variant(e,b,null,map);
  assert.equal(b.kind,kind);assert.equal(v.wind,0);assert.equal(v.after,b.after);
  assert.equal(v.dx,Math.cos(-.7));assert.equal(v.dy,Math.sin(-.7));
  assert(Math.abs(v.push-(v.hit*.91+v.after*.16-v.recover*.12))<1e-10);
  if(b.after<0)negative++;
  for(const k of ['push','raise','spring','energy'])assert(Number.isFinite(v[k]));
  samples++;
 }
 assert(negative>0,'return swing was never exercised');
 c.horrorTime=1.401;assert.equal(c.beat(e),null);
 const rest=c.variant(e,null,null,map);assert.equal(rest.push,0);assert.equal(rest.raise,0);assert.equal(rest.energy,0);
 c.horrorTime=0;
}
console.log('Hostile variant attack sync: '+samples+' samples; 18 elite/champion/mutant identities; warning, release, signed follow-through and expiry.');
