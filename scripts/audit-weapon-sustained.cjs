// V77.2: sustained static boss probe, 12s at 60 Hz across six maps.
// Uses real weapon, element, specialty and collision functions; legacy status ticks mirror updateEnemies.
// Player reset to initial position each tick; no actual boss movement, counter, wall, artifact, crit, or survival simulation.
const fs=require('node:fs');
const s=fs.readFileSync('index.html','utf8');
const sec=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw Error(a);return s.slice(i,j)};
const code=sec("const chars=[","const weaponSilhouettes=")+sec("const dashProfiles=","const maps=[")+sec("const elements=","const runArtifacts=")+sec("function artifactWeaponMultiplier(","function artifactPickupHeal(")+sec("function hitWithElement(","function damageEnemy(")+sec("const weapons=[","// V72.7")+sec("function heroWeaponStats(","// V75.8")+sec("const evolutionPaths=[","const eliteProfiles=")+sec("const weaponMasteries=","function legendaryEligible(")+sec("function attackFor(","function attack()")+sec("function updateProjectiles(","function updateRings(")+sec("function updateRings(","\n}\n")+"\n}\n";
const stubs=`let selectedMap='kitchen',state='game',coop=false,onlineMode=false,soloRun={},player,projectiles=[],rings=[],enemies=[],shake=0;
const arena={l:-1000,r:1000,t:-1000,b:1000},horrorFx=false,breakableProps=[],propImpactLedger={};
const noop=()=>{},initAudio=noop,tutorialEvent=noop,legendaryToken=()=>null,spawnParticles=noop,bloodBurst=noop,addDashGhosts=noop,mazeLimitActor=noop,toast=noop,L=x=>x,mazeAttackOrigin=(a,b,x,y)=>({x,y}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,shortcutAttack=()=>false,mazeActive=()=>false,mazeCanHit=()=>true,hitBreakables=noop,projectileQuestEvent=()=>null,ringQuestEvent=()=>null,recordHeroQuest=noop,golemQuestHit=noop,triggerLegendary=noop,bossCounterMultiplier=()=>1,damageEnemy=(e,d,owner)=>{e.sum+=d;if(owner)e.lastOwner=owner},ring=(x,y,r,color,life,max)=>rings.push({x,y,r:2,max,life,maxlife:life}),retainInPlace=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(!f(a[i]))a.splice(i,1)};`;
const rows=new Function(stubs+code+`
const out=[];
for(const map of Object.keys(arenaAffinity))for(const ch of chars)for(let i=0;i<4;i++)for(const level of [1,6])for(const distance of [40,90,150]){
 selectedMap=map;
 player={charId:ch.id,x:0,y:0,fire:0,dash:0,dead:false,boost:{dmg:1,rate:1,crit:0},weaponLevels:Array(4).fill(level),evolved:Array(4).fill(level>=5),weaponCharge:[1,1,1,1]};
 projectiles=[];rings=[];
 const e={x:distance,y:0,r:25,type:'boss',sum:0};enemies=[e];
 const dt=1/60;
 for(let t=0;t<720;t++){
  player.x=0;player.y=0;player.fire=Math.max(0,player.fire-dt);rechargeWeapons(player,dt);
  attackFor(player,i,e);
  if(e.bleed>0){e.bleed-=dt;e._bleedTick=(e._bleedTick||0)-dt;if(e._bleedTick<=0){e._bleedTick=.32;damageEnemy(e,3.5)}}
  if(e.poison>0){e.poison-=dt;e._poisonTick=(e._poisonTick||0)-dt;if(e._poisonTick<=0){e._poisonTick=.24;damageEnemy(e,4.5)}}
  for(const d of statusTicks(e,dt))damageEnemy(e,d,e.lastOwner);
  updateProjectiles(dt);updateRings(dt);
 }
 out.push([map,ch.id,i+1,level,distance,Math.round(e.sum/12*10)/10]);
}
return out;`)();
if(rows.length!==1152||rows.some(r=>!Number.isFinite(r[5])||r[5]<0))throw Error('Unexpected sustained probe output');
console.log('map,hero,slot,level,distance,sustained_dps');
for(const row of rows)console.log(row.join(','));
