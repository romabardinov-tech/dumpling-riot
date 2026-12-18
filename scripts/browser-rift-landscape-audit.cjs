'use strict';
// Controlled browser fixture: uses production portal entry, warning and HUD functions.
// This is a geometry regression test, not a fair run or a physical-device test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function riftLandscapeAudit(browser,url,out){
 const rows=[];
 const report=()=>fs.writeFileSync(path.join(out,'rift-landscape-audit.json'),JSON.stringify({kind:'controlled-layout-fixture',rows},null,2));
 const settle=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const rect=async(page,id)=>page.locator(id).boundingBox();
 const intersection=(a,b)=>a&&b?Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)):0;
 const inside=(a,w,h)=>a&&a.width>0&&a.height>0&&a.x>=-1&&a.y>=-1&&a.x+a.width<=w+1&&a.y+a.height<=h+1;
 for(const viewport of [{width:568,height:320},{width:640,height:360}]){
  for(const [round,locale] of [[75,'ru'],[100,'en']]){
   const label='rift-'+viewport.width+'x'+viewport.height+'-'+round+'-'+locale;
   const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   try{
    await page.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);
    });
    await page.goto(url,{waitUntil:'load'});
    await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.locator('#languageSelect').selectOption(locale);
    await page.evaluate(()=>{
     campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap='kitchen';selectedContract='normal';selectedModifier='classic';
     startGame();player.inv=999;updateHud();render();
    });
    await settle(page);
    const before=await rect(page,'#game');
    assert.ok(inside(before,viewport.width,viewport.height),'normal battle canvas outside viewport');
    assert.ok(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches&&document.getElementById('mobileControls').classList.contains('game-active')),'touch battle fixture did not activate');
    await page.evaluate(round=>{
     wave=round;soloRun.cleared=round;waveState='clear';
     if(!offerDimension()||!enterDimension())throw Error('failed to enter real portal');
     dimensionAttack(dimension);updateHud();render();
    },round);
    await settle(page);
    await page.evaluate(()=>render());
    const live=await page.evaluate(()=>({running:!!dimension&&!dimension.done,warnings:hazards.length,summary:!document.getElementById('dimensionSide').hidden,projection:battleProjectionHeight(document.getElementById('game').getBoundingClientRect())}));
    const arena=await rect(page,'#game'),hud=await rect(page,'#rightHud'),pause=await rect(page,'#pauseBtn'),aim=await rect(page,'#aimPad');
    const row={label,live,before,arena,hud,pause,aim,arenaOverlap:intersection(arena,hud),pauseOverlap:intersection(pause,hud),aimOverlap:intersection(aim,hud)};
    rows.push(row);report();
    await page.screenshot({path:path.join(out,label+'.png')});
    assert.ok(live.running&&live.summary&&live.warnings>0,'portal warning fixture did not activate');
    assert.equal(live.projection,270,'landscape logical projection changed');
    assert.ok(inside(arena,viewport.width,viewport.height)&&inside(hud,viewport.width,viewport.height),'arena or scoreboard outside viewport');
    assert.ok(row.arenaOverlap<=1,'scoreboard covers battle canvas');
    assert.ok(row.pauseOverlap<=1&&row.aimOverlap<=1,'scoreboard covers touch controls');
    assert.ok(await page.locator('#dimensionSide').isVisible(),'portal title is hidden');
    await page.evaluate(()=>{resetDimensions();updateHud();render()});
    await settle(page);
    const restored=await rect(page,'#game');
    row.restored=restored;report();
    assert.ok(['x','y','width','height'].every(k=>Math.abs(before[k]-restored[k])<=1),'normal arena did not restore');
    assert.ok(!errors.length,errors.join('\n'));
   }catch(error){rows.push({label,error:String(error),errors});report();await page.screenshot({path:path.join(out,label+'-failure.png')}).catch(()=>{});throw error}
   finally{await context.close()}
  }
 }
 console.log('Narrow landscape rift geometry: '+rows.length+' controlled scenarios passed.');
};
