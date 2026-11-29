const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const api=vm.runInNewContext(html.slice(html.indexOf('// V75.62 — Monster Ecosystem'),html.indexOf('let monsterEcosystem=null;'))+'\n;({ecosystemProfiles,ecosystemEligible,ecosystemPair,ecosystemStep,ecosystemSteer})');
const player={x:0,y:0},see=()=>true,blocked=()=>false;
function make(spec){return [{type:spec.guard,x:80,y:0,hp:90,maxhp:100},{type:spec.ward,x:110,y:0,hp:40,maxhp:100}]}
for(const [map,spec] of Object.entries(api.ecosystemProfiles)){
 test(map+' rescue completes only once after telegraph',()=>{const list=make(spec),pair=api.ecosystemPair(list,player,spec,see);assert.equal(pair.ward,list[1]);for(let j=0;j<10;j++)assert.equal(api.ecosystemStep(pair,player,.1,see),'active');assert.equal(api.ecosystemStep(pair,player,.1,see),'done');assert.ok(Math.abs(list[1].hp-(40+100*spec.heal))<1e-8);assert.equal(api.ecosystemPair(list,player,spec,see),null)});
 test(map+' interrupts and respects walls and speed',()=>{const list=make(spec),pair=api.ecosystemPair(list,player,spec,see);assert.equal(api.ecosystemPair(list,player,spec,blocked),null);const v=api.ecosystemSteer(list[1],player,110,0,-2,0,pair,see);assert.ok(v[0]>0&&Math.hypot(...v)<=2);assert.equal(api.ecosystemSteer(list[1],player,110,0,-2,0,pair,blocked)[0],-2);list[0].hitT=.1;assert.equal(api.ecosystemStep(pair,player,.1,see),'cancel');assert.equal(list[1].hp,40);list[0].hitT=0;assert.equal(api.ecosystemStep(pair,player,.1,blocked),'cancel');list[0].elite='x';assert.equal(api.ecosystemPair(list,player,spec,see),null)});
}
test('runtime integration anchors exist once',()=>{for(const s of ['const ecosystem=tickMonsterEcosystem(dt,targets[0]);','paintEcosystemCue(ctx,e);','resetMonsterEcosystem();resetNightmareWeather();'])assert.equal(html.split(s).length,2)});
