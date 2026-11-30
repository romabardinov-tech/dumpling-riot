// V77.6: corridor traps, valid escape, six real maze layouts, bounded phase use.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const sec=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return c.slice(i,j)};
let count=0;const check=(x,m)=>{assert.ok(x,m);count++};
new Function('check',sec('const bossArenaSpecs=','function tryBossArenaTrap(')+sec('const mazeCols=','// V75.51 — Corridor Hunters')+`
let selectedMap='kitchen',dimension=null;
const p={x:100,y:100},e={type:'boss',x:30,y:100,stage:2};
for(const [id,spec] of Object.entries(bossArenaSpecs)){
 check(bossArenaHazardFor('bossArena:'+id)===spec);check(spec.delay>=2&&spec.damage<=15&&spec.radius<=30);
 const q=bossArenaPlan(spec,e,p,()=>true,()=>true);check(q&&Math.hypot(q.x-p.x,q.y-p.y)>=72);
 check(bossArenaPlan(spec,e,p,()=>true,()=>false)===null);check(bossArenaPlan(spec,e,p,()=>false,()=>true)===null);
 // Only forward exit, with a trap directly on it: reject.
 check(bossArenaPlan(spec,e,p,(x,y)=>Math.abs(y-100)<.1&&x>100,(ax,ay,bx,by)=>Math.abs(by-100)<.1&&bx>100)===null);
 selectedMap=id;useMaze(id);let hits=0;
 for(const i of mazeNodes.slice(0,150)){
  const p=mazeCenter(i),e={x:p.x-70,y:p.y};
  const q=bossArenaPlan(spec,e,p,(x,y,r)=>mazePoint(x,y,r+2)&&mazeLine(p.x,p.y,x,y,0),(ax,ay,bx,by)=>mazeLine(ax,ay,bx,by,10));
  if(q){hits++;check(mazePoint(q.x,q.y,q.radius+2));check(mazeLine(p.x,p.y,q.x,q.y,0));check(Math.hypot(q.x-p.x,q.y-p.y)>=q.radius+14);}
 }
 check(hits>0,id+' has valid sites');
}
for(let w=1;w<=100;w++)for(let stage=1;stage<=3;stage++){
 const e={type:'boss',stage};
 check(bossArenaEligible(e,p,w,true,false)===(w>=20&&stage>=2));
 check(!bossArenaEligible(e,p,w,false,false));check(!bossArenaEligible(e,p,w,true,true));
 e.arenaTrapStage=stage;check(!bossArenaEligible(e,p,w,true,false));
}
check(bossArenaEligible({type:'boss',stage:3,arenaTrapStage:2},p,25,true,false));
check(!bossArenaEligible({type:'boss',stage:3,dead:true},p,25,true,false));
check(!bossArenaEligible({type:'boss',stage:3},{dead:true},25,true,false));
`)(check);
check(c.includes("if(!tryBossArenaTrap(e,tp))for(const h of startBossCombo"));
check(c.includes("scheduleHazard(h.x,h.y,h.radius,h.damage,h.delay,e,'bossArena:'+selectedMap)"));
check(c.includes('hazards=hazards.filter(h=>h.source!==e)'));
check(c.includes('if(h.source?.dead){h.remaining=-1;continue}'));
check(c.includes('mazeCanHit(h.x,h.y,p.x,p.y)'));
check(c.includes('e.comboWindup=h.delay;e.comboRecover=h.delay+.55'));
console.log('Boss arena interaction: '+count+' assertions passed; map geometry and escape contracts, not live gameplay.');
