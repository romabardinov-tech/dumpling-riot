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

function stats(values) {
  const sorted = values.slice().sort((a,b)=>a-b);
  const mean = xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length;
  const q = p=>sorted[Math.ceil(sorted.length*p)-1];
  const round = x=>Number(x.toFixed(3));
  return {count:sorted.length, mean:round(mean(sorted)), p50:round(q(.5)), p95:round(q(.95)),
    p99:round(q(.99)), slowestOnePercentMean:round(mean(sorted.slice(-Math.ceil(sorted.length*.01))))};
}

async function measure(browser, url, profile, test, trial) {
  const context = await browser.newContext({
    viewport:{width:profile.width, height:profile.height}, deviceScaleFactor:1,
    isMobile:profile.mobile, hasTouch:profile.mobile, reducedMotion:'no-preference', serviceWorkers:'block'
  });
  try {
    const page = await context.newPage();
    const faults = [];
    page.on('pageerror', e=>faults.push(e.message));
    await page.addInitScript(() => {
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
      wave=dense?25:3; soloRun.cleared=wave-1; beginWave(); player.inv=999;
      if(portal){
        wave=portal; soloRun.cleared=portal; waveState='clear';
        if(!offerDimension()||!enterDimension())throw Error('failed to enter portal '+portal);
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
        canvas:[ctx.canvas.width,ctx.canvas.height], viewport:[innerWidth,innerHeight], initMs:beforeRender-before,
        firstRenderSubmitMs:afterRender-beforeRender, navigationLoadMs:nav.loadEventEnd-nav.startTime,
        htmlBytes:nav.decodedBodySize, startHeapBytes:performance.memory?.usedJSHeapSize??null};
    },test);
    // Rendering a map can schedule lazy atlas requests on its first draw.
    await page.waitForLoadState('networkidle');
    const raw = await page.evaluate(async({warmup,measured})=>{
      const intervals=[],draw=[],cycle=[],active=[],visible=[],fx=[];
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
                intervals.push(actual-prev);draw.push(drawCost);cycle.push(elapsed);
                const view={x:camera.x-W/2,y:camera.y-H/2,w:W,h:H};
                active.push(enemies.length);
                visible.push(enemies.filter(e=>!e.dead&&visibleWorld(e,view,e.type==='boss'?112:55)&&fearActorVisible(e,player,nightmare)).length);
                fx.push(particles.length);
              }
              prev=actual;
              if(++frameIndex>=warmup+measured)resolve();else window.nativeRaf(tick);
            }catch(e){reject(e)}
          };
          window.nativeRaf(tick);
        });
        return {intervals,draw,cycle,active,visible,fx, heapBytes:performance.memory?.usedJSHeapSize??null};
      } finally {render=original}
    },{warmup,measured});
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
    return {profile:profile.name, scenario:test.portal?'portal-'+test.portal:test.dense?'dense':'normal', trial, ...init, intervalMs, renderSubmitMs,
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
  const report={browser:browser.version(), sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex'),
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
