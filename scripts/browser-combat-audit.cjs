'use strict';
// V78.2: actual combat simulation in the browser with deterministic input policies.
// Fresh runs, no damage/HP/invulnerability/spawn/death overrides. No claim of human play.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function combatAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],rows=[];let contactProbe=null;
 page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'combat-audit.json'),JSON.stringify({kind:'fixed-step-input-policy',human:false,earlySeconds:90,lateSeconds:45,rows,contactProbe,errors},null,2));
 try{
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window);
   window.__combatClock=0;
   window.requestAnimationFrame=cb=>{if(cb.name==='frame'){window.__combatClock++;return 0}return raf(cb)};
  });
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const heroes=await page.evaluate(()=>chars.map(q=>q.id));
  assert.equal(heroes.length,8);
  // Separate controlled damage-path probe. The policy trials themselves remain unmodified.
  contactProbe=await page.evaluate(()=>{
   selectedChar='scar';selectedMap='kitchen';selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;
   startGame();
   const site=mazeCenter(mazeNodes[0]),e=enemies.find(q=>!q.dead);
   if(!e||!mazePoint(site.x,site.y,34))throw Error('no contact probe site');
   player.x=site.x;player.y=site.y;e.x=site.x;e.y=site.y;
   const hp=player.hp;
   enemyContactHit(player,e,20);
   const after=player.hp,cooldown=player.contactReady;
   enemyContactHit(player,e,20);
   if(!(after<hp&&player.hp===after&&cooldown>horrorTime))throw Error('contact damage/cooldown failure');
   // Find a non-walkable point near the player. The gate is evaluated before hit cooldown.
   let wall=null;
   for(let y=0;y<mazeRows&&!wall;y++)for(let x=0;x<mazeCols;x++)if(!mazeCell(x,y)){wall={x:x*32+16,y:y*32+16};break}
   if(!wall||mazeCanHit(wall.x,wall.y,player.x,player.y))throw Error('invalid blocked ray fixture');
   player.inv=0;player.contactReady=0;e.x=wall.x;e.y=wall.y;
   enemyContactHit(player,e,20);
   if(player.hp!==after||player.contactReady!==0)throw Error('blocked contact dealt damage or consumed cooldown');
   return {startHp:hp,afterContact:after,blockedContactHp:player.hp,cooldownProtected:true,wallProtected:true};
  });
  report();
  const cases=[];
  for(const map of ['kitchen','forest'])for(const hero of heroes)for(const policy of ['pressure','defensive'])cases.push({map,hero,policy,startWave:1});
  // Explicit hypothetical late builds, not the result of playing through preceding waves.
  for(const startWave of [25,50,75,100])for(const hero of ['scar','pelmage','assassin','golem'])cases.push({map:startWave%50===0?'forest':'kitchen',hero,policy:'defensive',startWave});
  for(const {map,hero,policy,startWave} of cases){
   await page.evaluate(()=>localStorage.clear());
   await page.reload({waitUntil:'load'});
   await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
   const row=await page.evaluate(({hero,map,policy,startWave})=>{
    const fail=m=>{throw Error(hero+'/'+map+'/'+policy+': '+m)};
    if(window.__combatClock!==1)fail('unexpected simulation clock');
    let seed=map==='kitchen'?7802:7803;const initialSeed=seed;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    // Unlock eligibility only, with zero purchased upgrades in a fresh save.
    meta=normalizeMeta({campaignWins:1});journal=['boss:13'];
    selectedChar=hero;selectedMap=map;selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;
    startGame();
    if(player.charId!==hero||selectedMap!==map||state!=='game'||wave!==1)fail('wrong fresh-run fixture');
    let initialBoss=null,initialBossHp=null,lowestBossRatio=null,initialBossStage=0;
    if(startWave>1){
     const tier=startWave/25-1;
     // Same explicitly stated hypothetical build as the V77.3 rotation tiers, with a common HP allowance.
     player.weaponLevels=Array(4).fill(5+tier);player.evolved=Array(4).fill(true);
     player.boost.dmg=[2,3.5,5,8][tier];player.boost.rate=[1.5,2,2.5,3][tier];player.boost.crit=[.16,.32,.48,.64][tier];
     player.maxhp+=35*(tier+2);player.hp=player.maxhp;
     for(const id of ['fang','eye','clock'])applyArtifact(player,id);
     wave=startWave;soloRun.cleared=startWave-1;beginWave();
     if(state!=='game'||!boss||boss.armorWave!==startWave)fail('late boss fixture');
     initialBoss=boss;initialBossHp=boss.maxhp;lowestBossRatio=1;
    }
    const startHp=player.hp,range={scar:[78,230,72,215],vesa:[200,190,220,200],nyx:[230,190,75,170],pelmage:[200,180,170,83],assassin:[240,210,110,215],golem:[85,180,72,95],warden:[210,180,84,170],revenant:[65,190,125,185]}[hero];
    const preferred=policy==='pressure'?Math.min(...range)*.65:Math.max(...range)*.67;
    let casts=0,walked=0,lowestRatio=1,activeTicks=0,upgrades=0,heals=0,damageTaken=0;
    const slots=[0,0,0,0];let next=0,aim=null;
    for(let tick=0;tick<(startWave===1?5400:2700);tick++){
     if(state==='gameover'||(startWave>1&&soloRun.cleared>=startWave))break;
     if(state==='death'){update(1/60);continue}
     if(state==='levelup'){
      const id=policy==='defensive'?'hp':'dmg';
      const index=pendingUpgradeOptions.findIndex(o=>o.id===id);
      finishLevelUp(player,index>=0?index:0);upgrades++;continue;
     }
     if(state==='ritual'){document.querySelector('#ritualChoices button.ritualOption').click();continue}
     if(state==='merchant'){document.getElementById('merchantLeave').click();continue}
     if(state==='encounter'){document.querySelector('#ritualChoices button.ritualOption:last-child').click();continue}
     if(state!=='game')fail('unexpected state '+state);
     if(dimensionGate&&!dimension)skipDimensionGate();
     activeTicks++;
     if(tick%6===0||aim?.dead||!aim){
      const list=enemies.filter(e=>!e.dead).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y));
      const visible=list.find(e=>mazeCanHit(player.x,player.y,e.x,e.y));
      aim=visible||null;
      let dest=visible||list[0]||null;
      // Pick up nearby visible XP, unless immediately threatened.
      const danger=list[0]?Math.hypot(list[0].x-player.x,list[0].y-player.y):Infinity;
      const loot=drops.filter(d=>d.life>0&&(d.type==='xp'||(d.type==='heal'&&player.hp<player.maxhp*.7))&&Math.hypot(d.x-player.x,d.y-player.y)<110&&mazeCanHit(player.x,player.y,d.x,d.y)).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
      if(loot&&danger>preferred*.55)dest=loot;
      if(!dest){touchInput.moveX=touchInput.moveY=0}
      else{
       const d=Math.hypot(dest.x-player.x,dest.y-player.y);
       let tx=dest.x,ty=dest.y,goal=dest===visible?preferred:0;
       if(!mazeCanHit(player.x,player.y,tx,ty)&&mazeActive()){
        const q=mazeWaypoint(player.x,player.y,tx,ty,10);tx=q.x;ty=q.y;goal=0;
       }
       let bx=0,by=0,best=-Infinity;
       for(let k=0;k<9;k++){
        const angle=k*Math.PI/4,ux=k===8?0:Math.cos(angle),uy=k===8?0:Math.sin(angle),x=player.x+ux*20,y=player.y+uy*20;
        if(mazeActive()&&!mazeLine(player.x,player.y,x,y,10))continue;
        let score=-Math.abs(Math.hypot(x-tx,y-ty)-goal);
        if(dest===visible&&policy==='defensive')for(const e of list.slice(0,5))score-=Math.max(0,50-Math.hypot(e.x-x,e.y-y))*2;
        for(const h of hazards)if(h.damage>0&&h.remaining<.9)score-=Math.max(0,h.radius+12-Math.hypot(x-h.x,y-h.y))*3;
        if(score>best){best=score;bx=ux;by=uy}
       }
       touchInput.moveX=bx;touchInput.moveY=by;
      }
     }
     const target=aim&&!aim.dead&&mazeCanHit(player.x,player.y,aim.x,aim.y)?aim:null;
     touchInput.attack=false;touchInput.aimActive=false;
     if(target){
      const dx=target.x-player.x,dy=target.y-player.y,d=Math.hypot(dx,dy);
      if(d>.001){
       touchInput.aimX=dx/d;touchInput.aimY=dy/d;touchInput.aimActive=true;
       for(let k=0;k<4;k++){
        const i=(next+k)%4;
        if(player.weaponCharge[i]>=1&&d<=range[i]){weapon=i;touchInput.attack=true;break}
       }
      }
     }
     const slot=weapon,charge=player.weaponCharge[slot],fire=touchInput.attack,hp=player.hp,ox=player.x,oy=player.y;
     update(1/60);
     if(fire&&charge>=1&&player.weaponCharge[slot]<.1){casts++;slots[slot]++;next=(slot+1)%4}
     walked+=Math.hypot(player.x-ox,player.y-oy);
     if(player.hp<hp)damageTaken+=hp-player.hp;else heals+=player.hp-hp;
     lowestRatio=Math.min(lowestRatio,player.hp/player.maxhp);
     if(initialBoss){lowestBossRatio=Math.min(lowestBossRatio,Math.max(0,initialBoss.hp/initialBossHp));initialBossStage=Math.max(initialBossStage,initialBoss.stage||1)}
     if(![player.x,player.y,player.hp,player.maxhp,player.xp,player.lvl,walked].every(Number.isFinite))fail('nonfinite player state at '+tick);
     if(enemies.some(e=>![e.x,e.y,e.hp].every(Number.isFinite)))fail('nonfinite enemy state at '+tick);
    }
    clearLocalInput();if(state==='game'){updateHud();render()}
    return {hero,map,policy,startWave,initialBossHp,lowestBossRatio,initialBossStage,bossDefeated:initialBoss?!!initialBoss.dead:null,seed:initialSeed,activeSeconds:activeTicks/60,casts,slots,walked:Math.round(walked),kills:soloRun?.kills??0,cleared:soloRun?.cleared??0,wave,level:player.lvl,upgrades,startHp,endHp:Math.round(player.hp),endMaxHp:player.maxhp,lowestRatio:Math.round(lowestRatio*1000)/1000,damageTaken:Math.round(damageTaken),heals:Math.round(heals),dead:player.dead,state};
   },{hero,map,policy,startWave});
   rows.push(row);report();
   assert.ok(!errors.length,errors.join('\n'));
   console.log((startWave===1?'Combat policy ':'Late combat ')+hero+' '+map+' '+policy+': '+JSON.stringify(row));
  }
  assert.equal(rows.length,48);
  assert.equal(rows.filter(r=>r.startWave>1).length,16);
  assert.ok(rows.filter(r=>r.startWave>1).every(r=>Number.isFinite(r.initialBossHp)&&r.initialBossHp>0&&Number.isFinite(r.lowestBossRatio)),'missing late boss metrics');
  assert.ok(rows.some(r=>r.kills>0),'combat sample lacks observed kills');
  assert.ok(contactProbe.wallProtected&&contactProbe.cooldownProtected,'controlled damage path failed');
  console.log('Contact probe: '+JSON.stringify(contactProbe));
  console.log('Policy damage coverage: '+rows.filter(r=>r.damageTaken>0).length+'/'+rows.length+' cases; no-damage outcomes are not failures.');
  for(const hero of heroes){const r=rows.filter(q=>q.hero===hero);assert.ok(r.some(q=>q.casts>0&&q.walked>0),'no input-driven movement/attack for '+hero)}
  report();
  console.log('Input policy audit: 32 early + 16 hypothetical late-build scenarios. Deaths and low scores are outcomes, not test failures.');
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'combat-audit-failure.png')}).catch(()=>{});throw e}finally{await context.close()}
};
