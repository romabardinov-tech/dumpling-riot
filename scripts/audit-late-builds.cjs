// V77.3: 12-second fixed-target four-slot rotation across late-wave hypothetical builds.
// Real artifact application, mastery/legendary eligibility, elemental effects and boss HP formula.
// Seeded critical rolls. No walls, boss AI, active dash, minions, counter windows, or survivability simulation.
const fs=require('node:fs');
const s=fs.readFileSync('index.html','utf8');
const sec=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw Error(a);return s.slice(i,j)};
const code=sec("const chars=[","const weaponSilhouettes=")+sec("const dashProfiles=","const maps=[")+sec("const elements=","const runArtifacts=")+sec("function artifactWeaponMultiplier(","function artifactPickupHeal(")+sec("function hitWithElement(","function damageEnemy(")+sec("const weapons=[","// V72.7")+sec("function heroWeaponStats(","// V75.8")+sec("const evolutionPaths=[","const eliteProfiles=")+sec("const legendaryPaths=","function eliteWave(")+sec("const runArtifacts=[","// V53:")+sec("function artifactById(","// V72.5")+sec("function soloWaveCount(","function soloRelic(")+sec("const bossRoster=","function bossProfile(")+sec("function attackFor(","function attack()")+sec("function updateProjectiles(","function updateRings(")+sec("function updateRings(","\n}\n")+"\n}\n";
const stubs=`let horrorTime=0,selectedMap='kitchen',state='game',coop=false,onlineMode=false,soloRun={},player,projectiles=[],rings=[],enemies=[],shake=0;
const arena={l:-1000,r:1000,t:-1000,b:1000},horrorFx=false,breakableProps=[],propImpactLedger={};
const noop=()=>{},initAudio=noop,tutorialEvent=noop,spawnParticles=noop,bloodBurst=noop,addDashGhosts=noop,mazeLimitActor=noop,toast=noop,floatText=noop,L=x=>x,mazeAttackOrigin=(a,b,x,y)=>({x,y}),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,shortcutAttack=()=>false,mazeActive=()=>false,mazeCanHit=()=>true,hitBreakables=noop,projectileQuestEvent=()=>null,ringQuestEvent=()=>null,recordHeroQuest=noop,golemQuestHit=noop,bossCounterMultiplier=()=>1,damageEnemy=(e,d,owner)=>{e.sum+=d;if(owner)e.lastOwner=owner},ring=(x,y,r,color,life,max)=>rings.push({x,y,r:2,max,life,maxlife:life}),retainInPlace=(a,f)=>{for(let i=a.length-1;i>=0;i--)if(!f(a[i]))a.splice(i,1)};`;
const rows=new Function(stubs+code+`
const out=[];
let seed=1;
const Math=Object.create(globalThis.Math);Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const map of Object.keys(arenaAffinity))for(const ch of chars)for(const wave of [25,50,75,100])for(const rich of [false,true])for(const distance of [40,120]){
 seed=123456;selectedMap=map;horrorTime=0;const k=wave/25-1,level=Math.min(8,5+k);
 player={charId:ch.id,x:0,y:0,fire:0,dash:0,dead:false,hp:100,maxhp:100,bomb:3,artifacts:[],boost:{dmg:[2,3.5,5,8][k],rate:[1.5,2,2.5,3][k],crit:[.16,.32,.48,.64][k],move:1},weaponLevels:Array(4).fill(level),evolved:Array(4).fill(true),weaponCharge:[1,1,1,1]};
 if(rich){for(const id of ['fang','eye','clock','boots','crown','ashSeal','ironBell','graveKey','hourglass'])applyArtifact(player,id);chooseMastery(player,2,'force');ascendWeapon(player,2)}
 projectiles=[];rings=[];const profile=bossForMap(map,wave);
 const hp=Math.round(soloBossBase(wave)*profile.hp*bossBuildFactor([player])*lateSoloBossFactor([player],wave));
 const e={x:distance,y:0,r:25,type:'boss',bossId:profile.id,sum:0};enemies=[e];
 const dt=1/60;let next=0;
 for(let t=0;t<720;t++){
  horrorTime=t*dt;player.x=0;player.y=0;player.fire=Math.max(0,player.fire-dt);rechargeWeapons(player,dt);
  if(player.fire<=0)for(let j=0;j<4;j++){const i=(next+j)%4;if(player.weaponCharge[i]>=1){attackFor(player,i,e);next=(i+1)%4;break}}
  if(e.bleed>0){e.bleed-=dt;e._bleedTick=(e._bleedTick||0)-dt;if(e._bleedTick<=0){e._bleedTick=.32;damageEnemy(e,3.5)}}
  if(e.poison>0){e.poison-=dt;e._poisonTick=(e._poisonTick||0)-dt;if(e._poisonTick<=0){e._poisonTick=.24;damageEnemy(e,4.5)}}
  for(const d of statusTicks(e,dt))damageEnemy(e,d,e.lastOwner);
  updateProjectiles(dt);updateRings(dt);
 }
 const dps=e.sum/12;
 out.push([map,ch.id,wave,rich?'artifact-rich':'basic',distance,hp,Math.round(dps*10)/10,dps?Math.round(hp/dps*10)/10:null]);
}
return out;`)();
if(rows.length!==768||rows.some(r=>!Number.isFinite(r[6])||r[6]<=0||r[7]<=0))throw Error('Unexpected rotation output');
console.log('map,hero,wave,build,distance,boss_hp,dps,projected_ttk_s');
for(const row of rows)console.log(row.join(','));
