// V77.5: observed player movement, hysteresis, neutral fallback and bounded tuning.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
let count=0;const check=x=>{assert.ok(x);count++};
const a=c.indexOf('function adaptiveBossEnabled('),b=c.indexOf('function bossComboTick(',a);
new Function('check',c.slice(a,b)+`
const make=(w=25)=>({type:'boss',armorWave:w,x:0,y:0});
const run=(e,fn,seconds=3,vis=true,enabled=true)=>{for(let i=0;i<seconds*60;i++)adaptiveBossObserve(e,fn(i/60),1/60,vis,enabled);return adaptiveBossTactics(e,enabled,vis)};
for(const w of [15,25,50,75,100]){
 let e=make(w),q=run(e,()=>({x:210,y:0}));check(q.mode==='kite'&&q.dash===.84&&q.area===1);
 e=make(w);q=run(e,()=>({x:45,y:0}));check(q.mode==='close'&&q.area===.82&&q.dash===1.12);
 for(const s of [-1,1]){e=make(w);q=run(e,t=>({x:125*Math.cos(t*s),y:125*Math.sin(t*s)}));check(q.mode==='strafe'&&q.lead===s*.14&&q.volley===.90);
 check(adaptiveBossTactics(e,true,false).lead===0);run(e,()=>({x:1000,y:0}),2,false);check(e.adaptive.mode==='hunt'&&e.adaptive.x===null);
 q=run(e,()=>({x:45,y:0}));check(q.mode==='close');}
 e=make(w);q=run(e,()=>({x:210,y:0}),1);check(q.mode==='hunt');
 e=make(w);run(e,()=>({x:210,y:0}));q=run(e,()=>({x:45,y:0}),.1);check(q.mode==='kite');q=run(e,()=>({x:45,y:0}));check(q.mode==='close');
 q=run(e,()=>({x:45,y:0}),1,true,false);check(q.mode==='hunt'&&!e.adaptive);
}
for(let w=1;w<15;w++){const e=make(w);check(run(e,()=>({x:210,y:0})).mode==='hunt'&&!e.adaptive)}
check(run({...make(),type:'fork'},()=>({x:210,y:0})).mode==='hunt');
`)(check);
check(c.includes('adaptiveBossObserve(e,tp,dt,observed,encounters)'));check(c.includes('mazeCanHit(e.x,e.y,tp.x,tp.y)'));check(c.includes('e.volley.angle+=tactic.lead'));check(c.includes('left:.48}'));check(c.includes('left:timing.windup'));
console.log('Adaptive boss AI: '+count+' assertions passed.');
