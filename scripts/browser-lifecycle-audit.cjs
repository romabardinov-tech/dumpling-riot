'use strict';
// Real browser input/audio graph; synthetic lifecycle events and hidden flag.
// This is not a physical OS interruption, background scheduling or BFCache test.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function lifecycleAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const page=await context.newPage(),rows=[],errors=[];
 page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'lifecycle-audit.json'),JSON.stringify({kind:'synthetic-lifecycle-real-browser',rows,errors},null,2));
 try{
  await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  await page.locator('#startBtn').tap();await page.waitForFunction(()=>state==='game');
  await page.keyboard.down('KeyD');
  const before=await page.evaluate(()=>{
   window.__qaHidden=false;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__qaHidden});
   window.__qaPointer=(id,pid,type='pointerdown')=>{
    const el=document.getElementById(id),r=el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(type,{pointerId:pid,pointerType:'touch',clientX:r.left+r.width*.85,clientY:r.top+r.height*.5,bubbles:true,cancelable:true}));
   };
   window.__qaPointer('movePad',81);window.__qaPointer('aimPad',82);
   return {key:keys.has('KeyD'),move:touchInput.moveX,aim:touchInput.aimActive,attack:touchInput.attack,audio:audioCtx?.state??'unavailable'};
  });
  assert.ok(before.key&&before.move>0&&before.aim&&before.attack,JSON.stringify(before));
  const hidden=await page.evaluate(()=>{
   window.__qaHidden=true;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pagehide'));
   return {state,lifecycleAway,keys:keys.size,mouse:mouse.down,move:touchInput.moveX,aim:touchInput.aimActive,attack:touchInput.attack,fireBtnHeld,musicStopped:musicTimer===null,acc,last,waveTime,hp:player.hp,wave,score,knobs:['movePad','aimPad'].map(id=>document.querySelector('#'+id+' .mobileKnob').style.left)};
  });
  assert.equal(hidden.state,'pause');assert.equal(hidden.lifecycleAway,true);
  assert.equal(hidden.keys,0);assert.equal(hidden.move,0);assert.equal(hidden.mouse,false);assert.equal(hidden.aim,false);assert.equal(hidden.attack,false);assert.equal(hidden.fireBtnHeld,false);
  assert.equal(hidden.musicStopped,true);assert.equal(hidden.acc,0);assert.equal(hidden.last,0);assert.ok(hidden.knobs.every(x=>x==='50%'));
  if(before.audio==='running')await page.waitForFunction(()=>audioCtx?.state==='suspended'||audioCtx?.state==='interrupted');
  await page.waitForTimeout(350);
  const still=await page.evaluate(()=>({state,waveTime,hp:player.hp,wave,score,audio:audioCtx?.state??'unavailable',musicStopped:musicTimer===null}));
  for(const key of ['state','waveTime','hp','wave','score'])assert.equal(still[key],hidden[key],key+' changed while away');
  assert.equal(still.musicStopped,true);
  rows.push({scenario:'held-input-background-pause',before,hidden,still});report();
  await page.evaluate(()=>{window.dispatchEvent(new Event('pageshow'));if(!lifecycleAway)throw Error('hidden pageshow resumed');window.__qaHidden=false;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))});
  await page.keyboard.up('KeyD');
  assert.deepEqual(await page.evaluate(()=>({state,lifecycleAway,keys:keys.size,attack:touchInput.attack})),{state:'pause',lifecycleAway:false,keys:0,attack:false});
  assert.equal(await page.locator('#pauseOverlay').isVisible(),true);
  await page.locator('#resumeBtn').tap();await page.waitForFunction(()=>state==='game');
  if(before.audio==='running')await page.waitForFunction(()=>audioCtx?.state==='running'&&musicTimer!==null);
  const rearm=await page.evaluate(()=>{
   window.__qaPointer('movePad',81);window.__qaPointer('aimPad',82);
   const active=touchInput.moveX>0&&touchInput.aimActive&&touchInput.attack;
   window.__qaPointer('movePad',81,'pointercancel');window.__qaPointer('aimPad',82,'pointercancel');
   return {active,released:touchInput.moveX===0&&!touchInput.aimActive&&!touchInput.attack,audio:audioCtx?.state??'unavailable',musicScheduled:musicTimer!==null};
  });
  assert.ok(rearm.active&&rearm.released,JSON.stringify(rearm));
  rows.push({scenario:'foreground-explicit-resume-pointer-rearm',...rearm});report();
  // A normal blur must pause locally even without a visibility transition.
  await page.keyboard.down('KeyA');
  const blur=await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));return {state,keys:keys.size,move:touchInput.moveX,attack:touchInput.attack}});
  await page.keyboard.up('KeyA');
  assert.deepEqual(blur,{state:'pause',keys:0,move:0,attack:false});
  await page.locator('#resumeBtn').tap();await page.waitForFunction(()=>state==='game');
  await page.locator('#pauseBtn').tap();await page.waitForFunction(()=>state==='pause');
  await page.locator('#pauseMenuBtn').tap();await page.waitForFunction(()=>state==='menu');
  rows.push({scenario:'blur-and-return-to-menu',...blur});report();
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Lifecycle audit: '+JSON.stringify(rows));
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'lifecycle-audit-failure.png')}).catch(()=>{});throw e}
 finally{await context.close()}
};
