// V77.3 — secondary weapon effects cannot chain through labyrinth walls.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const sec=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return c.slice(i,j)};
let count=0;const check=x=>{assert.ok(x);count++};
new Function('check',sec('function chainTarget(','const runArtifacts=')+sec('const legendaryPaths=','function eliteWave(')+`
const t={x:0,y:0,type:'boss'},blocked={x:10,y:0},visible={x:20,y:0},far={x:200,y:0},others=[t,blocked,visible,far];
const sight=(ax,ay,bx,by)=>bx>=20;
check(chainTarget(t,others)===blocked);check(chainTarget(t,others,sight)===visible);check(chainTarget(t,others,()=>false)===null);
for(const slot of [1,3]){
 const p={hp:50,maxhp:100,weaponLevels:[8,8,8,8],evolved:[true,true,true,true],artifacts:legendaryPaths[slot].items,legendarySlot:slot};
 let hit=[];const emit=(k,e)=>{if(k==='damage')hit.push(e)};
 check(legendaryImpact(p,legendaryToken(p,slot,true),t,1000,others,0,emit,sight));check(hit.length===1&&hit[0]===visible);
 hit=[];check(!legendaryImpact(p,legendaryToken(p,slot,true),t,1000,others,2,emit,()=>false));check(hit.length===0);
}
`)(check);
check(c.includes('chainTarget(e,enemies,mazeCanHit)'));check(c.includes('},mazeCanHit);'));
console.log('Secondary attack sight: '+count+' assertions passed.');
