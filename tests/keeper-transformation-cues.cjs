'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)}
const unit=t=>Math.max(0,Math.min(1,t));
const c=vm.createContext({horrorTime:0,isOnlineGuest:false,onlineMode:false,hostileMarks:new Map(),hazards:[],hostileUnit:unit,hostileEase:t=>{t=unit(t);return t*t*(3-2*t)},hostileAim:()=>0,squadAttackProfiles:{}});
vm.runInContext([
 section('function hostilePose(kind,','let hostileFocusActor='),
 section('const hostilePoseRank=','function hostilePrepTick('),
 'this.read=hostileLiveBeat;'
].join('\n'),c);
let samples=0;
for(let mark=0;mark<4;mark++)for(let phase=2;phase<=3;phase++){
 const e={type:'hollow',dimensionMob:{guardian:true,mark,phase}};
 const transform={kind:'phase',dir:1.2,t:0,max:.65,index:0,phase};
 const h={duration:.8,remaining:.8,x:40,y:70};
 const warn={kind:'dimension',dir:-.7,index:1,phase:phase-1,h};
 const q={last:0,releases:[transform],pending:[]};
 c.hostileMarks.set(e,q);
 for(let i=0;i<100;i++){
  const p=i/100;c.horrorTime=p*.65;
  q.pending=[];c.hazards=[];
  let v=c.read(e);
  assert.equal(v.kind,'phase');assert.equal(v.phase,phase);
  assert.equal(v.hit,0);assert.equal(v.recover,0);assert.equal(v.after,0);
  assert(Math.abs(v.wind-Math.sin(p*Math.PI))<1e-10);
  samples++;
  // Warning that began before the phase change is still a real threat.
  h.remaining=.8-c.horrorTime;q.pending=[warn];c.hazards=[h];
  v=c.read(e);assert.equal(v.kind,'dimension');assert.equal(v.phase,phase);
  assert.equal(v.dir,warn.dir);assert.equal(v.hit,0);assert.equal(v.targetX,40);assert.equal(v.targetY,70);
  assert(v.wind>=.1&&v.wind<=1);
  samples++;
  // A stale or removed warning must not hide the transformation.
  c.hazards=[];assert.equal(c.read(e).kind,'phase');samples++;
  c.hazards=[h];h.remaining=0;assert.equal(c.read(e).kind,'phase');samples++;
  // The committed real release wins over a concurrent transformation.
  q.pending=[];q.releases=[transform,{kind:'dimension',dir:-.7,t:c.horrorTime,max:.4,index:1,phase}];
  v=c.read(e);assert.equal(v.kind,'dimension');assert.equal(v.hit,1);assert.equal(v.wind,0);
  q.releases=[transform];samples++;
 }
 c.horrorTime=.65;q.pending=[];c.hazards=[];assert.equal(c.read(e),null);
}
console.log('Keeper transformation/attack priority: '+samples+' samples across four portals and both phase transitions.');
