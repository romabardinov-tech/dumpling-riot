'use strict';
// V79.3 — real browser storage; accelerated combat setup, actual save and continue actions.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function saveAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],rows=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'save-audit.json'),JSON.stringify({kind:'browser-storage-lifecycle',rows,errors},null,2));
 try{
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.__saveClock=0;window.requestAnimationFrame=cb=>{if(cb.name==='frame'){window.__saveClock++;return 0}return raf(cb)};
  });
  await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const first=await page.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify({state,wave,cleared:soloRun?.cleared}))};
   check(window.__saveClock===1,'clock');
   let seed=793;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   selectedChar='scar';selectedMap='kitchen';selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;
   startGame();
   window.__saveFinishWave=()=>{
    const upgrades=()=>{for(let i=0;state==='levelup'&&i<100;i++)finishLevelUp(player,0);check(state!=='levelup','upgrade queue')};
    const kill=()=>{for(let i=0;i<16;i++){const live=enemies.filter(e=>!e.dead);if(!live.length)break;for(const e of live)finishEnemyDeath(e);retainInPlace(enemies,e=>!e.dead)}check(!enemies.some(e=>!e.dead),'death cascade')};
    const round=wave;kill();
    while(spawned<targetCount){spawnWaveEnemy();spawned++;kill()}
    updateHazards(5);upgrades();
    for(let i=0;i<20&&waveState!=='clear';i++){update(1/60);upgrades()}
    check(waveState==='clear'&&soloRun.cleared===round,'wave settlement');
    if(dimensionGate)skipDimensionGate();
    for(let i=0;i<240&&wave===round&&state!=='menu';i++){
     upgrades();
     if(state==='ritual')document.querySelector('#ritualChoices button.ritualOption').click();
     else if(state==='merchant')document.getElementById('merchantLeave').click();
     else if(state==='encounter')document.querySelector('#ritualChoices button.ritualOption:last-child').click();
     else if(state==='game'){between=0;update(1/60)}
     else check(false,'unexpected rest state');
    }
    check(wave===round+1,'next wave');
   };
   // Inject a write rejection only for the checkpoint key. Metadata and game state stay real.
   togglePause();document.getElementById('saveExitBtn').click();
   check(saveAtBoundary&&state==='game','save not queued');
   const original=Storage.prototype.setItem;let rejected=0;
   Storage.prototype.setItem=function(key,value){if(key===CHECKPOINT_KEY){rejected++;throw new DOMException('QA quota','QuotaExceededError')}return original.call(this,key,value)};
   try{window.__saveFinishWave()}finally{Storage.prototype.setItem=original}
   check(rejected===1&&state==='game'&&wave===2&&soloRun.cleared===1&&!savedCheckpoint&&!saveAtBoundary,'failed save lost active run');
   check(localStorage.getItem(CHECKPOINT_KEY)===null,'failed save persisted');
   // Queue a second save using the public button, settle the next wave, then reload.
   const site=shortcutList(selectedMap)[2];site.hp=42.5;
   applyArtifact(player,'fang');
   togglePause();document.getElementById('saveExitBtn').click();
   check(saveAtBoundary,'retry not queued');
   window.__saveFinishWave();
   const raw=localStorage.getItem(CHECKPOINT_KEY),q=parseCheckpoint(raw);
   check(state==='menu'&&q&&q.wave===3&&q.run.cleared===2&&savedCheckpoint,'retry failed');
   check(q.player.artifacts.includes('fang')&&q.shortcuts.some(s=>s.id===2&&s.hp===42.5),'saved build/shortcut');
   check(enemies.length===0&&drops.length===0&&terrainCache===null,'closed run objects retained');
   return {rejected,wave:q.wave,cleared:q.run.cleared,shards:meta.shards,score:q.score,coins:q.run.coins,level:q.player.lvl,artifacts:q.player.artifacts,dropCount:q.drops.length,xpTotal:q.drops.filter(d=>d.type==='xp').reduce((s,d)=>s+xpPickupValue(d),0),raw};
  });
  const {raw,...firstReport}=first;rows.push({scenario:'failed-write-and-retry',...firstReport});report();
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const resumed=await page.evaluate(raw=>{
   const check=(v,m)=>{if(!v)throw Error(m)};
   const q=JSON.parse(raw),before=meta.shards;
   check(savedCheckpoint&&JSON.stringify(savedCheckpoint)===raw,'checkpoint not loaded after reload');
   check(!document.getElementById('checkpointMenu').hidden,'continue unavailable');
   const original=Storage.prototype.removeItem;let rejected=0;
   Storage.prototype.removeItem=function(key){if(key===CHECKPOINT_KEY){rejected++;throw new DOMException('QA denied','SecurityError')}return original.call(this,key)};
   try{document.getElementById('continueRunBtn').click()}finally{Storage.prototype.removeItem=original}
   check(rejected===1&&state==='menu'&&savedCheckpoint&&localStorage.getItem(CHECKPOINT_KEY)===raw,'failed consume lost save');
   document.getElementById('continueRunBtn').click();
   check(state==='game'&&wave===q.wave&&soloRun.cleared===q.run.cleared&&!savedCheckpoint,'resume failed');
   check(localStorage.getItem(CHECKPOINT_KEY)===null,'checkpoint not consumed');
   check(meta.shards===before&&score===q.score&&soloRun.coins===q.run.coins&&player.lvl===q.player.lvl&&player.hp===q.player.hp&&JSON.stringify(player.artifacts)===JSON.stringify(q.player.artifacts),'resumed state mismatch');
   check(shortcutList(q.map)[2].hp===42.5,'shortcut not restored');
   check(drops.filter(d=>d.type==='xp').reduce((s,d)=>s+xpPickupValue(d),0)===q.drops.filter(d=>d.type==='xp').reduce((s,d)=>s+xpPickupValue(d),0),'XP changed on resume');
   check(clearWaveReward(meta,soloRun,q.run.cleared,q.map)===0&&meta.shards===before,'duplicate reward');
   document.getElementById('continueRunBtn').click();check(wave===q.wave&&state==='game','duplicate continue');
   goMenu();check(state==='menu'&&!savedCheckpoint&&localStorage.getItem(CHECKPOINT_KEY)===null,'menu recreated checkpoint');
   localStorage.setItem(CHECKPOINT_KEY,'{broken');
   return {wave:q.wave,rejected,shards:before,duplicateRewardBlocked:true,restoredLoot:true,shortcutRestored:true};
  },raw);
  rows.push({scenario:'reload-failed-consume-resume',...resumed});report();
  await page.reload({waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const corrupt=await page.evaluate(()=>{
   if(savedCheckpoint||!document.getElementById('checkpointMenu').hidden)throw Error('corrupt checkpoint offered');
   const shards=meta.shards;document.getElementById('startBtn').click();
   if(state!=='game'||wave!==1||meta.shards!==shards)throw Error('corrupt checkpoint blocks fresh run');
   return {freshRun:true,shards};
  });
  rows.push({scenario:'corrupt-checkpoint-recovery',...corrupt});report();
  assert.ok(!errors.length,errors.join('\n'));
  console.log('Save audit: '+JSON.stringify(rows));
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'save-audit-failure.png')}).catch(()=>{});throw e}finally{await context.close()}
};
