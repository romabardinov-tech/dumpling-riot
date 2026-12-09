'use strict';
// Controlled live-loop soak, not a balance test or a physical-device benchmark.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),profile=process.argv[2]||'desktop';
const profiles={desktop:{width:1366,height:768,mobile:false,dpr:1},phone:{width:390,height:844,mobile:true,dpr:2}};
const p=profiles[profile];assert.ok(p,'unknown profile');
const mode=process.env.SOAK_MODE||'coverage';
assert.ok(['coverage','pacing','trace'].includes(mode),'unknown soak mode');
const focused=mode!=='coverage',traced=mode==='trace';
const out=path.join(root,'browser-results',focused?'combat-pacing-'+profile+'-'+mode:'live-soak-'+profile);fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/dumpling-riot\//,'/');
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(400);res.end()}
});
// Pairwise coverage: every main world, portal milestone and hero; not the full cross product.
const coverageScenes=[
 {map:'kitchen',round:3,hero:'scar',portal:false,durationMs:30000},
 {map:'basement',round:12,hero:'vesa',portal:false,durationMs:30000},
 {map:'foodcourt',round:99,hero:'scar',portal:false,durationMs:45000},
 {map:'slaughter',round:22,hero:'nyx',portal:false,durationMs:30000},
 {map:'cemetery',round:17,hero:'pelmage',portal:false,durationMs:30000},
 {map:'forest',round:32,hero:'assassin',portal:false,durationMs:30000},
 {map:'kitchen',round:25,hero:'golem',portal:true,durationMs:30000},
 {map:'kitchen',round:50,hero:'warden',portal:true,durationMs:30000},
 {map:'kitchen',round:75,hero:'revenant',portal:true,durationMs:30000},
 {map:'kitchen',round:100,hero:'scar',portal:true,durationMs:45000}
];
const targetScenes=coverageScenes.filter(s=>s.map==='foodcourt'||s.map==='slaughter'||s.round===100);
const scenes=focused?Array.from({length:traced?1:3},(_,i)=>targetScenes.map(s=>({...s,repeat:i+1,seed:8129+s.round}))).flat():coverageScenes;
const rows=[];
const report=()=>fs.writeFileSync(path.join(out,'soak.json'),JSON.stringify({profile,mode,dpr:p.dpr,deviceBenchmark:false,pairwiseWorldHeroCoverage:!focused,normalSpawner:true,invulnerableTestHero:true,seeded:focused,traceOverhead:traced,rows},null,2));
async function startTrace(context,page,stem){
 const cdp=await context.newCDPSession(page);
 await cdp.send('Profiler.enable');
 await cdp.send('Profiler.setSamplingInterval',{interval:1000});
 await cdp.send('Profiler.start');
 await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,toplevel,v8,cc,gpu',transferMode:'ReturnAsStream'});
 return async()=>{
  try{
   const cpu=await cdp.send('Profiler.stop');
   fs.writeFileSync(path.join(out,stem+'.cpuprofile'),JSON.stringify(cpu.profile));
  }finally{
   const completed=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve));
   await cdp.send('Tracing.end');
   const {stream}=await completed;assert.ok(stream,'missing Chromium trace stream');
   const fd=fs.openSync(path.join(out,stem+'.trace.json'),'w');
   try{
    while(true){
     const chunk=await cdp.send('IO.read',{handle:stream,size:1048576});
     fs.writeSync(fd,Buffer.from(chunk.data||'',chunk.base64Encoded?'base64':'utf8'));
     if(chunk.eof)break;
    }
   }finally{fs.closeSync(fd);await cdp.send('IO.close',{handle:stream})}
   await cdp.detach();
  }
 };
}
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const scene of scenes){
   const context=await browser.newContext({viewport:{width:p.width,height:p.height},isMobile:p.mobile,hasTouch:p.mobile,deviceScaleFactor:p.dpr});
   const page=await context.newPage(),errors=[],assetErrors=[];
   const stem=scene.map+'-wave-'+scene.round+'-'+scene.hero+(focused?'-repeat-'+scene.repeat:'');
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.evaluate(({map,round,portal,hero,seed})=>{
     if(Number.isInteger(seed)){let rng=seed;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)}
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar=hero;selectedMap=map;selectedModifier='classic';selectedContract='normal';
     // Unlock only inside this fresh isolated test context; never modify a player save.
     if(hero==='warden')meta.campaignWins=Math.max(1,meta.campaignWins);
     if(hero==='revenant'&&!journal.includes('boss:13'))journal.push('boss:13');
     startGame();if(state!=='game'||player.charId!==hero)throw Error('requested test hero did not start: '+hero);
     wave=round;soloRun.cleared=round-1;
     if(portal){soloRun.cleared=round;waveState='clear';if(!offerDimension()||!enterDimension())throw Error('portal entry failed')}
     else beginWave();
     // Avoid early death so the live loop can be observed; enemy rules remain intact.
     player.inv=3600;updateHud();render();
     if(Number(document.getElementById('waveTxt').textContent)!==round)throw Error('wrong initial wave HUD');
    },scene);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    const stopTrace=traced?await startTrace(context,page,stem):null;
    let data;
    try{data=await page.evaluate(async({durationMs})=>{
     const originalUpdate=update,originalRender=render,updates=[],renders=[],intervals=[],snapshots=[];
     let simSeconds=0,activeUpdates=0,activeRenders=0,previous=0,lastSnapshot=-1,previousState='',stateChanges=0;
     const counts=()=>({state,wave,hero:player.charId,portal:!!dimension,spawned:dimension?.spawned??spawned,enemies:enemies.filter(e=>!e.dead).length,projectiles:projectiles.length,hazards:hazards.length,particles:particles.length,texts:texts.length,marks:impactMarks.length,ghosts:dashGhosts.length,death:deathSprites.length,drops:drops.length,riftPoses:riftPoseCache.size,lights:arenaLightSprites.size,glows:fxGlowCache.size,heroX:player.x,heroY:player.y,heroHP:player.hp});
     const peak={enemies:0,projectiles:0,hazards:0,particles:0,drops:0};
     function check(q){
      if(!Number.isFinite(q.heroX)||!Number.isFinite(q.heroY)||!Number.isFinite(q.heroHP))throw Error('non-finite hero state');
      for(const [k,cap] of Object.entries({particles:COMBAT_FX.particles,texts:COMBAT_FX.texts,marks:COMBAT_FX.marks,ghosts:COMBAT_FX.ghosts,death:COMBAT_FX.death,riftPoses:144,lights:18,glows:16}))if(q[k]>cap)throw Error(k+' exceeded cap: '+q[k]);
      for(const k of Object.keys(peak))peak[k]=Math.max(peak[k],q[k]);
     }
     update=function(dt){const active=state==='game',start=performance.now();try{return originalUpdate(dt)}finally{if(active){activeUpdates++;simSeconds+=dt;updates.push(performance.now()-start)}}};
     render=function(){const active=state==='game',start=performance.now();try{return originalRender()}finally{if(active){activeRenders++;renders.push(performance.now()-start)}}};
     const first=counts(),started=performance.now(),next=()=>new Promise(r=>requestAnimationFrame(r));
     try{
      while(performance.now()-started<durationMs){
       const stamp=await next(),elapsed=(performance.now()-started)/1000;
       if(previous&&state==='game'&&previousState==='game')intervals.push(stamp-previous);
       if(previousState&&state!==previousState)stateChanges++;
       previous=stamp;previousState=state;
       if(state==='levelup'){document.querySelector('#upgradeChoices button, #upgradeChoices .upgradeChoice, #upgradeChoices > *')?.click()}
       else if(state==='merchant')leaveMerchant();
       else if(state==='encounter')leaveEncounter();
       else if(state==='pause')togglePause();
       else if(state==='game'){
        const t=Math.floor(elapsed/4)%4,a=t*Math.PI/2;
        touchInput.moveX=Math.cos(a);touchInput.moveY=Math.sin(a);
        const e=nearestEnemy(player);
        if(e){const dx=e.x-player.x,dy=e.y-player.y,n=Math.max(1,Math.hypot(dx,dy));touchInput.aimX=dx/n;touchInput.aimY=dy/n;touchInput.aimActive=true;touchInput.attack=true}
        else touchInput.attack=false;
       }
       if(Math.floor(elapsed/5)!==lastSnapshot){lastSnapshot=Math.floor(elapsed/5);const q=counts();check(q);snapshots.push({elapsed,simSeconds,...q})}
       if(state==='death'||state==='gameover')throw Error('controlled survivor died unexpectedly');
      }
     }finally{update=originalUpdate;render=originalRender;clearLocalInput()}
     const last=counts();check(last);
     const summary=a=>{const s=[...a].sort((a,b)=>a-b),at=f=>s[Math.max(0,Math.ceil(s.length*f)-1)]??null;return {n:s.length,p50:at(.5),p95:at(.95),p99:at(.99),max:s.at(-1)??null,over25ms:s.filter(v=>v>25).length}};
     return {first,last,activeUpdates,activeRenders,simSeconds,elapsedSeconds:(performance.now()-started)/1000,stateChanges,peak,updateMs:summary(updates),renderMs:summary(renders),rafMs:summary(intervals),snapshots};
    },scene)}finally{if(stopTrace)await stopTrace()}
    assert.ok(data.simSeconds>=15&&data.activeUpdates>=900&&data.activeRenders>=120,'live simulation did not sustain sufficient activity');
    assert.equal(data.first.hero,scene.hero,'incorrect hero in live-loop evidence');
    assert.ok(data.peak.enemies>0,'no combat population observed');
    assert.ok(data.rafMs.n>=120&&Number.isFinite(data.rafMs.p99),'missing frame evidence');
    await page.screenshot({path:path.join(out,stem+'.png')});
    // Exercise actual pause/resume and menu teardown after live simulation.
    if(focused)await page.waitForFunction(()=>{
     if(state==='levelup')document.querySelector('#upgradeChoices button, #upgradeChoices .upgradeChoice, #upgradeChoices > *')?.click();
     else if(state==='merchant')leaveMerchant();
     else if(state==='encounter')leaveEncounter();
     else if(state==='pause')togglePause();
     return state==='game';
    },null,{timeout:10000});
    let pauseChecked=false;
    if(await page.evaluate(()=>state==='game')){
     await page.evaluate(()=>togglePause());assert.equal(await page.evaluate(()=>state),'pause');
     const a=await page.evaluate(()=>horrorTime);await page.waitForTimeout(1000);
     assert.equal(await page.evaluate(()=>horrorTime),a,'simulation advanced during solo pause');
     await page.evaluate(()=>togglePause());assert.equal(await page.evaluate(()=>state),'game');pauseChecked=true;
    }
    if(focused)assert.ok(pauseChecked,'pause coverage missing');
    await page.evaluate(()=>goMenu());
    assert.equal(await page.evaluate(()=>state),'menu');assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
    rows.push({scene,...data,pauseChecked,errors,assetErrors});report();console.log(JSON.stringify(rows.at(-1)));
   }catch(e){rows.push({scene,error:String(e),errors,assetErrors});report();await page.screenshot({path:path.join(out,stem+'-failure.png')}).catch(()=>{});throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,scenes.length,'incomplete live coverage');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
