'use strict';
// V79.0: sampled CPU cost in actual browser, controlled synthetic load, not device FPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function performanceAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'no-preference'});
 const page=await context.newPage(),errors=[],rows=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'performance-audit.json'),JSON.stringify({kind:'browser-cpu-synthetic',deviceBenchmark:false,rows,errors},null,2));
 try{
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.__perfClock=0;
   window.requestAnimationFrame=cb=>{if(cb.name==='frame'){window.__perfClock++;return 0}return raf(cb)};
  });
  for(const map of ['kitchen','forest'])for(const round of [25,100])for(const effects of [true,false]){
   await page.goto(url,{waitUntil:'load'});
   await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
   const row=await page.evaluate(({map,round,effects})=>{
    const check=(ok,m)=>{if(!ok)throw Error(map+'/'+round+'/'+effects+': '+m)};
    check(window.__perfClock===1,'competing frame clock');
    let seed=7900+round;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    selectedChar='scar';selectedMap=map;selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;horrorFx=effects;
    startGame();wave=round;soloRun.cleared=round-1;beginWave();player.inv=999;
    check(state==='game'&&boss&&mazeActive(),'initial workload');
    while(enemies.length<soloActiveLimit(round)){spawnWaveEnemy();spawned++}
    const nodes=mazeNodes.map(mazeCenter).filter(q=>Math.hypot(q.x-player.x,q.y-player.y)>150);
    check(nodes.length>0,'drop sites');
    // Reuse real loot and effect structures; intentionally retain a late-wave backlog.
    for(let i=0;i<600;i++){const q=nodes[i%nodes.length];drops.push({x:q.x,y:q.y,type:'xp',value:5,life:1,pulse:0})}
    const updateMs=[],renderMs=[],hudMs=[];
    const peak={enemies:0,drops:0,projectiles:0,particles:0,hazards:0,rings:0};
    const sizes=()=>({enemies:enemies.length,drops:drops.length,projectiles:projectiles.length,particles:particles.length,hazards:hazards.length,rings:rings.length});
    const initial=sizes();
    for(let i=0;i<210;i++){
     const target=enemies.find(e=>!e.dead&&mazeCanHit(player.x,player.y,e.x,e.y));
     if(target){const dx=target.x-player.x,dy=target.y-player.y,d=Math.hypot(dx,dy);if(d>0){touchInput.aimActive=true;touchInput.aimX=dx/d;touchInput.aimY=dy/d;touchInput.attack=true;weapon=3}}
     else{touchInput.attack=false;touchInput.aimActive=false}
     let t=performance.now();update(1/60);let u=performance.now()-t;
     if(state==='levelup'){for(let j=0;state==='levelup'&&j<100;j++)finishLevelUp(player,0)}
     check(state==='game','unexpected state '+state);
     if(i>=30)updateMs.push(u);
     if(i%3===0){t=performance.now();render();if(i>=30)renderMs.push(performance.now()-t)}
     if(i%3===0){t=performance.now();updateHud();if(i>=30)hudMs.push(performance.now()-t)}
     for(const [k,v] of Object.entries(sizes()))peak[k]=Math.max(peak[k],v);
     check(particles.length<=COMBAT_FX.particles,'particle cap');
    }
    clearLocalInput();
    const stats=a=>{const s=a.slice().sort((x,y)=>x-y),q=p=>Math.round(s[Math.min(s.length-1,Math.floor(p*s.length))]*1000)/1000;return {n:a.length,p50:q(.5),p95:q(.95),max:q(1),mean:Math.round(a.reduce((x,y)=>x+y,0)/a.length*1000)/1000}};
    const result={map,round,effects,initial,peak,final:sizes(),updateMs:stats(updateMs),renderMs:stats(renderMs),hudMs:stats(hudMs),viewport:{w:innerWidth,h:innerHeight},canvas:{w:ctx.canvas.width,h:ctx.canvas.height},heapBytes:performance.memory?.usedJSHeapSize??null};
    const checkpoint=localStorage.getItem(CHECKPOINT_KEY);
    goMenu();
    check(state==='menu'&&soloRun===null&&boss===null&&terrainCache===null,'closed run retains boss/terrain');
    check(Object.values(sizes()).every(n=>n===0)&&texts.length===0&&blood.length===0,'closed run retains objects');
    check(localStorage.getItem(CHECKPOINT_KEY)===checkpoint,'cleanup modified checkpoint');
    // Restart in the same browser realm: the next run must recreate normal terrain and enemies.
    startGame();check(state==='game'&&wave===1&&enemies.length>0,'restart failed');
    render();check(!!terrainCache&&terrainCache.id===selectedMap,'terrain not recreated');
    goMenu();check(terrainCache===null&&Object.values(sizes()).every(n=>n===0),'second cleanup failed');
    result.cleanupPassed=true;return result;
   },{map,round,effects});
   rows.push(row);report();console.log('Performance sample: '+JSON.stringify(row));
   assert.ok(!errors.length,errors.join('\n'));
  }
  assert.equal(rows.length,8);
  assert.ok(rows.every(r=>r.updateMs.n===180&&r.renderMs.n===60&&r.hudMs.n===60&&Number.isFinite(r.updateMs.p95)&&Number.isFinite(r.renderMs.p95)&&r.cleanupPassed));
  report();
  console.log('Performance audit: 8 synthetic workloads, CPU submission timing only; no hardware FPS claim.');
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'performance-failure.png')}).catch(()=>{});throw e}finally{await context.close()}
};
