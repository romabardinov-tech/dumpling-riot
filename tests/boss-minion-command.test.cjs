// V77.7: limited recruitment, warning, geometry and cleanup.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
let count=0;const check=x=>{assert.ok(x);count++};
const a=c.indexOf('const enemySquadRoles='),b=c.indexOf('// V72.3 — Boss Intelligence:',a);
new Function('check',c.slice(a,b)+`
const p={x:140,y:0},mk=(type,x,y)=>({type,x,y,hp:100}),b={type:'boss',x:0,y:0,stage:2};
const g=mk('butcher',40,0),l=mk('fork',50,-50),r=mk('pepper',50,50),bad={...mk('butcher',20,0),elite:true},far=mk('fork',800,100),list=[g,l,r,bad,far],see=()=>true;
let m=bossOrderRecruit(b,p,list,see);check(m.length===3&&m[0].e===g&&m[1].e===l&&m[2].e===r);
check(bossOrderRecruit(b,p,list,()=>false).length===0);
check(!bossOrderStep(b,p,list,.01,19,true,see));check(!bossOrderStep(b,p,list,.01,20,false,see));
let q=bossOrderStep(b,p,list,.01,20,true,see);check(q.left===5.8&&q.members.length===3);
check(JSON.stringify(bossOrderSteer(g,p,b,q,40,0,1,0,see))==='[1,0]');
for(let i=0;i<60;i++)q=bossOrderStep(b,p,list,1/60,20,true,see);
check(q.left<5);
const v=bossOrderSteer(l,p,b,q,50,-50,1,0,see);check(Math.hypot(...v)<=1.000001);check(v[1]!==0);
check(JSON.stringify(bossOrderSteer(l,p,b,q,50,-50,1,0,()=>false))==='[1,0]');
l.dead=true;q=bossOrderStep(b,p,list,.1,20,true,see);check(q.members.length===2);
for(let i=0;i<400;i++)bossOrderStep(b,p,list,1/60,20,true,see);check(!b.command);check(!bossOrderStep(b,p,list,.1,20,true,see));
b.stage=3;q=bossOrderStep(b,p,list,.1,20,true,see);check(q&&q.members.length===2);b.dead=true;check(!bossOrderStep(b,p,list,.1,20,true,see)&&!b.command);
for(const flag of ['elite','mutation','rareStrain','champion','pursuer','dimensionMob','cursedGuard','secretGuard','dead'])check(!bossOrderEligible({...g,[flag]:true}));
`)(check);
check(c.includes('bossOrderStep(boss,targets[0],enemies,dt,wave'));check(c.includes('bossOrderSteer(e,tp,boss,command'));check(c.includes('paintBossOrderCue(ctx,e,'));
console.log('Boss minion command: '+count+' assertions passed.');
