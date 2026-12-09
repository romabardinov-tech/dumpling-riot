'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||'pacing-input',out=process.argv[3]||'pacing-summary.json';
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
const files=walk(root).filter(f=>f.endsWith('.cpuprofile'));assert.equal(files.length,6,'expected six isolated CPU profiles');
const rows=[];
for(const file of files.sort()){
 const p=JSON.parse(fs.readFileSync(file,'utf8'));
 assert.ok(p.samples?.length&&p.samples.length===p.timeDeltas?.length,'missing sample durations: '+file);
 const nodes=new Map(p.nodes.map(n=>[n.id,n])),totals=new Map(),groups=new Map();
 let allUs=0,jsUs=0,invalidDeltas=0,negativeUs=0;
 for(let i=0;i<p.samples.length;i++){
  const n=nodes.get(p.samples[i]);assert.ok(n,'unknown sample node');
  const us=p.timeDeltas[i];assert.ok(Number.isFinite(us),'non-finite sample duration');
  // Preserve diagnostics for non-monotonic profiler timestamps; never assign negative CPU time.
  if(us<0){invalidDeltas++;negativeUs+=us;continue}
  const f=n.callFrame,name=f.functionName||'(anonymous)',url=f.url||'',key=JSON.stringify([name,url,f.lineNumber+1]);
  const category=name==='(idle)'?'idle':name==='(garbage collector)'?'gc':name==='(program)'?'native/program':url?'script':'unattributed';
  allUs+=us;if(category==='script')jsUs+=us;
  groups.set(category,(groups.get(category)||0)+us);
  const a=totals.get(key)||{name,url,line:f.lineNumber+1,category,selfUs:0,samples:0};a.selfUs+=us;a.samples++;totals.set(key,a);
 }
 assert.ok(allUs>0&&jsUs>0,'empty weighted profile');
 const top=[...totals.values()].sort((a,b)=>b.selfUs-a.selfUs);
 const row={file:path.relative(root,file),durationMs:allUs/1000,samples:p.samples.length,invalidDeltas,negativeUs,groups:Object.fromEntries([...groups].map(([k,v])=>[k,{ms:v/1000,percent:100*v/allUs}])),topScriptSelf:top.filter(x=>x.category==='script').slice(0,20).map(x=>({...x,selfMs:x.selfUs/1000,percentOfScript:100*x.selfUs/jsUs})),topAll:top.slice(0,10)};
 rows.push(row);
 console.log(JSON.stringify({file:row.file,invalidDeltas:row.invalidDeltas,negativeUs:row.negativeUs,groups:row.groups,topScriptSelf:row.topScriptSelf.slice(0,10)}));
}
fs.writeFileSync(out,JSON.stringify({sourceRun:48360535423,metric:'sampled exclusive CPU time, not wall-clock frame time or GPU attribution',rows},null,2));
