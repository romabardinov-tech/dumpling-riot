'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const c=fs.readFileSync('index.html','utf8');let count=0;
const check=x=>{assert(x);count++};
const section=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert(i>=0&&j>i);return c.slice(i,j)};
new Function('check',section('const elements={','const heroElements=')+section('function hitPresentation(','function impactProfile(')+`
const kinds=['physical','fire','poison','frost','shock','curse'];
const shapes=new Set();
for(const k of kinds)for(const d of [1,9.5,59,60,200])for(const crit of [false,true]){
 const p=hitPresentation(d,k,crit);check(p.element===k&&p.critical===crit);
 check(p.label===(crit?'!':'')+Math.max(1,Math.round(d)));
 check(p.color===(k==='physical'?'#ffd76b':elements[k].color));
 let depth=0,rects=[];const g={save(){depth++},restore(){depth--},fillRect(...a){check(a.every(Number.isFinite));rects.push(a)}};
 paintHitCue(g,p,12);check(depth===0);check((rects.length>0)===(crit||k!=='physical'));
 if(d===1&&!crit)shapes.add(JSON.stringify(rects));
}
check(shapes.size===6);
check(hitPresentation(100,'__proto__',1).element==='physical');
check(hitPresentation(100,'__proto__',1).critical===false);
`)(check);
for(const expected of ['const critical=Math.random()<p.boost.crit','*(critical?2:1)','element,critical,legendaryToken:ascensionToken','rings[rings.length-1].critical=p.critical===true','hitWithElement(e,r.damage*fall,r.owner,r.element,null,r.critical===true)','damageEnemy(e,adjusted+thaw,owner,element,critical)','floatText(e.x,e.y-10,presentation.label,presentation.color)','paintHitCue(g,q,r);g.restore()'])check(c.includes(expected));
console.log('Hit presentation: '+count+' assertions passed; true critical metadata, element shapes and propagation.');
