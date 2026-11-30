// V77.1: read-only weapon balance probe. Run: node scripts/audit-weapon-balance.cjs
// Static boss-sized target, open arena, 60 Hz, level 1 or evolved level 6.
// Direct damage and explosion/ring falloff included. No elemental/status effects,
// artifacts, mastery, crits, movement AI, walls, survival, or multi-weapon rotations.
// DPS = damage from one cast / max(charge duration, global fire delay).
const fs=require('node:fs');
const s=fs.readFileSync('index.html','utf8');
const sec=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw Error(a);return s.slice(i,j)};
const code=sec("const chars=[","const weaponSilhouettes=")+sec("const weapons=[","// V72.7")+sec("function heroWeaponStats(","// V75.8")+sec("const evolutionPaths=[","const eliteProfiles=")+sec("const weaponMasteries=","function legendaryEligible(")+sec("function attackFor(","function attack()")+sec("function updateProjectiles(","function updateRings(")+sec("function updateRings(","\n}\n")+"\n}\n";
const stubs=`let state='game',coop=false,onlineMode=false,soloRun={},player,projectiles=[],rings=[],enemies=[],shake=0;
const arena={l:-1000,r:1000,t:-1000,b:1000},horrorFx=false,breakableProps=[],propImpactLedger={};
const noop=()=>{},initAudio=noop,tutorialEvent=noop,legendaryToken=()=>null,hasCombo=()=>false,heroSpecialtyCast=()=>1,weaponElement=()=>null,spawnParticles=noop,bloodBurst=noop,addDashGhosts=noop,mazeLimitActor=noop,toast=noop,L=x=>x,mazeAttackOrigin=(a,b,x,y)=>({x,y}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,shortcutAttack=()=>false,mazeActive=()=>false,mazeCanHit=()=>true,hitBreakables=noop,projectileQuestEvent=()=>null,ringQuestEvent=()=>null,recordHeroQuest=noop,golemQuestHit=noop,triggerLegendary=noop,hitWithElement=(e,d)=>e.sum+=d,ring=(x,y,r,color,life,max)=>rings.push({x,y,r:2,max,life,maxlife:life}),retainInPlace=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(!f(a[i]))a.splice(i,1)};`;
const rows=new Function(stubs+code+`
const out=[];
for(const ch of chars)for(let i=0;i<4;i++){
 for(const level of [1,6])for(const distance of [40,90,150]){
  player={charId:ch.id,x:0,y:0,fire:0,dead:false,boost:{dmg:1,rate:1,crit:0},weaponLevels:Array(4).fill(level),evolved:Array(4).fill(level>=5),weaponCharge:[1,1,1,1]};
  projectiles=[];rings=[];
  const e={x:distance,y:0,r:25,sum:0};enemies=[e];
  attackFor(player,i,e);
  for(let t=0;t<150;t++){updateProjectiles(1/60);updateRings(1/60)}
  const interval=Math.max(player.fire,weaponChargeDuration(player,i));
  out.push([ch.id,i+1,ch.enWeaponNames[i],level,distance,Math.round(e.sum*100)/100,Math.round(interval*1000)/1000,Math.round(e.sum/interval*10)/10]);
 }
}
return out;`)();
if(rows.length!==192||rows.some(r=>r.slice(3).some(v=>!Number.isFinite(v)||v<0)||r[6]<=0))throw Error('Unexpected weapon probe output');
console.log('hero,slot,weapon,level,distance,damage_per_cast,interval_s,direct_dps');
for(const row of rows)console.log(row.join(','));
