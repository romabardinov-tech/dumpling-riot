'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function regularDimensionTagFits('),end=html.indexOf('function serviceSideFixture(',start);
assert(start>=0&&end>start,'missing tag code');
let texts=[],rects=[];
const c=vm.createContext({L:(a,b)=>a,mirrorReadableNames:null,
 drawPixelText:(...a)=>texts.push(a),dxRect:(g,...a)=>rects.push(a)});
vm.runInContext(html.slice(start,end)+';this.fits=regularDimensionTagFits;this.paint=drawDimensionTag;',c);
const g={font:'original',measureText(name){assert.equal(this.font,'bold 7px ui-monospace,monospace');return {width:name.length*4.2}}};
let count=0;
const check=(actual,expected)=>{assert.deepEqual(actual,expected);count++};
for(const view of [{x:300,y:200,w:480,h:270},{x:300,y:200,w:480,h:740}]){
 const actor=(x,y,guardian=false,phase=1)=>({x,y,hp:40,maxhp:100,hit:1,dimensionMob:{guardian,phase,name:['Ash Wraith','Пепельный призрак'],color:'#eaa777'}});
 const inside=actor(view.x+120,view.y+100);
 const fixtures=[
 [inside,true],[actor(view.x+14,view.y+100),false],
 [actor(view.x+view.w-14,view.y+100),false],
 [actor(view.x+120,view.y+25),false],
 [actor(view.x+120,view.y+view.h+45),false]];
 for(const [e,expected] of fixtures){
  check(c.fits(g,e,e.dimensionMob.name[0],view,false),expected);
  check(g.font,'original');
  const before=JSON.stringify(e);texts=[];rects=[];c.paint(g,e,view);
  check(texts.length,expected?1:0);
  check(rects.length,2);check(rects[0][3],28);
  check(rects[1][3],26*.4);check(JSON.stringify(e),before);
 }
 for(let phase=1;phase<=3;phase++){
  const keeper=actor(view.x+10,view.y+20,true,phase);
  texts=[];rects=[];c.paint(g,keeper,view);
  check(texts.map(a=>a[0]),['Ash Wraith','I'.repeat(phase)]);
  check(rects[0][3],42);
 }
 c.mirrorReadableNames=new Set([inside]);texts=[];rects=[];c.paint(g,inside,view);
 check(texts.length,1);check(rects.length,3);
 c.mirrorReadableNames=new Set();texts=[];rects=[];c.paint(g,inside,view);
 check(texts.length,0);check(rects[0][3],17);
 c.mirrorReadableNames=null;
 check(c.fits(g,inside,'Очень длинное имя',view,true),true);
 check(c.fits(g,actor(view.x+40,view.y+100),'Очень длинное имя',view,true),false);
}
assert(html.includes('drawDimensionTag(ctx,e,view)'));
assert(html.includes('else drawEnemy(a,commander,view)'));
console.log('Portal tag bounds: '+count+' assertions across portrait/landscape, clipping, health and keeper phases.');
