// V76.4 — long-run pickup retention and collision-validation cache.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const a=c.indexOf('// V76.4 — compact old XP'),b=c.indexOf('function enemyXPValue(',a);assert.ok(a>=0&&b>a);
const api=new Function(c.slice(a,b)+';return {xpPickupValue,compactXPBacklog,validateDropGeometry}')();
const {xpPickupValue,compactXPBacklog,validateDropGeometry}=api;
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
let seed=764;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const value=list=>list.reduce((sum,d)=>sum+(d.type==='xp'&&d.life>0?xpPickupValue(d):0),0);
const xp=(x,y,value)=>({type:'xp',x,y,value,life:1,pulse:0});
let removed=0,peak=0;
for(let map=0;map<6;map++){
 const list=[],artifact={type:'artifact',artifact:'fang',life:1,x:150,y:150},magnet={type:'magnet',life:1,x:150,y:150},marked={...xp(150,150,13.9),magnetTarget:1};
 list.push(artifact,magnet,marked);let total=value(list);
 for(let wave=1;wave<=100;wave++){
  for(let j=0;j<120;j++){const d=xp(52+rand()*2456,58+rand()*1324,rand()*100+.01);total+=xpPickupValue(d);list.push(d)}
  peak=Math.max(peak,list.length);removed+=compactXPBacklog(list);
  check(value(list)===total);check(list.length<=5000);check(list[0]===artifact&&list[1]===magnet&&list[2]===marked);check(marked.value===13.9);
 }
 const copy=JSON.parse(JSON.stringify(list));check(value(copy)===total);check(compactXPBacklog(list)===0);
}
const a1=xp(64,64,1.9),a2=xp(95.9,95.9,2.9),other=xp(96,64,7),dead={...xp(65,65,999),life:0},list=[a1,a2,other,dead];
check(compactXPBacklog(list)===0);check(compactXPBacklog(list,0)===1);check(list[0]===a1&&a1.x===64&&a1.y===64&&a1.value===3);check(list[1]===other&&list[2]===dead);check(value(list)===10);
let calls=0;const fix=(d,r)=>{calls++;check(r===3);if(d.x<0)d.x=0};const mask={},nextMask={},d=xp(-5,10,10);
check(validateDropGeometry(d,mask,fix)&&d.x===0);for(let i=0;i<6000;i++)check(!validateDropGeometry(d,mask,fix));check(calls===1);d.x=5;check(validateDropGeometry(d,mask,fix));check(validateDropGeometry(d,nextMask,fix));check(calls===3);
check(c.indexOf('compactXPBacklog(drops);')<c.indexOf('if(suspendAtBoundary())return;'));check(c.includes('const value=xpPickupValue(d);'));check(c.includes('validateDropGeometry(d,mazeFloor,mazeFix)'));
console.log('Loot stress: '+removed+' XP objects consolidated, peak '+peak+' objects before boundary; '+count+' assertions passed. Synthetic workload, not measured phone memory.');
