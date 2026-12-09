'use strict';
// Visual evidence only: controlled scenes, not a full playthrough or an art-quality score.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),profile=process.argv[2]||'desktop';
const profiles={desktop:{width:1366,height:768,mobile:false},phone:{width:390,height:844,mobile:true}};
const p=profiles[profile];assert.ok(p,'unknown profile');
const stress=process.argv.includes('--stress'),diagnose=process.argv.includes('--diagnose');
assert.ok(!diagnose||stress,'--diagnose requires --stress');
const out=path.join(root,'browser-results','visual-'+profile+(stress?'-stress':'')+(diagnose?'-diagnose':''));fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/dumpling-riot\//,'/');
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(400);res.end()}
});
const allScenes=[...['kitchen','basement','foodcourt','slaughter','cemetery','forest'].map(map=>({name:map,map,round:0})),...[25,50,75,100].map(round=>({name:'portal-'+round,map:'kitchen',round}))];
const scenes=diagnose?allScenes.filter(q=>['basement','foodcourt'].includes(q.map)):allScenes;
const rows=[];let lifecycle=null;
const report=()=>fs.writeFileSync(path.join(out,'visual-audit.json'),JSON.stringify({profile,controlledScene:true,deviceBenchmark:false,stress,diagnose,rows,lifecycle},null,2));
// Same page/context: exercise run teardown, portal teardown and retained JS heap.
async function auditLifecycle(browser,url){
 const context=await browser.newContext({viewport:{width:p.width,height:p.height},isMobile:p.mobile,hasTouch:p.mobile,deviceScaleFactor:p.mobile?2:1});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const cdp=await context.newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
  await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const snapshots=[];
  const measure=async(label)=>{
   await page.waitForLoadState('networkidle',{timeout:30000});
   await cdp.send('HeapProfiler.collectGarbage');
   const heap=await cdp.send('Runtime.getHeapUsage'),dom=await cdp.send('Memory.getDOMCounters');
   const objects=await page.evaluate(()=>({state,terrain:!!terrainCache,dimension:!!dimension,gate:!!dimensionGate,run:!!soloRun,boss:!!boss,enemies:enemies.length,projectiles:projectiles.length,particles:particles.length,rings:rings.length,texts:texts.length,drops:drops.length,blood:blood.length,hazards:hazards.length,riftPoses:riftPoseCache.size,lights:arenaLightSprites.size,glows:fxGlowCache.size}));
   assert.equal(objects.state,'menu');
   for(const k of ['terrain','dimension','gate','run','boss'])assert.equal(objects[k],false,'retained '+k+' after menu');
   for(const k of ['enemies','projectiles','particles','rings','texts','drops','blood','hazards'])assert.equal(objects[k],0,'retained '+k+' after menu');
   assert.ok(objects.riftPoses<=144&&objects.lights<=18&&objects.glows<=16,'render cache exceeded existing limits');
   const row={label,heapUsedBytes:heap.usedSize,heapTotalBytes:heap.totalSize,dom,objects};snapshots.push(row);return row;
  };
  for(let cycle=0;cycle<3;cycle++){
   for(const scene of [{map:'foodcourt',round:0},{map:'basement',round:0},{map:'kitchen',round:25},{map:'kitchen',round:100}]){
    await page.evaluate(({map,round})=>{
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap=map;selectedModifier='classic';selectedContract='normal';
     startGame();if(state!=='game')throw Error('lifecycle run did not start');
     if(round){wave=round;soloRun.cleared=round;waveState='clear';if(!offerDimension()||!enterDimension())throw Error('lifecycle portal entry failed')}
     player.inv=999;horrorTime=4;updateHud();render();
     if(!round&&!terrainCache?.canvas)throw Error('expected live terrain allocation');
     if(round&&!dimension)throw Error('expected live dimension allocation');
    },scene);
    await page.waitForLoadState('networkidle',{timeout:30000});
    await page.evaluate(()=>{render();goMenu();});
    await measure('cycle-'+(cycle+1)+'-'+scene.map+'-'+scene.round);
   }
  }
  assert.deepEqual(errors,[],'lifecycle runtime errors');
  const warmed=snapshots[3],last=snapshots.at(-1),retainedGrowthBytes=last.heapUsedBytes-warmed.heapUsedBytes;
  // Broad regression guard, not a physical-device RAM budget. Decoded images and GPU
  // allocations are not represented by Runtime.getHeapUsage.
  assert.ok(retainedGrowthBytes<=32*1024*1024,'post-warm retained JS heap grew over 32 MiB: '+retainedGrowthBytes);
  return {runs:12,dpr:p.mobile?2:1,forcedGC:true,simulationDisabled:true,retainedGrowthBytes,heapGrowthLimitBytes:32*1024*1024,snapshots};
 }finally{await context.close()}
}
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const scene of scenes){
   const context=await browser.newContext({viewport:{width:p.width,height:p.height},isMobile:p.mobile,hasTouch:p.mobile,deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push({url:r.url().slice(url.length),status:r.status()})});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push({url:r.url().slice(url.length),failure:r.failure()?.errorText})});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.evaluate(({map,round})=>{
     let seed=8129+round;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap=map;selectedModifier='classic';selectedContract='normal';
     startGame();if(state!=='game')throw Error('scene did not start');
     if(round){wave=round;soloRun.cleared=round;waveState='clear';if(!offerDimension()||!enterDimension())throw Error('portal entry failed')}
     player.inv=999;horrorTime=4;updateHud();render();
    },scene);
    await page.waitForLoadState('networkidle',{timeout:30000});
    const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));updateHud();render()});
    if(await page.evaluate(()=>state==='pause')){await page.locator('#resumeBtn').click();await page.waitForFunction(()=>state==='game')}
    await settle();
    const info=await page.evaluate(()=>{
     const canvas=document.getElementById('game'),r=canvas.getBoundingClientRect();
     const g=canvas.getContext('2d'),im=g.getImageData(0,0,canvas.width,canvas.height).data;
     let min=255,max=0;for(let i=0;i<im.length;i+=64){const v=(im[i]+im[i+1]+im[i+2])/3;min=Math.min(min,v);max=Math.max(max,v)}
     return {state,map:selectedMap,portal:dimension?.spec.kind||null,wave,canvas:{width:canvas.width,height:canvas.height,cssWidth:r.width,cssHeight:r.height},sampleRange:max-min,enemies:enemies.length};
    });
    assert.equal(info.state,'game');assert.equal(info.map,scene.map);assert.equal(info.portal,scene.round?'portal':null);assert.ok(info.canvas.width>0&&info.canvas.height>0&&info.sampleRange>10,'blank or invalid battle raster');
    await page.screenshot({path:path.join(out,scene.name+'-combat.png')});
    // Export the actual static world cache for main maps, not a thumbnail or an invented overview.
    if(!scene.round&&profile==='desktop'){
     const png=await page.evaluate(()=>{if(!terrainCache?.canvas||terrainCache.id!==selectedMap)throw Error('terrain cache missing');return terrainCache.canvas.toDataURL('image/png').split(',')[1]});
     fs.writeFileSync(path.join(out,scene.name+'-terrain.png'),Buffer.from(png,'base64'));
    }
    let warnings=null;
    if(scene.round){
     warnings=await page.evaluate(()=>{
      dimensionAttack(dimension);updateHud();
      const v=battleProjection(),view={x:camera.x-W/2,y:v.y-v.h/2,w:W,h:v.h};
      const eligible=hazards.filter(h=>h.kind==='dimension'&&h.damage>0&&h.radius>0&&h.remaining>0&&!h.source?.dead);
      const visible=eligible.filter(h=>visibleWorld(h,view,h.radius));
      // Observe the actual top-layer rendering path, not just hazard array length.
      const original=paintHazardReadability,drawn=new Set();
      try{
       paintHazardReadability=function(g,h,...args){if(visible.includes(h))drawn.add(h);return original(g,h,...args)};
       render();
      }finally{paintHazardReadability=original}
      return {total:hazards.length,eligible:eligible.length,visible:visible.length,drawn:drawn.size};
     });
     assert.ok(warnings.eligible>0,'missing active damaging portal warnings');
     assert.ok(warnings.visible>0,'no active warning intersects the visible world');
     assert.equal(warnings.drawn,warnings.visible,'visible warning skipped by top-layer renderer');
     await page.screenshot({path:path.join(out,scene.name+'-warnings.png')});
    }
    let load=null;
    if(stress){
     const cropParity=await page.evaluate(()=>{
      const make=(w,h)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas};
      let cases=0,maxDelta=0,changedPixels=0,totalPixels=0,croppedCases=0,fallbackCases=0;
      for(const density of [1,1.25,1.5,2]){
       const src=make(256*density,192*density),sg=src.getContext('2d');
       const img=sg.createImageData(src.width,src.height);
       for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++){const i=(y*src.width+x)*4;img.data[i]=(x*13+y*7)%256;img.data[i+1]=(x*3+y*17)%256;img.data[i+2]=(x*9+y*5)%256;img.data[i+3]=255}sg.putImageData(img,0,0);
       for(const raster of [1,1.5,2])for(const offset of [[-2.4,-3.6],[31.5,47.25],[175.4,134.8],[252,188]]){
        const view={x:offset[0]+10,y:offset[1]+20,w:80,h:60};
        const renderTest=crop=>{const target=make(80*raster,60*raster),g=target.getContext('2d');g.setTransform(raster,0,0,raster,-Math.round(view.x)*raster,-Math.round(view.y)*raster);g.imageSmoothingEnabled=false;const originalDraw=g.drawImage;let usedCrop=false;g.drawImage=function(...args){if(args.length===9)usedCrop=true;return originalDraw.apply(this,args)};drawSceneryCache(g,src,10,20,256,192,crop?view:null);if(crop){if(usedCrop)croppedCases++;else fallbackCases++;if(usedCrop!==(density===1&&raster===1))throw Error('unexpected crop path')}if(g.imageSmoothingEnabled)throw Error('smoothing state leaked');return g.getImageData(0,0,target.width,target.height).data};
        const full=renderTest(false),cropped=renderTest(true);cases++;
        for(let i=0;i<full.length;i+=4){let d=0;for(let j=0;j<4;j++)d=Math.max(d,Math.abs(full[i+j]-cropped[i+j]));maxDelta=Math.max(maxDelta,d);if(d>2)changedPixels++;totalPixels++}
       }
      }
      return {cases,maxDelta,changedPixels,totalPixels,croppedCases,fallbackCases};
     });
     assert.equal(cropParity.changedPixels,0,'visible terrain changed by cropped blit: '+JSON.stringify(cropParity));
     assert.equal(cropParity.croppedCases,4,'aligned 1:1 crop path was not exercised');
     assert.equal(cropParity.fallbackCases,44,'scaled fallback path was not exercised');
     load=await page.evaluate(async({round})=>{
      const v=battleProjection(),view={x:camera.x-W/2,y:v.y-v.h/2,w:W,h:v.h};
      if(!round){
       wave=100;
       for(let i=0;i<48;i++){
        const a=i*Math.PI*2/48,d=45+(i%6)*11;
        spawnEnemy(null,{x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d});
       }
      }
      waveState='fighting';
      for(let i=0;i<96;i++){
       const a=i*Math.PI*2/96,d=24+(i%9)*9;
       projectiles.push({x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d,vx:Math.cos(a)*100,vy:Math.sin(a)*100,life:2,r:3,damage:10,pierce:99,color:'#ef7777',enemy:true});
      }
      for(let i=0;i<32;i++){
       const a=i*Math.PI*2/32;
       rings.push({x:player.x+Math.cos(a)*70,y:player.y+Math.sin(a)*70,r:18,max:30,color:'#ff9860',life:.8,maxlife:1,artHero:'scar',artSlot:0,element:'fire'});
      }
      spawnParticles(player.x,player.y,COMBAT_FX.particles,'#efaa75');
      const counts={enemies:enemies.filter(e=>!e.dead).length,visibleEnemies:enemies.filter(e=>!e.dead&&visibleWorld(e,view,55)).length,projectiles:projectiles.length,visibleProjectiles:projectiles.filter(p=>visibleWorld(p,view,20)).length,rings:rings.length,particles:particles.length,particleCap:COMBAT_FX.particles};
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve)),samples=[],intervals=[];
      let previous=0;
      for(let i=0;i<130;i++){
       const stamp=await next(),start=performance.now();
       horrorTime+=1/60;render();
       const elapsed=performance.now()-start;
       if(i>=10){samples.push(elapsed);if(previous)intervals.push(stamp-previous)}
       previous=stamp;
      }
      const summary=values=>{const sorted=[...values].sort((a,b)=>a-b);return {n:sorted.length,p50:sorted[Math.ceil(sorted.length*.5)-1],p95:sorted[Math.ceil(sorted.length*.95)-1],p99:sorted[Math.ceil(sorted.length*.99)-1],over25ms:sorted.filter(v=>v>25).length,max:sorted.at(-1)}};
      return {counts,renderSubmissionMs:summary(samples),rafIntervalMs:summary(intervals),controlledRenderOnly:true};
     },scene);
     load.cropParity=cropParity;
     load.readability=await page.evaluate(({round})=>{
      const view={x:0,y:0,w:480,h:270},hero={x:240,y:140,dead:false};
      const make=(text,x,y,priority)=>({text,x,y,hw:25,hh:5,priority});
      const candidates=[make('overlapping elite',70,70,2),make('priority pursuer',75,72,4),make('free champion',130,100,3),make('hero overlap',240,125,4),make('clipped',8,60,4)];
      const picked=selectArenaNames(candidates,view,[hero]).map(q=>q.text);
      if(JSON.stringify(picked)!==JSON.stringify(['priority pursuer','free champion']))throw Error('name selection priority/overlap: '+JSON.stringify(picked));
      if(heroCrowded(hero,[])||heroCrowded(hero,[{x:270,y:140}])||!heroCrowded(hero,[{x:250,y:140}])||!heroCrowded(hero,[{x:270,y:140},{x:210,y:140}])||heroCrowded({...hero,dead:true},[{x:240,y:140}]))throw Error('crowd cue threshold');
      const p=player,localEnemy=enemies.find(e=>!e.dead);
      if(!localEnemy)throw Error('readability fixture needs enemy');
      const before={x:localEnemy.x,y:localEnemy.y},originalCue=paintCrowdedHeroCue,originalWarning=paintHazardReadability;
      const events=[];
      try{
       localEnemy.x=p.x+6;localEnemy.y=p.y+6;
       paintCrowdedHeroCue=function(g,q){events.push('cue');return originalCue(g,q)};
       paintHazardReadability=function(g,h,...args){events.push('warning');return originalWarning(g,h,...args)};
       render();
      }finally{Object.assign(localEnemy,before);paintCrowdedHeroCue=originalCue;paintHazardReadability=originalWarning}
      if(events.filter(x=>x==='cue').length!==1)throw Error('actual crowded hero cue missing');
      const cueIndex=events.indexOf('cue'),warningCount=events.filter(x=>x==='warning').length;
      if(round&&!warningCount)throw Error('portal stress fixture lost all active warning draw calls');
      if(events.some((event,i)=>event==='warning'&&i<cueIndex))throw Error('hero cue painted over warnings');
      render();
      return {selected:picked,collisionChecks:5,actualCue:true,warningCount,warningOrder:warningCount?'verified':'not present'};
     },scene);
     if(diagnose)load.diagnostics=await page.evaluate(async()=>{
      const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const summary=values=>{const s=[...values].sort((a,b)=>a-b);return {n:s.length,p50:s[Math.ceil(s.length*.5)-1],p95:s[Math.ceil(s.length*.95)-1],p99:s[Math.ceil(s.length*.99)-1],over25ms:s.filter(v=>v>25).length,max:s.at(-1)}};
      const sample=async(drawFrame)=>{const intervals=[],submission=[];let prev=0;
       for(let i=0;i<69;i++){const stamp=await next(),start=performance.now();if(drawFrame){horrorTime+=1/60;render()}const elapsed=performance.now()-start;if(i>=9){intervals.push(stamp-prev);if(drawFrame)submission.push(elapsed)}prev=stamp}
       return {rafIntervalMs:summary(intervals),...(drawFrame?{renderSubmissionMs:summary(submission)}:{})};
      };
      // Same page, same loaded scene; idle controls do not submit new Canvas work.
      const idleBefore=await sample(false),repeatRender=await sample(true),idleAfter=await sample(false);
      // Instrumented run is separate; inclusive timings measure JS submission, not GPU completion.
      const names=['drawSceneryCache','paintBasementFullFX','paintBasementMazeFX','paintMallFullFX','paintFoodcourtMazeFX','paintBreakables','livingPaint','livingPaintWorld','directorAtmosphere','paintDynamicHorror','paintLivingLabyrinth','dxAir','paintFloorVignette','paintNightmareWeather','paintCombatGlows','drawEnemy','drawHero','paintCombatProjectile','paintCombatPresentation','paintHazardReadability'];
      const originals=new Map(),stats=Object.fromEntries(names.map(name=>[name,{calls:0,totalMs:0,maxCallMs:0}]));let scenery=null;
      try{
       for(const name of names){const original=globalThis[name];if(typeof original!=='function')throw Error('missing profile function '+name);originals.set(name,original);
        globalThis[name]=function(...args){const start=performance.now();try{
         if(name==='drawSceneryCache'&&!scenery){const [g,source,x,y,w,h]=args,m=g.getTransform();scenery={sourceWidth:source.width,sourceHeight:source.height,destinationWidth:w,destinationHeight:h,transform:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},origin:[x,y]}}
         return original.apply(this,args);
        }finally{const ms=performance.now()-start,q=stats[name];q.calls++;q.totalMs+=ms;q.maxCallMs=Math.max(q.maxCallMs,ms)}};
       }
       for(let i=0;i<60;i++){await next();horrorTime+=1/60;render()}
      }finally{for(const [name,fn] of originals)globalThis[name]=fn}
      if(!scenery||!stats.drawEnemy.calls||!stats.drawSceneryCache.calls)throw Error('diagnostics did not exercise expected render paths');
      const canvas=document.getElementById('game');
      return {idleBefore,repeatRender,idleAfter,profileFrames:60,scenery,canvas:{width:canvas.width,height:canvas.height,dpr:devicePixelRatio},phases:Object.entries(stats).filter(([,q])=>q.calls).map(([name,q])=>({name,...q,msPerFrame:q.totalMs/60})).sort((a,b)=>b.totalMs-a.totalMs),inclusiveSubmissionOnly:true};
     });
     assert.ok(load.counts.visibleProjectiles>=32,'stress scene lacks visible projectiles');
     assert.ok(load.counts.particles<=load.counts.particleCap,'particle budget exceeded');
     if(!scene.round)assert.ok(load.counts.visibleEnemies>=12,'stress scene lacks visible enemies');
     for(const m of [load.renderSubmissionMs,load.rafIntervalMs])assert.ok(m.n>=120&&Number.isFinite(m.p95)&&Number.isFinite(m.p99)&&m.p99>=m.p95&&m.p95>=0,'invalid timing sample');
     await page.screenshot({path:path.join(out,scene.name+'-stress.png')});
    }
    assert.deepEqual(assetErrors,[],'failed same-origin asset requests');
    assert.deepEqual(errors,[],'runtime errors');
    rows.push({scene:scene.name,...info,warnings,load,assetErrors,errors});report();console.log(JSON.stringify(rows.at(-1)));
   }catch(e){rows.push({scene:scene.name,error:String(e),errors,assetErrors});report();await page.screenshot({path:path.join(out,scene.name+'-failure.png')}).catch(()=>{});throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,scenes.length);console.log('Visual evidence: '+scenes.length+' controlled worlds captured on '+profile);
  if(stress&&!diagnose){lifecycle=await auditLifecycle(browser,url);report();console.log('Lifecycle evidence: '+JSON.stringify(lifecycle));}
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
