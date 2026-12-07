// V77.0: build-aware late boss scaling and maze-aware attack placement.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const section=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return c.slice(i,j)};
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
new Function('check',section('function soloWaveCount(','function soloRelic(')+`
const normal={boost:{dmg:1,rate:1,crit:0},weaponLevels:[1,1,1,1]},strong={boost:{dmg:4,rate:1.8,crit:.5},weaponLevels:[8,1,1,1]},extreme={boost:{dmg:100,rate:100,crit:1}};
for(let w=1;w<=100;w++){check(lateSoloBossFactor([normal],w)===1);check(lateSoloBossFactor([strong],w)>=1&&lateSoloBossFactor([strong],w)<=1.65);check(lateSoloBossFactor([strong],w+1)>=lateSoloBossFactor([strong],w));check(lateSoloBossFactor([extreme],w)<=1.65);check(lateSoloBossFactor([],w)===1);if(w<=10)check(lateSoloBossFactor([extreme],w)===1)}
check(lateSoloBossFactor([strong],25)>1.2);check(lateSoloBossFactor([extreme],25)===1.65);check(lateSoloBossFactor([{...extreme,dead:true},normal],100)===1);check(bossBuildFactor([extreme])===1.55);
`)(check);
new Function('check',section('const mazeCols=','// V75.51 — Corridor Hunters')+section('function mazeAttackOrigin(','function attackFor(')+`
let selectedMap='kitchen',dimension=null;
for(const map of Object.keys(mazeLayouts)){selectedMap=map;useMaze(map);const nodes=mazeNodes.slice();let blocked=0;for(let i=0;i<Math.min(150,nodes.length);i++){const a=mazeCenter(nodes[i]),b=mazeCenter(nodes[(i*37+99)%nodes.length]);const q=mazeAttackOrigin(a.x,a.y,b.x,b.y);check(mazePoint(q.x,q.y,0),map+' point');check(mazeLine(a.x,a.y,q.x,q.y,0),map+' sight');if(mazeLine(a.x,a.y,b.x,b.y,0))check(q.x===b.x&&q.y===b.y);else {blocked++;check(q.x!==b.x||q.y!==b.y)}}check(blocked>0,map+' walls')}
`)(check);
new Function('check',section('function bombFor(','function tryReviveFor(')+`
let state='game',hits=[],rings=[],shake=0;const player={x:0,y:0,bomb:2,boost:{dmg:1}},p2={x:0,y:0},enemies=[{x:20,y:0,r:10,hp:100},{x:-20,y:0,r:10,hp:100},{x:200,y:0,r:10,hp:100},{x:10,y:0,dead:true}];const initAudio=()=>{},sfx=()=>{},ring=(x,y)=>rings.push({x,y}),spawnParticles=()=>{},bloodBurst=()=>{},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mazeCanHit=(ax,ay,bx)=>bx>=0,damageEnemy=(e,d,owner)=>{e.hp-=d;hits.push(owner)},mazeLimitActor=(e,ox,oy)=>{e.x=Math.min(e.x,30)},toast=()=>{},L=(a,b)=>a;
bombFor(player);check(player.bomb===1&&hits.length===1&&hits[0]==='p1');check(enemies[0].hp<100&&enemies[0].x===30);check(enemies[1].hp===100&&enemies[1].x===-20&&enemies[2].hp===100);check(rings.filter(r=>r.damage).length===2);
`)(check);
check(c.includes('lateSoloBossFactor(alivePlayers(),w):1'));check(c.includes('const q=mazeAttackOrigin(p.x,p.y,x,y)'));check(c.includes('mazeLimitActor(p,ox,oy,10,false);addDashGhosts(p,ox,oy);p.inv=Math.max(p.inv,.24)'));
console.log('Combat balance: '+count+' assertions passed; boss build curve, maze attack origins, bomb wall and attribution. No human combat timing.');
