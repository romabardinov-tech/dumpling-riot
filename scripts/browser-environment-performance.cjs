'use strict';

// Usage: node scripts/browser-environment-performance.cjs <web-root> <output.json> [repetitions] [--stress]
// --stress samples the populated boss arena and the last portal only.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const root = path.resolve(process.argv[2] || '.');
const output = path.resolve(process.argv[3] || 'visual-performance.json');
const repetitions = Number(process.argv.slice(4).find(arg => !arg.startsWith('--')) ?? 1);
const warmup = 36, measured = 180;
const profiles = [
  {name:'desktop', width:1280, height:720, mobile:false},
  {name:'phone-landscape', width:844, height:390, mobile:true}
];
const server = require('./environment-server.cjs')(root);
const digest = data=>crypto.createHash('sha256').update(data).digest('hex');
// Optional observation only. Do not fetch any job or prompt content into the report.
async function queueDepth(){
  if(!process.argv.includes('--watch-comfy')) return null;
  try{
    const base=new URL(process.env.DR_COMFY_URL);
    if(base.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(base.hostname))return 'unavailable';
    const r=await fetch(new URL('/queue',base),{signal:AbortSignal.timeout(1000),redirect:'error'});
    const q=await r.json(); return q.queue_running.length+q.queue_pending.length;
  }catch{return 'unavailable'}
}

// Measure explicit decoding independently of the timed frames. HTTP fetch and blob
// materialisation precede each timer. No claim about browser-internal cache residency.
async function inspectArt() {
  const paths=[...new Set(performance.getEntriesByType('resource').map(e=>new URL(e.name))
    .filter(u=>u.origin===location.origin && u.pathname.startsWith('/assets/') && /\.(webp|png|jpe?g)$/i.test(u.pathname))
    .map(u=>u.pathname+u.search))];
  let decodeMs=0,rgbaBytes=0,assetBytes=0;
  for(const name of paths){
    const resource=await fetch(name,{cache:'force-cache'});
    if(!resource.ok)throw Error('Asset unavailable '+name);
    const blob=await resource.blob();
    const t=performance.now(), image=await createImageBitmap(blob);
    decodeMs+=performance.now()-t;
    rgbaBytes+=image.width*image.height*4;assetBytes+=blob.size;
    image.close();
  }
  return {decodeMs:+decodeMs.toFixed(3),rgbaBytes,assetBytes,assetCount:paths.length};
}

// Three camera positions after the rAF sample, including two off-centre views.
// Only instrument top-level entry points and exclude nested calls.
function animationProbe(extra){
  const names=['paintBasementFullFX','paintKitchenFullFX','paintMallFullFX','nightMapFX',
    'paintBasementMazeFX','paintKitchenMazeFX','paintFoodcourtMazeFX','paintFactoryMazeFX',
    'paintCemeteryMazeFX','paintForestMazeFX','paintAshFX','paintCircuitFX','paintMirrorFX',
    'paintHeartFX','livingPaint','livingPaintWorld','paintLivingLabyrinth','dxAir',...extra];
  const positions=[{x:camera.x,y:camera.y},...[.25,.78].map(p=>mazeCenter(mazeNodes[Math.floor(mazeNodes.length*p)]))];
  const saved=new Map(), frames=90;
  let depth=0,elapsed=0,calls=0;
  try{
    for (const name of new Set(names)){
      const original=window[name];
      if(typeof original!=='function')continue;
      saved.set(name,original);
      window[name]=function(...args){
        if(depth)return original.apply(this,args);
        const t=performance.now();depth++;
        try{return original.apply(this,args)}finally{depth--;elapsed+=performance.now()-t;calls++}
      };
    }
    for(let i=0;i<frames;i++){Object.assign(camera,positions[Math.floor(i/30)]); horrorTime+=1/60;render()}
    return {positions,animationMs:+(elapsed/frames).toFixed(4),animationCalls:calls,
      terrainRgbaBytes:terrainCache?.canvas?terrainCache.canvas.width*terrainCache.canvas.height*4:0};
  }finally{for(const [k,v] of saved)window[k]=v}
}

function stats(values) {
  const sorted = values.slice().sort((a,b)=>a-b);
  const mean = xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length;
  const q = p=>sorted[Math.ceil(sorted.length*p)-1];
  const round = x=>Number(x.toFixed(3));
  return {count:sorted.length, mean:round(mean(sorted)), p50:round(q(.5)), p95:round(q(.95)),
    p99:round(q(.99)), slowestOnePercentMean:round(mean(sorted.slice(-Math.ceil(sorted.length*.01))))};
}

