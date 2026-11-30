// V79.2: release only closed-run references; no reward/checkpoint changes.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const a=c.indexOf('function releaseRunObjects('),b=c.indexOf('function goMenu()',a);assert.ok(a>=0&&b>a);
let n=0;const check=x=>{assert.ok(x);n++};
new Function('check',c.slice(a,b)+`
let enemies,projectiles,particles,rings,texts,drops,blood,hazards,boss,questTargets,terrainCache;
const save={wave:26,drops:[{type:'xp',value:99}]},meta={shards:200};
for(let i=0;i<50;i++){
 enemies=[{}];projectiles=[{}];particles=[{}];rings=[{}];texts=[{}];drops=[{type:'xp'}];blood=[{}];hazards=[{}];boss={};terrainCache={canvas:{width:2560,height:1440}};questTargets=new WeakSet([boss]);const old=questTargets,priorDrops=drops;
 releaseRunObjects();
 check([enemies,projectiles,particles,rings,texts,drops,blood,hazards].every(a=>a.length===0));
 check(boss===null&&terrainCache===null&&questTargets!==old);
 check(priorDrops.length===1&&save.drops[0].value===99&&meta.shards===200);
}
`)(check);
const go=c.slice(b,c.indexOf('function waveSpawnBudget(',b));
check(go.includes('soloRun=null;releaseRunObjects();'));
check(go.indexOf('closeSoloRun();')<go.indexOf('releaseRunObjects();'));
check(!c.slice(a,b).includes('localStorage'));
console.log('Closed run cleanup: '+n+' checks; actual browser lifecycle tested separately.');
