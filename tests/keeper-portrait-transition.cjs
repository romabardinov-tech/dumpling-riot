'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j)}
let samples=0;
for(const world of [25,50,75,100])for(const phase of [2,3])for(const scenario of ['still-ready','target-late','source-missing']){
 const old=world+'-2-'+(phase-1),key=world+'-2-'+phase;
 const e={r:23,dimensionMob:{variant:2,guardian:true,phase:phase-1,mark:0}};
 const trace={shown:old,stage:phase-1},frames=[],assets=new Set();
 const portraits=Object.fromEntries([old,key].map(k=>[k,{atlas:k+':atlas',still:k+':still'}]));
 if(scenario!=='source-missing')assets.add(old+':still');
 if(scenario!=='target-late')assets.add(key+':still');
 const c=vm.createContext({horrorTime:10,dimension:{spec:{kind:'portal'}},
  portalPortraits:portraits,portalPaintingTrails:new Map([[e,trace]]),
  portalPortraitPose:()=>({face:1,shift:0}),dimensionalPortraitEcho:()=>{},
  portalPaintingLoad:url=>url,portalPaintingReady:url=>assets.has(url),
  portalPortraitFrame:(g,k)=>{frames.push(k);return assets.has(k+':atlas')||assets.has(k+':still')}});
 vm.runInContext(section('function portraitRamp(','function portraitPartMotion(')+section('function paintPortalPortrait(','function portalPortraitCorpse(')+'this.paint=paintPortalPortrait;',c);
 const g={globalAlpha:1,save(){},restore(){}};e.dimensionMob.phase=phase;
 const paint=t=>{c.horrorTime=t;frames.length=0;g.globalAlpha=1;c.paint(g,e,null,false,key);return frames.slice()};
 const first=paint(10);
 if(scenario==='still-ready'){assert.deepEqual(first,[old]);assert.equal(trace.phaseFrom,old);}
 else {assert.equal(first.at(-1),key);assert.equal(trace.phaseFrom,null);}
 assets.add(key+':atlas');assets.add(old+':atlas');
 const mid=paint(10+.65*.39);
 if(scenario==='still-ready')assert.deepEqual(mid,[old,key]);
 else assert.deepEqual(mid,[key],'old form must not reappear after fallback');
 assert.deepEqual(paint(10.66),[key]);assert.equal(trace.phaseFrom,null);samples+=3;
}
console.log('Keeper portrait transition: '+samples+' checkpoints across 4 worlds, both upgrades and 3 loading scenarios.');