async function measure(browser, url, profile, test, trial) {
  const queueStart=await queueDepth();
  const context = await browser.newContext({
    viewport:{width:profile.width, height:profile.height}, deviceScaleFactor:1,
    isMobile:profile.mobile, hasTouch:profile.mobile, reducedMotion:'no-preference', serviceWorkers:'block'
  });
  try {
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', e=>faults.push(e.message));
    page.on('response', r=>{if(r.status()>=400 && r.url().includes('/assets/'))faults.push(r.status()+' '+r.url())});
    await page.addInitScript(() => {
      performance.setResourceTimingBufferSize(2048);
      // Stop only the normal self-scheduling game callback; the full callback is invoked at each native rAF below.
      window.nativeRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = callback=>callback.name === 'frame' ? 0 : window.nativeRaf(callback);
      let seed = 820103;
      Math.random = ()=>((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    });
    await page.goto(url, {waitUntil:'load'});
    await page.waitForFunction(()=>typeof state!=='undefined' && state==='menu');
    const init = await page.evaluate(({map='kitchen', dense=false, portal=0})=>{
      selectedChar='scar'; selectedMap=map; selectedModifier='classic'; selectedContract='normal';
      campaignMode=false; coop=false; onlineMode=false; horrorFx=true;
      if(reduceMotion)throw Error('full effects expected');
      const before = performance.now();
      startGame();
      const gameStartMs=performance.now()-before;
      wave=dense?25:3; soloRun.cleared=wave-1; beginWave(); player.inv=999;
      let portalEntryMs=null;
      if(portal){
        wave=portal; soloRun.cleared=portal; waveState='clear';
        const enteredAt=performance.now();
        if(!offerDimension()||!enterDimension())throw Error('failed to enter portal '+portal);
        portalEntryMs=performance.now()-enteredAt;
      }
      const count=portal?enemies.length:dense?soloActiveLimit(wave):8;
      const types=arenaEnemyRoster[selectedMap];
      while(enemies.length<count){spawnEnemy(types[enemies.length%types.length]); spawned++}
      const nodes=mazeNodes.map(mazeCenter).filter(q=>{
        const dx=Math.abs(q.x-player.x),dy=Math.abs(q.y-player.y);
        return dx<185 && dy<98 && dx+dy>55;
      });
      if(nodes.length<2)throw Error('fixture requires visible walkable positions');
      for(const [i,enemy] of enemies.entries()){
        const site=nodes[i%nodes.length]; enemy.x=site.x; enemy.y=site.y;
      }
      camera.x=player.x; camera.y=player.y;
      const beforeRender=performance.now(); render();
      const afterRender=performance.now();
      const nav=performance.getEntriesByType('navigation')[0];
      if(dense&&!boss)throw Error('dense scenario requires a live boss');
      return {map:selectedMap, hero:player.charId, bossId:boss?.bossId??null, wave, initialEnemies:enemies.length,
        coldFirstSubmitMs:afterRender, gameStartMs, portalEntryMs, coldSceneSubmitMs:afterRender-before,
        grid:Array.from(mazeFloor).join(''), position:[camera.x,camera.y,player.x,player.y],
        canvas:[ctx.canvas.width,ctx.canvas.height], viewport:[innerWidth,innerHeight], initMs:beforeRender-before,
        firstRenderSubmitMs:afterRender-beforeRender, navigationLoadMs:nav.loadEventEnd-nav.startTime,
        htmlBytes:nav.decodedBodySize, startHeapBytes:performance.memory?.usedJSHeapSize??null};
    },test);
    init.gridSha256=digest(init.grid);delete init.grid;
    // Rendering a map can schedule lazy atlas requests on its first draw.
    await page.waitForLoadState('networkidle');
    const expectedKit=process.argv.includes('--require-v2')?
      ({25:'ash',50:'circuit',75:'mirror',100:'heart'}[test.portal]||test.map):null;
    const raw = await page.evaluate(async({warmup,measured,expectedKit})=>{
      let kitFrames=0;
      const intervals=[],draw=[],cycle=[],active=[],visible=[],fx=[];
      const poses=[];
      const original=render;
      let submitted=0,drawCost=0;
      render=function(){const t=performance.now();original();drawCost=performance.now()-t;submitted++};
      try {
        await new Promise((resolve,reject)=>{
          let frameIndex=0,prev;
          const tick=actual=>{
            try{
              // Each run sees identical simulated time even if the host misses a display opportunity.
              const t=performance.now(), prior=submitted;
              frame(1000+frameIndex*1000/60);
              const elapsed=performance.now()-t;
              if(state!=='game'||submitted!==prior+1)throw Error('unexpected state or skipped render at '+frameIndex+': '+state);
              if(frameIndex>=warmup){
                if(expectedKit){
                  const slot=worksSlots[dimension?'side':'arena'];
                  const kit=(dimension?refinedWorldCache.get(dimension):terrainCache)?.kit;
                  if(slot?.id!==expectedKit||!kit||kit!==slot.image)throw Error('Missing V2 terrain '+expectedKit);
                  if(!kitFrames){
                    const wings=worksSlots.wings.image;
                    if(!kit.complete||kit.naturalWidth!==1152||kit.naturalHeight!==1536||
                       !kit.src.endsWith('/assets/environment-v2/'+expectedKit+'.webp')||
                       !wings.complete||wings.naturalWidth!==1024||wings.naturalHeight!==768)throw Error('Invalid V2 artwork');
                  }
                  kitFrames++;
                }
                intervals.push(actual-prev);draw.push(drawCost);cycle.push(elapsed);
                const view={x:camera.x-W/2,y:camera.y-H/2,w:W,h:H};
                active.push(enemies.length);
                visible.push(enemies.filter(e=>!e.dead&&visibleWorld(e,view,e.type==='boss'?112:55)&&fearActorVisible(e,player,nightmare)).length);
                fx.push(particles.length);
                poses.push(camera.x,camera.y,player.x,player.y);
              }
              prev=actual;
              if(++frameIndex>=warmup+measured)resolve();else window.nativeRaf(tick);
            }catch(e){reject(e)}
          };
          window.nativeRaf(tick);
        });
        return {intervals,draw,cycle,active,visible,fx,poses,kitFrames,heapBytes:performance.memory?.usedJSHeapSize??null};
      } finally {render=original}
    },{warmup,measured,expectedKit});
    if(expectedKit)assert.equal(raw.kitFrames,measured);
    const queueEnd=await queueDepth();
    assert.deepEqual(faults,[]);
    assert.ok(raw.intervals.every(x=>x>0));
    // Capture only after timing the last frame so encoding never enters the sample.
    if(process.argv.includes('--capture')&&trial===1){
      const directory=path.join(path.dirname(output),'combat');
      fs.mkdirSync(directory,{recursive:true});
      const scene=test.portal?'portal-'+test.portal:test.dense?'forest-dense':test.map;
      await page.screenshot({path:path.join(directory,profile.name+'-'+scene+'.png')});
    }
    const intervalMs=stats(raw.intervals), renderSubmitMs=stats(raw.draw);
    const animation=await page.evaluate(animationProbe,process.argv.filter(s=>s.startsWith('--fx=')).map(s=>s.slice(5)));
    const art=await page.evaluate(inspectArt);
    assert.deepEqual(faults,[]);
    return {profile:profile.name, scenario:test.portal?'portal-'+test.portal:test.dense?'dense':'normal', trial, ...init, intervalMs, renderSubmitMs,
      ...art,...animation,queueDepth:[queueStart,queueEnd],expectedKit,kitFrames:raw.kitFrames,
      poseSha256:digest(JSON.stringify(raw.poses)),loadSha256:digest(JSON.stringify([raw.active,raw.visible,raw.fx])),
      over25:raw.intervals.filter(i=>i>25).length,over50:raw.intervals.filter(i=>i>50).length,
      fps:Math.round(1e6/intervalMs.mean)/1000, lowOnePercentFps:Math.round(1e6/intervalMs.slowestOnePercentMean)/1000,
      gameLoopMs:stats(raw.cycle), enemies:stats(raw.active), visibleEnemies:stats(raw.visible), particles:stats(raw.fx),
      peakParticles:Math.max(...raw.fx), endHeapBytes:raw.heapBytes, faults,
      samples:{intervalMs:raw.intervals.map(x=>+x.toFixed(3)),renderSubmitMs:raw.draw.map(x=>+x.toFixed(3)),
        gameLoopMs:raw.cycle.map(x=>+x.toFixed(3))}};
  } finally {await context.close()}
}

function listAssets(dir){
  if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>{
    const file=path.join(dir,e.name);
    return e.isDirectory()?listAssets(file):[{file:path.relative(root,file).split(path.sep).join('/'),bytes:fs.statSync(file).size}];
  });
}

(async()=>{
  assert.ok(Number.isInteger(repetitions) && repetitions>=1 && repetitions<=10);
  const assets=listAssets(path.join(root,'assets'));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true,args:['--enable-precise-memory-info']});
  const session=await browser.newBrowserCDPSession();
  const {gpu}=await session.send('SystemInfo.getInfo');await session.detach();
  const report={browser:browser.version(), renderer:gpu.auxAttributes?.glRenderer, sourceSha256:digest(fs.readFileSync(path.join(root,'index.html'))),
    seed:820103, warmupFrames:warmup, measuredFrames:measured, repetitions, artBytes:assets.reduce((s,a)=>s+a.bytes,0), assets, rows:[],
    methodology:'Fresh browser context per scenario. Synthetic spatial placement on walkable nodes, normal game callback at one fixed simulation step per real rAF. JS submit cost excludes asynchronous GPU work. 1% low uses reciprocal of the mean of the slowest ceil(N/100) frame intervals. Mobile is a viewport emulation at DPR 1.'};
  try{
    const cases=[...['kitchen','basement','foodcourt','slaughter','cemetery','forest'].map(map=>({map})),{map:'forest',dense:true},...[25,50,75,100].map(portal=>({portal}))];
    const selected=process.argv.includes('--stress')?cases.filter(test=>test.dense||test.portal===100):cases;
    for(let trial=1;trial<=repetitions;trial++)for(const profile of profiles)for(const scenario of selected){
      const row=await measure(browser,'http://127.0.0.1:'+server.address().port+'/',profile,scenario,trial);
      report.rows.push(row);
      fs.mkdirSync(path.dirname(output),{recursive:true});
      fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
      console.log(profile.name,row.scenario,'fps',row.fps,'1%-low',row.lowOnePercentFps,'draw-p95-ms',row.renderSubmitMs.p95,'visible-mean',row.visibleEnemies.mean);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
