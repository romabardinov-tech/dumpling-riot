// V76.5: actual checkpoint validator and shortcut/dimension transfer helpers.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const section=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return c.slice(i,j)};
let count=0;const check=x=>{assert.ok(x);count++};
new Function('check',section('function validCheckpoint(','function readCheckpoint(')+`
const CAMPAIGN_MAPS=['kitchen','forest'],chars=[{id:'warden'}],runContracts=[{id:'normal'}],encounterRooms=[{id:'mirror'}],runArtifacts=[{id:'wardLantern'}],arena={l:52,r:2508,t:58,b:1382};
const q={v:1,wave:6,map:'kitchen',weapon:1,score:40,combo:1,fear:30,relic:false,run:{hero:'warden',startMap:'kitchen',campaign:null,contract:'normal',cleared:5,earned:10,kills:20,closed:false,coins:20,coinsEarned:30,coinsSpent:10,purchases:1,lastShop:3,pact:null,lastEncounter:0,seenRooms:[],roomChoices:0,nextRoomEffect:null,hiddenSummoned:[],hiddenDefeated:[],nextHidden:null,stationUses:0},player:{x:500,y:500,aim:0,hp:110,maxhp:170,xp:40,next:100,lvl:2,speed:86,fire:0,dash:0,bomb:3,inv:0,boost:{dmg:1.3,rate:1.25,move:1,crit:.14},heroUpgrades:[],artifacts:['wardLantern'],evolved:[false,false,false,false],weaponLevels:[1,1,1,1],weaponCharge:[1,1,1,1],shivCharge:1},drops:[{x:600,y:600,type:'xp',value:3734,life:1,pulse:0,magnetTarget:1}]};
check(validCheckpoint(q));q.shortcuts=[{map:'kitchen',id:0,hp:0},{map:'kitchen',id:1,hp:0},{map:'kitchen',id:2,hp:42.5}];check(validCheckpoint(q));check(JSON.stringify(parseCheckpoint(JSON.stringify(q)))===JSON.stringify(q));
for(const bad of [null,{},[{map:'forest',id:0,hp:0}],[{map:'kitchen',id:3,hp:0}],[{map:'kitchen',id:0,hp:-1}],[{map:'kitchen',id:0,hp:101}],[{map:'kitchen',id:1,hp:1}],[{map:'kitchen',id:0,hp:0,extra:1}],[{map:'kitchen',id:0,hp:0},{map:'kitchen',id:0,hp:20}]])check(!validCheckpoint({...q,shortcuts:bad}));
check(parseCheckpoint('{broken')===null);check(parseCheckpoint(JSON.stringify({...q,player:{...q.player,hp:0}}))===null);check(q.drops[0].value===3734);
`)(check);
new Function('check',section('const mazeCols=','// V75.51 — Corridor Hunters')+section('const shortcutSites=','function openShortcut(')+`
let terrainCache=null;
const getTerrain=id=>useMaze(id);
for(const map of Object.keys(shortcutSites)){
 resetShortcuts();useMaze(map);const q=shortcutList(map);q[2].hp=42.5;shortcutOpenGeometry(map,q[0]);shortcutOpenGeometry(map,q[1]);const expected=Array.from(mazeFloor),snapshot=JSON.parse(JSON.stringify(snapshotShortcuts()));check(snapshot.length===3);resetShortcuts();useMaze(map);check(shortcutList(map).every(p=>!p.open&&p.hp===p.maxhp));restoreShortcuts(snapshot);useMaze(map);check(mazeFloor.every((v,i)=>v===expected[i]));check(shortcutList(map)[0].open&&shortcutList(map)[1].open&&shortcutList(map)[2].hp===42.5);check(JSON.stringify(snapshotShortcuts())===JSON.stringify(snapshot));resetShortcuts();
}
`)(check);
new Function('check',section('function returnDimensionLoot(','function leaveDimension(')+`
const original={type:'xp',x:100,y:100,life:1,value:20},main=[original],room=[{type:'xp',life:1,value:34.7,magnetTarget:1},{type:'artifact',life:1,artifact:'fang'},{type:'magnet',life:1},{type:'heal',life:0,value:20},{type:'bomb',life:4}];let fixed=0;
check(returnDimensionLoot(main,room,{x:500,y:500},(q,r)=>{check(r===4&&Math.hypot(q.x-500,q.y-500)<=44);fixed++})===4);check(main.length===5&&main[0]===original&&fixed===4);check(main[1].value===34.7&&!main[1].magnetTarget&&room[0].magnetTarget===1);check(main[2].artifact==='fang'&&main[3].type==='magnet'&&main[4].type==='bomb'&&main[4].life===4);check(returnDimensionLoot(main,[],{x:0,y:0},()=>{})===0);
`)(check);
check(c.includes('shortcuts:snapshotShortcuts()'));check(c.includes('restoreShortcuts(checkpoint.shortcuts)'));check(c.includes('returnDimensionLoot(d.mainDrops,drops,player,mazeFix);drops=d.mainDrops'));
console.log('Save recovery: '+count+' assertions passed; old saves, corrupt state, six shortcut geometries and dimension loot transfer. No browser storage failure injection.');
