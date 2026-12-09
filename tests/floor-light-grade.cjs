'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('const arenaLightingProfiles='),end=html.indexOf('const arenaLightSprites=',start);
const a=html.indexOf('function floorGradePlan('),b=html.indexOf('function paintActorContact(',a);
assert(start>=0&&end>start&&a>=0&&b>a);
let operations=[];
const ctx=vm.createContext({lightSprite:(key,shade,dark)=>({key,shade,dark})});
vm.runInContext(html.slice(start,end)+'function lightingProfile(id){return arenaLightingProfiles[id]||arenaLightingProfiles.kitchen}'+html.slice(a,b)+'this.plan=floorGradePlan;this.paint=paintFloorVignette;',ctx);
const maps=['kitchen','basement','foodcourt','slaughter','cemetery','forest'],views=[{x:0,y:0,w:480,h:270},{x:720,y:405,w:480,h:480},{x:-220,y:-160,w:480,h:270}];
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
for(const id of maps)for(const v of views)for(const rift of [false,true]){
 for(const focus of [null,{x:NaN,y:Infinity},{x:v.x+v.w/2,y:v.y+v.h/2},{x:v.x-1000,y:v.y},{x:v.x+1000,y:v.y},{x:v.x,y:v.y-1000},{x:v.x,y:v.y+1000},{x:v.x-25,y:v.y+50}]){
  const q=ctx.plan(id,v,focus,rift);
  check(q.alpha===(rift?.24:.46));check(!rift||q.shade==='#181522');check(q.strips.length<=4);
  let area=0;
  for(const [x,y,w,h] of q.strips){check([x,y,w,h].every(Number.isFinite));check(w>0&&h>0);check(x>=v.x&&y>=v.y&&x+w<=v.x+v.w&&y+h<=v.y+v.h);area+=w*h}
  const intersection=Math.max(0,Math.min(v.x+v.w,q.left+2*q.r)-Math.max(v.x,q.left))*Math.max(0,Math.min(v.y+v.h,q.top+2*q.r)-Math.max(v.y,q.top));
  check(area+intersection===v.w*v.h,'coverage gap or double shade');
  for(let i=0;i<q.strips.length;i++)for(let j=i+1;j<q.strips.length;j++){
   const [x,y,w,h]=q.strips[i],[xx,yy,ww,hh]=q.strips[j];
   check(Math.min(x+w,xx+ww)<=Math.max(x,xx)||Math.min(y+h,yy+hh)<=Math.max(y,yy),'overlapping strips');
  }
 }
}
const g={};for(const k of ['save','restore','beginPath','rect','clip','fillRect','drawImage'])g[k]=(...args)=>operations.push([k,...args]);
ctx.paint(g,'forest',views[0],null,false,true);check(operations.length===0);
ctx.paint(g,'forest',views[0],{x:-900,y:-900},true,true);
check(operations[0][0]==='save');check(operations[2][0]==='rect');check(operations[3][0]==='clip');check(operations.at(-1)[0]==='restore');
check(operations.find(o=>o[0]==='drawImage')[1].key==='rift:shade');
check(html.includes("paintFloorVignette(ctx,m.id,view,soloRun&&state!=='death'?player:null,horrorFx,!!dimension)"));
console.log('Floor lighting: '+count+' assertions passed; camera clipping, non-overlapping grade, six maps, portal palette and effects-off. Visual acceptance requires screenshots.');
