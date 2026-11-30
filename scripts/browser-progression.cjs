'use strict';
// V78.0: real browser integration with injected test fixtures. NOT a fair playthrough.
// Accelerated progression uses the production spawn, death, reward, portal and rest handlers.
// No production debug API, no player analytics, no balance/FPS claims.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function progressionAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],rows=[];
 page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'progression-audit.json'),JSON.stringify({kind:'accelerated-runtime-integration',fairPlay:false,rows,errors},null,2));
 try{
  // Only the accelerated fixture owns the simulation clock. Keep other animation callbacks
  // (menu artwork, cutscenes) native; the unchanged browser smoke still exercises real RAF.
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.__progressionClock={blocked:0};
   window.requestAnimationFrame=cb=>{
    if(cb.name==='frame'){window.__progressionClock.blocked++;return 0}
    return raf(cb);
   };
  });
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  await page.evaluate(()=>{
   let seed=7801;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap='kitchen';selectedContract='normal';selectedModifier='classic';
   if(window.__progressionClock.blocked!==1)throw Error('simulation RAF was not isolated');
   startGame();player.inv=999;
  });
  const combat=await page.evaluate(()=>{
   const fail=m=>{throw Error(m)};
   if(state!=='game'||wave!==1||!enemies.length)fail('initial survival start');
   // Controlled encounter: put an actual spawned enemy within a visible melee lane.
   const e=enemies.find(q=>!q.dead&&q.type!=='boss'),sites=mazeNodes.map(mazeCenter);
   let found=null;
   for(const p of sites){for(const [dx,dy] of [[30,0],[-30,0],[0,30],[0,-30]]){const x=p.x+dx,y=p.y+dy;if(mazePoint(x,y,12)&&mazeLine(p.x,p.y,x,y,0)){found={p,x,y};break}}if(found)break}
   if(!e||!found)fail('no melee test site');
   player.x=found.p.x;player.y=found.p.y;e.x=found.x;e.y=found.y;
   const hp=e.hp,xp=player.xp,level=player.lvl;
   attackFor(player,0,e);
   for(let i=0;i<15;i++)updateRings(1/60);
   if(!(e.hp<hp))fail('actual melee attack did not deal damage');
   if(player.xp!==xp||player.lvl!==level)fail('XP awarded without pickup');
   if(!e.dead)finishEnemyDeath(e);
   const d=drops.find(q=>q.type==='xp'&&Math.hypot(q.x-e.x,q.y-e.y)<2);
   if(!d)fail('enemy did not drop XP');
   player.x=d.x;player.y=d.y;updateDrops(1/60);
   if(!(player.xp>xp||player.lvl>level))fail('XP pickup not credited');
   while(state==='levelup')finishLevelUp(player,0);
   return {damage:hp-e.hp,pickup:true};
  });
  assert.ok(combat.damage>0&&combat.pickup);
  assert.equal(await page.evaluate(()=>window.__progressionClock.blocked),1,'only the fixture owns simulation time');
  rows.push({scenario:'controlled-melee-and-xp',...combat});
  // The wave-clear path is intentionally accelerated by spawning/defeating actual enemies.
  // This proves sequencing and invariants, not timing, difficulty or player skill.
  for(let expected=1;expected<=100;expected++){
   const row=await page.evaluate(expected=>{
    const check=(ok,m)=>{if(!ok)throw Error('wave '+expected+': '+m+' '+JSON.stringify({wave,state,waveState,cleared:soloRun?.cleared,between,spawned,targetCount,alive:enemies.filter(e=>!e.dead).length,gate:!!dimensionGate,dimension:!!dimension,magnet:hasMagnetPull(drops),level:player.lvl}))};
    const upgrades=()=>{for(let i=0;state==='levelup'&&i<100;i++)finishLevelUp(player,0);check(state!=='levelup','upgrade queue stuck')};
    const kill=()=>{for(let i=0;i<16;i++){const live=enemies.filter(e=>!e.dead);if(!live.length)break;for(const e of live)finishEnemyDeath(e);retainInPlace(enemies,e=>!e.dead)}check(!enemies.some(e=>!e.dead),'death cascade stuck')};
    upgrades();
    check(wave===expected&&state==='game'&&waveState==='fighting'&&soloRun.cleared===wave-1,'bad wave start');
    player.inv=999;const bossId=boss?.bossId??null;let armor=false,phase=false;
    if(expected%5===0)check(bossId!==null,'missing boss');
    if([25,50,75,100].includes(expected)){
     const e=boss,hp=e.hp;damageEnemy(e,1e12,'p1');check(Math.abs(hp-e.hp-e.maxhp*.08)<.01,'burst armor cap');
     e.hp=e.maxhp*.54;updateEnemies(1/60);check(e.stage===2,'phase two not entered');
     e.hp=e.maxhp*.24;updateEnemies(1/60);check(e.stage===3,'phase three not entered');
     armor=phase=true;
    }
    // Keep all production spawn/death bookkeeping, without waiting for spawn timers.
    const target=targetCount,startingKills=soloRun.kills;
    kill();
    while(spawned<targetCount){
     const n=Math.min(soloActiveLimit(wave),targetCount-spawned);
     for(let i=0;i<n;i++){spawnWaveEnemy();spawned++}
     kill();
    }
    updateHazards(5);upgrades();
    for(let i=0;i<20&&waveState!=='clear';i++){update(1/60);upgrades()}
    check(waveState==='clear'&&soloRun.cleared===expected,'wave did not settle');
    check(boss===null&&spawned>=targetCount&&enemies.length===0,'uncleared enemies');
    const earned=soloRun.earned;check(clearWaveReward(meta,soloRun,expected,selectedMap)===0&&soloRun.earned===earned,'duplicate reward');
    let portal=false;
    if([25,50,75,100].includes(expected)){
     check(!!dimensionGate,'missing milestone portal');
     check(enterDimension(),'portal entry rejected');
     for(let i=0;i<10&&dimension&&!dimension.done;i++){
      kill();updateHazards(5);update(1/60);upgrades();
     }
     check(dimension?.done,'portal could not be cleared');
     check(leaveDimension(),'portal exit rejected');
     check(!dimension&&waveState==='clear'&&soloRun.cleared===expected,'portal corrupted main wave');
     portal=true;
    }else if(dimensionGate)skipDimensionGate();
    // Complete pending magnet movement and ordinary rest-stop choices, not free XP.
    for(let i=0;i<100&&hasMagnetPull(drops);i++){updateDrops(.1);upgrades()}
    check(!hasMagnetPull(drops),'magnet pull failed to settle');
    const result={wave:expected,target,bossId,armor,phase,portal,kills:soloRun.kills-startingKills,earned:soloRun.earned,drops:drops.length,level:player.lvl};
    // A pickup can open one or several level-up dialogs before rest settlement.
    // Advance fixed steps and handle legitimate modal states; never force wave/state.
    let restSteps=0;
    for(;wave===expected&&restSteps<240;restSteps++){
     upgrades();
     if(state==='ritual')document.querySelector('#ritualChoices button.ritualOption').click();
     else if(state==='merchant')document.getElementById('merchantLeave').click();
     else if(state==='encounter')document.querySelector('#ritualChoices button.ritualOption:last-child').click();
     else if(state==='game'){
      check(waveState==='clear'&&!dimension&&!dimensionGate,'invalid rest state');
      between=0;update(1/60);
     }else check(false,'unexpected rest modal');
    }
    upgrades();result.restSteps=restSteps;
    check(wave===expected+1&&state==='game'&&waveState==='fighting'&&soloRun.cleared===expected,'rest stop did not advance');
    if(expected%25===0){updateHud();render()}
    return result;
   },expected);
   rows.push(row);
   if(expected%25===0){report();console.log('Accelerated browser progression reached '+expected+'; portal cleared='+row.portal);await page.screenshot({path:path.join(out,'progression-'+expected+'.png')})}
   assert.ok(!errors.length,errors.join('\n'));
  }
  const end=await page.evaluate(()=>{player.inv=0;hurtPlayer(player,1e9);const dead=state==='death';for(let i=0;i<220&&state==='death';i++)update(1/60);return {dead,terminal:state,cleared:soloRun?.cleared,blocked:window.__progressionClock.blocked}});
  assert.ok(end.dead&&end.terminal==='gameover'&&end.cleared===100,'death/terminal after accelerated run');
  assert.equal(end.blocked,1,'no competing game animation loop');
  rows.push({scenario:'death-after-wave-100',...end});report();
  assert.ok(!errors.length,errors.join('\n'));
  console.log('Accelerated browser progression: 100 sequential wave settlements, 4 milestone portals, controlled melee/XP and terminal death. NOT a normal playthrough.');
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'progression-failure.png')}).catch(()=>{});throw e}finally{await context.close()}
};
