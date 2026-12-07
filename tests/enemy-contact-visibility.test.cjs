// V78.3: contact attacks obey the wall/visibility contract and do not spend cooldown on blocked attempts.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const a=c.indexOf('function enemyContactDamage('),b=c.indexOf('function soloStatRound(',a);assert.ok(a>=0&&b>a);
let count=0;const check=x=>{assert.ok(x);count++};
new Function('check',c.slice(c.indexOf('function consumeScarGuard('),c.indexOf('function thawPelmageTarget('))+c.slice(a,b)+`
const state="game",markOrdinary12Contact=()=>{},hostileEmit=()=>{},hostileDirection=()=>0; /* Visual contact pulse lives outside this isolate. */
let horrorTime=10,visible=false,hits=0,total=0;
const mazeCanHit=(ax,ay,bx,by)=>visible,hurtPlayer=(p,d)=>{hits++;total+=d;p.hp-=d};
for(const scale of [1,2,3]){
 const p={x:0,y:0,hp:100,inv:0,dead:false},e={x:30,y:0,damageScale:scale};
 visible=false;const start=hits;enemyContactHit(p,e,20);check(hits===start&&p.contactReady===undefined&&p.hp===100);
 visible=true;enemyContactHit(p,e,20);check(hits===start+1&&Math.abs(p.hp-(100-10.4*scale))<.00001);check(p.contactReady===horrorTime+.68);
 enemyContactHit(p,e,20);check(hits===start+1);
 horrorTime+=1;p.inv=1;enemyContactHit(p,e,20);check(hits===start+1);
 p.inv=0;p.dead=true;enemyContactHit(p,e,20);check(hits===start+1);
 p.dead=false;visible=false;enemyContactHit(p,e,20);check(hits===start+1);
 visible=true;enemyContactHit(p,e,20);check(hits===start+2);
}
`)(check);
console.log('Enemy contact visibility: '+count+' assertions passed.');
