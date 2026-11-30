// V77.4 — real late-solo damage limiter; no browser or player simulation.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
let count=0;const check=x=>{assert.ok(x);count++};
const a=c.indexOf('const bossEncounterProfiles='),b=c.indexOf('function bossComboTick(',a);
new Function('check',c.slice(a,b)+`
for(let id=0;id<15;id++)for(const wave of [25,50,75,100]) {
 const e={type:'boss',bossId:id,armorWave:wave,maxhp:10000,hp:10000,stage:1};
 check(nightmareBossDamage(e,1e9,true)===800);check(nightmareBossDamage(e,1e9,true)===0);
 for(let i=0;i<60;i++)tickNightmareBossArmor(e,1/60,true);
 check(Math.abs(e.armorBudget-750)<.0001);
 e.armorBudget=0;e.chargeRecover=1;tickNightmareBossArmor(e,.5,true);check(Math.abs(e.armorBudget-800)<.0001);
 e.chargeRecover=0;e.phaseShift=1;check(nightmareBossDamage(e,100,true)===35);
 e.armorBudget=0;tickNightmareBossArmor(e,1,true);check(Math.abs(e.armorBudget-350)<.0001);
 e.phaseShift=0;e.armorBudget=0;e.volley={};tickNightmareBossArmor(e,.5,true);check(Math.abs(e.armorBudget-475)<.0001);
 e.volley=null;check(nightmareBossDamage(e,NaN,true)===0);check(nightmareBossDamage(e,-10,true)===0);
 e.armorBudget=0;check(nightmareBossArmored(e,true));tickNightmareBossArmor(e,10,true);check(!nightmareBossArmored(e,true));
 e.armorBudget=undefined;e.chargeRecover=1;let total=nightmareBossDamage(e,1e9,true);
 for(let i=0;i<300;i++){tickNightmareBossArmor(e,1/60,true);total+=nightmareBossDamage(e,1e9,true)}
 check(total<e.maxhp);check(Math.abs(total-8800)<.001);
}
for(let w=1;w<25;w++)check(nightmareBossDamage({type:'boss',armorWave:w,maxhp:100},1000,true)===1000);
check(nightmareBossDamage({type:'boss',armorWave:100,maxhp:100},1000,false)===1000);
check(nightmareBossDamage({type:'fork',armorWave:100,maxhp:100},1000,true)===1000);
`)(check);
check(c.includes('d=nightmareBossDamage(e,d,!!soloRun&&!coop&&!onlineMode)'));
check(c.includes('tickNightmareBossArmor(e,dt,encounters)'));check(c.includes('armorWave:w'));
console.log('Nightmare boss armor: '+count+' assertions passed.');
